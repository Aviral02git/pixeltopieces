import { PaymentPort } from '../../ports/PaymentPort';

export class RazorpayPaymentAdapter implements PaymentPort {
  async createOrder(amount: number, currency: string, receiptId: string): Promise<any> {
    // Stub implementation
    return {
      id: "order_dummy123",
      amount,
      currency,
      receipt: receiptId
    };
  }

  async verifyPayment(orderId: string, paymentId: string, signature: string): Promise<boolean> {
    // Stub implementation
    return true;
  }
}
