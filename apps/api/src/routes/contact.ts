import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { MailhogEmailAdapter } from '../infrastructure/adapters/MailhogEmailAdapter';

const router = Router();
const emailAdapter = new MailhogEmailAdapter();

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().email('Valid email is required'),
  company: z.string().trim().min(1, 'Company is required'),
  quantityRange: z.string().min(1, 'Quantity range is required'),
  message: z.string().trim().min(1, 'Message is required'),
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = contactSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        error: 'Validation error',
        details: parseResult.error.flatten(),
      });
      return;
    }

    const { name, email, company, quantityRange, message } = parseResult.data;

    const emailBody = [
      `New Commercial Production Inquiry`,
      `---------------------------------`,
      `Sender Name: ${name}`,
      `Work Email: ${email}`,
      `Company: ${company}`,
      `Target Quantity: ${quantityRange}`,
      ``,
      `Message:`,
      message,
    ].join('\n');

    await emailAdapter.sendEmail(
      'teampixeltopieces@gmail.com',
      `New Commercial Production Inquiry - ${company}`,
      emailBody,
      'no-reply@pixeltopieces.local'
    );

    res.status(200).json({ message: 'Inquiry sent successfully' });
  } catch (err: any) {
    console.error('Contact route error:', err);
    res.status(500).json({ error: 'Failed to process inquiry' });
  }
});

export default router;
