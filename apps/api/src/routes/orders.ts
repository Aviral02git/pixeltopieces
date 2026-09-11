import { Router, Request, Response } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { PrismaClient, OrderStatus } from '@prisma/client';
import { getCartKey, loadCart, clearCartKey } from './cart';
import { MailhogEmailAdapter } from '../infrastructure/adapters/MailhogEmailAdapter';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();
const prisma = new PrismaClient();
const emailAdapter = new MailhogEmailAdapter();

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required (min 2 characters)'),
  customerEmail: z.string().trim().email('Valid work email is required'),
  customerPhone: z.string().trim().min(10, 'Valid 10-digit phone number is required'),
  shippingAddress: z.object({
    street: z.string().trim().min(3, 'Street address is required'),
    landmark: z.string().trim().optional(),
    city: z.string().trim().min(1, 'City is required'),
    state: z.string().trim().min(1, 'State is required'),
    pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Invalid Indian PIN code (must be 6 digits)'),
    gstin: z
      .string()
      .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i, 'Invalid GSTIN format')
      .optional()
      .or(z.literal(''))
      .transform((val) => (val === '' ? undefined : val)),
  }),
  shippingMethod: z.enum(['standard', 'express']).default('standard'),
});

// 1. POST /api/v1/orders: Create order with PENDING_PAYMENT status
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = createOrderSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'Validation error', details: parseResult.error.flatten() });
      return;
    }

    const { customerName, customerEmail, customerPhone, shippingAddress, shippingMethod } = parseResult.data;

    const cartKey = getCartKey(req);
    const items = await loadCart(cartKey);

    if (items.length === 0) {
      res.status(400).json({ error: 'Cannot create order: Cart is empty' });
      return;
    }

    const subtotal = Math.round(items.reduce((sum, it) => sum + it.total, 0) * 100) / 100;
    
    // Freight calculation
    let shippingFee = 0;
    if (shippingMethod === 'express') {
      shippingFee = 350;
    } else {
      shippingFee = subtotal >= 3000 ? 0 : 150;
    }

    // 18% GST calculation on Subtotal + Shipping
    const taxAmount = Math.round((subtotal + shippingFee) * 0.18 * 100) / 100;
    const grandTotal = Math.round((subtotal + shippingFee + taxAmount) * 100) / 100;

    // Generate formatted Order Number: PXP-2026-XXXX
    const existingCount = await prisma.order.count();
    const orderNumber = `PXP-2026-${String(1001 + existingCount).padStart(4, '0')}`;

    const customerId = (req.session as any)?.customerId || null;

    // Database persistence via Prisma transaction
    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerId,
        customerEmail,
        customerName,
        customerPhone,
        status: OrderStatus.PENDING_PAYMENT,
        subtotal,
        shippingFee,
        taxAmount,
        grandTotal,
        shippingMethod,
        paymentMethod: 'SIMULATED_PAYMENT',
        items: {
          create: items.map((it) => ({
            productId: it.productId,
            productName: it.productName,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            totalPrice: it.total,
            options: it.options,
            artworkFileId: it.artworkFileId,
          })),
        },
        address: {
          create: {
            street: shippingAddress.street,
            landmark: shippingAddress.landmark || null,
            city: shippingAddress.city,
            state: shippingAddress.state,
            pincode: shippingAddress.pincode,
            gstin: shippingAddress.gstin || null,
          },
        },
      },
      include: {
        items: true,
        address: true,
      },
    });

    res.status(201).json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      subtotal: Number(order.subtotal),
      shippingFee: Number(order.shippingFee),
      taxAmount: Number(order.taxAmount),
      grandTotal: Number(order.grandTotal),
      customerEmail: order.customerEmail,
      customerName: order.customerName,
      createdAt: order.createdAt.toISOString(),
    });
  } catch (err: any) {
    console.error('[POST /orders Error]', err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

const paymentActionSchema = z.object({
  action: z.enum(['approve', 'decline']),
});

// 2. POST /api/v1/orders/:orderId/simulate-payment: Process simulated payment & dispatch email
router.post('/:orderId/simulate-payment', async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderId } = req.params;
    const parseResult = paymentActionSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'Validation error: action must be "approve" or "decline"' });
      return;
    }

    const { action } = parseResult.data;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        address: true,
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    if (order.status === OrderStatus.PAID || order.status === OrderStatus.PRODUCTION_QUEUED) {
      res.status(400).json({ error: 'Order has already been paid and queued for production' });
      return;
    }

    // Handle Payment Decline
    if (action === 'decline') {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.CANCELLED },
      });

      res.status(400).json({
        error: 'Simulated payment declined by card network or issuer',
        orderId: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        status: updatedOrder.status,
      });
      return;
    }

    // Handle Payment Approval
    const paymentId = `PAY_SIM_${crypto.randomBytes(8).toString('hex').toUpperCase()}`;

    // Update order status to PRODUCTION_QUEUED
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.PRODUCTION_QUEUED,
        paymentId,
        updatedAt: new Date(),
      },
      include: {
        items: true,
        address: true,
      },
    });

    // Clear active cart from Redis
    const cartKey = getCartKey(req);
    await clearCartKey(cartKey);

    // Format and send confirmation invoice email via Mailhog
    const itemsTable = updatedOrder.items
      .map(
        (it) =>
          `- ${it.productName} (${it.quantity.toLocaleString()} units) @ ₹${Number(it.unitPrice).toFixed(2)}/card: ₹${Number(it.totalPrice).toFixed(2)} [Proof: ${it.artworkFileId}]`
      )
      .join('\n');

    const addressText = updatedOrder.address
      ? `${updatedOrder.address.street}${updatedOrder.address.landmark ? ', ' + updatedOrder.address.landmark : ''}, ${updatedOrder.address.city}, ${updatedOrder.address.state} - ${updatedOrder.address.pincode}${updatedOrder.address.gstin ? ' | GSTIN: ' + updatedOrder.address.gstin : ''}`
      : 'N/A';

    const emailSubject = `Order Confirmed - ${updatedOrder.orderNumber} | PixelToPieces Commercial Press`;
    const emailBody = [
      `PIXELTOPIECES COMMERCIAL OFFSET PRINTING`,
      `Official Order Confirmation & Invoice`,
      `======================================================`,
      `Order Number:       ${updatedOrder.orderNumber}`,
      `Transaction Ref:   ${paymentId}`,
      `Order Status:       PRODUCTION QUEUED`,
      `Client Name:        ${updatedOrder.customerName}`,
      `Contact Email:      ${updatedOrder.customerEmail}`,
      `Contact Phone:      ${updatedOrder.customerPhone}`,
      ``,
      `DISPATCH & DELIVERY ADDRESS:`,
      addressText,
      `Shipping Method:    ${updatedOrder.shippingMethod === 'express' ? 'Express Press Priority (1-2 Days)' : 'Standard Commercial Freight (3-5 Days)'}`,
      ``,
      `QUEUED PRODUCTION BATCHES:`,
      itemsTable,
      ``,
      `FINANCIAL BREAKDOWN (INR):`,
      `------------------------------------------------------`,
      `Production Subtotal: ₹${Number(updatedOrder.subtotal).toFixed(2)}`,
      `Freight & Shipping:  ₹${Number(updatedOrder.shippingFee).toFixed(2)}`,
      `GST (18% Tax):       ₹${Number(updatedOrder.taxAmount).toFixed(2)}`,
      `GRAND TOTAL:         ₹${Number(updatedOrder.grandTotal).toFixed(2)}`,
      `Payment Status:      PAID IN FULL (Simulated Gateway)`,
      `======================================================`,
      `Press Schedule: Heidelberg Speedmaster offset plates are scheduled for imaging.`,
      `Tracking and dispatch notification will follow upon automated inspection.`,
    ].join('\n');

    // Send to both customer and internal team
    try {
      await emailAdapter.sendEmail(
        updatedOrder.customerEmail,
        emailSubject,
        emailBody,
        'orders@pixeltopieces.local'
      );
      await emailAdapter.sendEmail(
        'teampixeltopieces@gmail.com',
        `[New Paid Order] ${updatedOrder.orderNumber} - ₹${Number(updatedOrder.grandTotal).toFixed(2)}`,
        emailBody,
        'orders@pixeltopieces.local'
      );
    } catch (emailErr) {
      console.error('[Mailhog Error] Failed to dispatch order confirmation email:', emailErr);
    }

    res.status(200).json({
      message: 'Payment approved and order queued for production',
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      paymentId,
      status: updatedOrder.status,
      grandTotal: Number(updatedOrder.grandTotal),
    });
  } catch (err: any) {
    console.error('[POST /orders/:orderId/simulate-payment Error]', err);
    res.status(500).json({ error: 'Failed to process simulated payment' });
  }
});

