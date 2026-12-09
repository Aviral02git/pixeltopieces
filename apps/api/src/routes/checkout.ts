import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getCartKey, loadCart } from './cart';

const router = Router();

const quoteSchema = z.object({
  shippingMethod: z.enum(['standard', 'express']).default('standard'),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Invalid Indian PIN code (must be 6 digits)'),
  gstin: z
    .string()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format (e.g. 29AAAAA0000A1Z5)')
    .optional()
    .or(z.literal(''))
    .transform((val) => (val === '' ? undefined : val)),
});

// POST /api/v1/checkout/quote: Calculate authoritative financial breakdown
router.post('/quote', async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = quoteSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'Validation error', details: parseResult.error.flatten() });
      return;
    }

    const { shippingMethod, pincode, gstin } = parseResult.data;

    const cartKey = getCartKey(req);
    const items = await loadCart(cartKey);

    if (items.length === 0) {
      res.status(400).json({ error: 'Cannot generate quote: Cart is empty' });
      return;
    }

    const subtotal = Math.round(items.reduce((sum, it) => sum + it.total, 0) * 100) / 100;
    const itemCount = items.reduce((sum, it) => sum + it.quantity, 0);

    // Standard: ₹150 (Free for orders >= ₹3,000); Express: ₹350
    let shippingFee = 0;
    if (shippingMethod === 'express') {
      shippingFee = 350;
    } else {
      shippingFee = subtotal >= 3000 ? 0 : 150;
    }

    // GST: 18% applied to Subtotal + Shipping
    const gstRate = 0.18;
    const taxableAmount = Math.round((subtotal + shippingFee) * 100) / 100;
    const gstAmount = Math.round(taxableAmount * gstRate * 100) / 100;
    const grandTotal = Math.round((taxableAmount + gstAmount) * 100) / 100;

    res.status(200).json({
      items,
      subtotal,
      itemCount,
      shippingMethod,
      shippingFee,
      isFreeShipping: shippingMethod === 'standard' && subtotal >= 3000,
      gstRate,
      gstAmount,
      grandTotal,
      pincode,
      gstin: gstin || null,
      quotedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[POST /checkout/quote Error]', err);
    res.status(500).json({ error: 'Failed to generate checkout quote' });
  }
});

export default router;
