import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface PaymentOrderResult {
  gatewayOrderId: string;
  amount: number; // in smallest currency unit (paise)
  currency: string;
  keyId: string;
}

export class PaymentService {
  public keyId: string;
  public keySecret: string;
  public webhookSecret: string;

  constructor() {
    this.keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_mock_key';
    this.keySecret = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_key';
    this.webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'rzp_webhook_secret_test_2026';
  }

  /**
   * Generates a gateway order record and saves gatewayOrderId on the Order in DB
   */
  async createPaymentOrder(orderId: string, amountInr: number, currency: string = 'INR'): Promise<PaymentOrderResult> {
    const randomSuffix = crypto.randomBytes(8).toString('hex');
    const gatewayOrderId = `order_${randomSuffix}`;
    const amountInPaise = Math.round(amountInr * 100);

    await prisma.order.update({
      where: { id: orderId },
      data: {
        gatewayOrderId,
      },
    });

    return {
      gatewayOrderId,
      amount: amountInPaise,
      currency,
      keyId: this.keyId,
    };
  }

  /**
   * Verifies Razorpay HMAC SHA256 webhook signature using timingSafeEqual
   */
  verifyWebhookSignature(rawBody: string | Buffer, signature: string, secret?: string): boolean {
    if (!signature || !rawBody) {
      return false;
    }
    const secretKey = secret || this.webhookSecret;
    const bodyBuffer = typeof rawBody === 'string' ? Buffer.from(rawBody, 'utf8') : rawBody;

    const expectedSignature = crypto
      .createHmac('sha256', secretKey)
      .update(bodyBuffer)
      .digest('hex');

    return this.safeTimingCompare(signature, expectedSignature);
  }

  /**
   * Verifies client payment callback signature: HMAC-SHA256(orderId + '|' + paymentId)
   */
  verifyPaymentSignature(orderId: string, paymentId: string, signature: string, secret?: string): boolean {
    if (!signature || !orderId || !paymentId) {
      return false;
    }
    const secretKey = secret || this.keySecret;
    const payload = `${orderId}|${paymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', secretKey)
      .update(payload)
      .digest('hex');

    return this.safeTimingCompare(signature, expectedSignature);
  }

  /**
   * Helper to generate HMAC-SHA256 signature for webhooks
   */
  generateWebhookSignature(payload: string | Buffer, secret?: string): string {
    const secretKey = secret || this.webhookSecret;
    const bodyBuffer = typeof payload === 'string' ? Buffer.from(payload, 'utf8') : payload;
    return crypto.createHmac('sha256', secretKey).update(bodyBuffer).digest('hex');
  }

  /**
   * Helper to generate client callback payment signature
   */
  generatePaymentSignature(orderId: string, paymentId: string, secret?: string): string {
    const secretKey = secret || this.keySecret;
    return crypto.createHmac('sha256', secretKey).update(`${orderId}|${paymentId}`).digest('hex');
  }

  /**
   * Timing-safe string comparison to prevent timing attacks
   */
  private safeTimingCompare(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) {
      return false;
    }
    return crypto.timingSafeEqual(bufA, bufB);
  }
}

export const paymentService = new PaymentService();