// 3. GET /api/v1/orders/my-orders: Retrieve authenticated customer's orders
router.get('/my-orders', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const customerId = req.customer?.id || (req.session as any)?.customerId;
    if (!customerId) {
      res.status(401).json({ error: 'Unauthorized: Please log in' });
      return;
    }

    const orders = await prisma.order.findMany({
      where: { customerId },
      include: {
        items: true,
        address: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({
      orders: orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        customerId: order.customerId,
        customerEmail: order.customerEmail,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        status: order.status,
        subtotal: Number(order.subtotal),
        shippingFee: Number(order.shippingFee),
        taxAmount: Number(order.taxAmount),
        grandTotal: Number(order.grandTotal),
        shippingMethod: order.shippingMethod,
        paymentMethod: order.paymentMethod,
        paymentId: order.paymentId,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
        items: order.items.map((it) => ({
          id: it.id,
          productId: it.productId,
          productName: it.productName,
          quantity: it.quantity,
          unitPrice: Number(it.unitPrice),
          totalPrice: Number(it.totalPrice),
          options: it.options,
          artworkFileId: it.artworkFileId,
        })),
        address: order.address
          ? {
              street: order.address.street,
              landmark: order.address.landmark,
              city: order.address.city,
              state: order.address.state,
              pincode: order.address.pincode,
              gstin: order.address.gstin,
            }
          : null,
      })),
    });
  } catch (err: any) {
    console.error('[GET /orders/my-orders Error]', err);
    res.status(500).json({ error: 'Failed to retrieve customer orders' });
  }
});

// 4. GET /api/v1/orders/:orderId: Retrieve full order details
router.get('/:orderId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderId } = req.params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        address: true,
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    res.status(200).json({
      id: order.id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      customerEmail: order.customerEmail,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      status: order.status,
      subtotal: Number(order.subtotal),
      shippingFee: Number(order.shippingFee),
      taxAmount: Number(order.taxAmount),
      grandTotal: Number(order.grandTotal),
      shippingMethod: order.shippingMethod,
      paymentMethod: order.paymentMethod,
      paymentId: order.paymentId,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      items: order.items.map((it) => ({
        id: it.id,
        productId: it.productId,
        productName: it.productName,
        quantity: it.quantity,
        unitPrice: Number(it.unitPrice),
        totalPrice: Number(it.totalPrice),
        options: it.options,
        artworkFileId: it.artworkFileId,
      })),
      address: order.address
        ? {
            street: order.address.street,
            landmark: order.address.landmark,
            city: order.address.city,
            state: order.address.state,
            pincode: order.address.pincode,
            gstin: order.address.gstin,
          }
        : null,
    });
  } catch (err: any) {
    console.error('[GET /orders/:orderId Error]', err);
    res.status(500).json({ error: 'Failed to retrieve order' });
  }
});

export default router;
