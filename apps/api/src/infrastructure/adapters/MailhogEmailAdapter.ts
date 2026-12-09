import { EmailPort } from '../../ports/EmailPort';
import * as nodemailer from 'nodemailer';

export class MailhogEmailAdapter implements EmailPort {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.MAILHOG_HOST || 'localhost',
      port: parseInt(process.env.MAILHOG_SMTP_PORT || '1025'),
      ignoreTLS: true,
    });
  }

  async sendEmail(to: string, subject: string, body: string, from: string = 'no-reply@pixeltopieces.local'): Promise<void> {
    await this.transporter.sendMail({
      from,
      to,
      subject,
      text: body,
      html: `<p style="white-space: pre-line;">${body}</p>`,
    });
  }
}
