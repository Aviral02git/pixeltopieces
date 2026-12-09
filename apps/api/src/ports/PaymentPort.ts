export interface PaymentPort {
  createOrder(amount: number, currency: string, receiptId: string): Promise<any>;
  verifyPayment(orderId: string, paymentId: string, signature: string): Promise<boolean>;
}
