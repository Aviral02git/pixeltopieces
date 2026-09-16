import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { PrismaClient, OrderStatus } from '@prisma/client';
import { requireAuth } from '../middleware/requireAuth';
import { paymentService } from '../services/PaymentService';
import { MailhogEmailAdapter } from '../infrastructure/adapters/MailhogEmailAdapter';

const router = Router();
const prisma = new PrismaClient();

const createOrderSchema = z.object({
  orderId: z.string().uuid('Invalid order ID format'),
});

const verifyPaymentSchema = z.object({
  orderId: z.string().uuid('Invalid order ID format'),
  paymentId: z.string().min(1, 'Payment ID is required'),
  signature: z.string().min(1, 'Payment signature is required'),
});

/**
 * 1. POST /api/v1/payments/create-order
 * Initiates server-side payment order with gateway and returns credentials.
 */
router.post('/create-order', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = createOrderSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'Validation error', details: parseResult.error.flatten() });
      return;
    }

    const { orderId } = parseResult.data;
    const customer = req.customer;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });

    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    // Ownership check (unless admin)
    if (order.customerId && order.customerId !== customer?.id && customer?.role !== 'ADMIN') {
      res.status(403).json({ error: 'Forbidden: You do not have access to this order' });
      return;
    }

    if (order.status !== OrderStatus.PENDING_PAYMENT && order.status !== OrderStatus.PAYMENT_FAILED) {
      res.status(400).json({
        error: 'Order is not eligible for payment initialization',
        currentStatus: order.status,
      });
      return;
    }

    const paymentOrder = await paymentService.createPaymentOrder(order.id, Number(order.grandTotal));

    res.status(200).json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      gatewayOrderId: paymentOrder.gatewayOrderId,
      amount: paymentOrder.amount,
      currency: paymentOrder.currency,
      keyId: paymentOrder.keyId,
    });
  } catch (err: any) {
    console.error('[POST /api/v1/payments/create-order Error]', err);
    res.status(500).json({ error: 'Failed to initiate gateway payment order' });
  }
});

/**
 * 2. POST /api/v1/payments/webhook
 * Receives and cryptographically verifies Razorpay webhook events via HMAC-SHA256.
 */
