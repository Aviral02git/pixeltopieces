export interface EmailPort {
  sendEmail(to: string, subject: string, body: string, from?: string): Promise<void>;
}