router.post('/webhook', async (req: Request, res: Response): Promise<void> => {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    const rawBody: Buffer = (req as any).rawBody || Buffer.from(JSON.stringify(req.body || {}));

    if (!signature) {
      res.status(400).json({ error: 'Missing x-razorpay-signature header' });
      return;
    }

    const isValid = paymentService.verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      console.warn('[Webhook Warning] Signature mismatch or tampering detected');
      res.status(400).json({ error: 'Invalid webhook signature' });
      return;
    }

    const event = req.body?.event;
    const payload = req.body?.payload;

    if (event === 'payment.captured' || event === 'order.paid') {
      const paymentEntity = payload?.payment?.entity;
      const gatewayOrderId = paymentEntity?.order_id || payload?.order?.entity?.id;
      const paymentId = paymentEntity?.id || `pay_${Date.now()}`;
      const notesOrderId = paymentEntity?.notes?.orderId;

      // Locate matching order by gatewayOrderId or notesOrderId
      const order = await prisma.order.findFirst({
        where: {
          OR: [
            ...(gatewayOrderId ? [{ gatewayOrderId }] : []),
            ...(notesOrderId ? [{ id: notesOrderId }] : []),
          ],
        },
        include: {
          items: true,
          address: true,
        },
      });

      if (!order) {
        console.warn(`[Webhook Warning] Order not found for gatewayOrderId: ${gatewayOrderId}`);
        res.status(404).json({ error: 'Order not found for gateway order reference' });
        return;
      }

      // Idempotency check: if order is already PRODUCTION_QUEUED or downstream
      if (order.status !== OrderStatus.PENDING_PAYMENT && order.status !== OrderStatus.PAYMENT_FAILED) {
        res.status(200).json({
          received: true,
          alreadyProcessed: true,
          orderId: order.id,
          status: order.status,
        });
        return;
      }

      // Atomically advance order to PRODUCTION_QUEUED and record audit history
      const [updatedOrder] = await prisma.$transaction([
        prisma.order.update({
          where: { id: order.id },
          data: {
            status: OrderStatus.PRODUCTION_QUEUED,
            paymentId,
            paymentSignature: signature,
            paymentMethod: 'RAZORPAY',
            updatedAt: new Date(),
          },
          include: {
            items: true,
            address: true,
          },
        }),
        prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: order.status,
            toStatus: OrderStatus.PRODUCTION_QUEUED,
            operatorEmail: 'system@pixeltopieces.local',
            notes: `Razorpay webhook payment captured (Payment ID: ${paymentId}) - Queued for production`,
          },
        }),
      ]);

      // Trigger order confirmation email via Mailhog
      try {
        const emailAdapter = new MailhogEmailAdapter();
        const itemsTable = updatedOrder.items
          .map(
            (it) =>
              `- ${it.productName} (${it.quantity.toLocaleString()} units) @ ₹${Number(it.unitPrice).toFixed(2)}: ₹${Number(it.totalPrice).toFixed(2)}`
          )
          .join('\n');

        const addressText = updatedOrder.address
          ? `${updatedOrder.address.street}${updatedOrder.address.landmark ? ', ' + updatedOrder.address.landmark : ''}, ${updatedOrder.address.city}, ${updatedOrder.address.state} - ${updatedOrder.address.pincode}`
          : 'N/A';

        const emailSubject = `Order Confirmed - ${updatedOrder.orderNumber} | PixelToPieces Commercial Press`;
        const emailBody = [
          `PIXELTOPIECES COMMERCIAL OFFSET PRINTING`,
          `Official Order Confirmation & Invoice`,
          `======================================================`,
          `Order Number:       ${updatedOrder.orderNumber}`,
          `Payment Reference:  ${paymentId} (Razorpay Verified)`,
          `Date:               ${new Date().toISOString()}`,
          `Status:             PRODUCTION QUEUED`,
          `Customer:           ${updatedOrder.customerName} (${updatedOrder.customerEmail})`,
          `Phone:              ${updatedOrder.customerPhone}`,
          ``,
          `DELIVERY ADDRESS:`,
          addressText,
          ``,
          `ORDER ITEMS:`,
          itemsTable,
          `------------------------------------------------------`,
          `Subtotal:           ₹${Number(updatedOrder.subtotal).toFixed(2)}`,
          `Shipping:           ₹${Number(updatedOrder.shippingFee).toFixed(2)} (${updatedOrder.shippingMethod.toUpperCase()})`,
          `GST (18%):          ₹${Number(updatedOrder.taxAmount).toFixed(2)}`,
          `Grand Total Paid:   ₹${Number(updatedOrder.grandTotal).toFixed(2)}`,
          `======================================================`,
          `Thank you for trusting PixelToPieces with your commercial print run.`,
        ].join('\n');

        await emailAdapter.sendEmail(
          updatedOrder.customerEmail,
          emailSubject,
          emailBody,
          'orders@pixeltopieces.local'
        );
      } catch (emailErr) {
        console.error('[Webhook Email Dispatch Error]', emailErr);
      }

      res.status(200).json({
        received: true,
        orderId: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        status: updatedOrder.status,
      });
      return;
    }

    if (event === 'payment.failed') {
      const paymentEntity = payload?.payment?.entity;
      const gatewayOrderId = paymentEntity?.order_id;
      const errorCode = paymentEntity?.error_code || 'PAYMENT_FAILED';
      const errorDesc = paymentEntity?.error_description || 'Payment was declined by card network or bank issuer';

      const order = await prisma.order.findFirst({
        where: {
          OR: [
            ...(gatewayOrderId ? [{ gatewayOrderId }] : []),
            ...(paymentEntity?.notes?.orderId ? [{ id: paymentEntity.notes.orderId }] : []),
          ],
        },
      });

      if (!order) {
        res.status(404).json({ error: 'Order not found for gateway order reference' });
        return;
      }

      // If already production queued or shipped, do not revert
      if (order.status !== OrderStatus.PENDING_PAYMENT && order.status !== OrderStatus.PAYMENT_FAILED) {
        res.status(200).json({ received: true, ignored: true, status: order.status });
        return;
      }

      const [updatedOrder] = await prisma.$transaction([
        prisma.order.update({
          where: { id: order.id },
          data: {
            status: OrderStatus.PAYMENT_FAILED,
            updatedAt: new Date(),
          },
        }),
        prisma.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: order.status,
            toStatus: OrderStatus.PAYMENT_FAILED,
            operatorEmail: 'system@pixeltopieces.local',
            notes: `Gateway payment failed: [${errorCode}] ${errorDesc}`,
          },
        }),
      ]);

      res.status(200).json({
        received: true,
        orderId: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        status: updatedOrder.status,
        errorCode,
      });
      return;
    }

    res.status(200).json({ received: true, ignored: true, event });
  } catch (err: any) {
    console.error('[POST /api/v1/payments/webhook Error]', err);
    res.status(500).json({ error: 'Failed to process webhook event' });
  }
});

/**
 * 3. POST /api/v1/payments/verify
 * Client-side checkout callback verification: HMAC-SHA256(orderId|paymentId).
 */
router.post('/verify', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = verifyPaymentSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'Validation error', details: parseResult.error.flatten() });
      return;
    }

    const { orderId, paymentId, signature } = parseResult.data;
    const customer = req.customer;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true, items: true, address: true },
    });

    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    if (order.customerId && order.customerId !== customer?.id && customer?.role !== 'ADMIN') {
      res.status(403).json({ error: 'Forbidden: You do not have access to this order' });
      return;
    }

    const orderRef = order.gatewayOrderId || order.id;
    const isValid = paymentService.verifyPaymentSignature(orderRef, paymentId, signature);

    if (!isValid) {
      res.status(400).json({ error: 'Invalid payment signature' });
      return;
    }

    if (order.status !== OrderStatus.PENDING_PAYMENT && order.status !== OrderStatus.PAYMENT_FAILED) {
      res.status(200).json({
        verified: true,
        alreadyProcessed: true,
        orderId: order.id,
        status: order.status,
      });
      return;
    }

    const [updatedOrder] = await prisma.$transaction([
      prisma.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.PRODUCTION_QUEUED,
          paymentId,
          paymentSignature: signature,
          paymentMethod: 'RAZORPAY',
          updatedAt: new Date(),
        },
        include: {
          items: true,
          address: true,
        },
      }),
      prisma.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: OrderStatus.PRODUCTION_QUEUED,
          operatorEmail: 'system@pixeltopieces.local',
          notes: `Client payment verified via HMAC (Payment ID: ${paymentId}) - Queued for production`,
        },
      }),
    ]);

    res.status(200).json({
      verified: true,
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      status: updatedOrder.status,
    });
  } catch (err: any) {
    console.error('[POST /api/v1/payments/verify Error]', err);
    res.status(500).json({ error: 'Failed to verify payment' });
  }
});

export default router;
