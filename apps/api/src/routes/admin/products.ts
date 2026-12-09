import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { PrismaClient, ProductCategory, VariantAxis } from '@prisma/client';
import { adminAuth } from '../../middleware/adminAuth';

const router = Router();
const prisma = new PrismaClient();

router.use(adminAuth);

const createProductSchema = z.object({
  slug: z.string(),
  name: z.string(),
  category: z.nativeEnum(ProductCategory),
  base_price: z.number().positive(),
  spec: z.any().optional().default({}),
  active: z.boolean().optional()
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = createProductSchema.parse(req.body);
    const product = await prisma.product.create({ data });
    res.status(201).json(product);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

const updateProductSchema = createProductSchema.partial();
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = updateProductSchema.parse(req.body);
    const product = await prisma.product.update({
      where: { id: req.params.id },
      data
    });
    res.json(product);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

const createVariantSchema = z.object({
  axis: z.nativeEnum(VariantAxis),
  value: z.string(),
  price_delta: z.number()
});

router.post('/:id/variants', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = createVariantSchema.parse(req.body);
    const variant = await prisma.productVariantOption.create({
      data: {
        product_id: req.params.id,
        ...data
      }
    });
    res.status(201).json(variant);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

const updateVariantSchema = createVariantSchema.partial();
router.put('/variants/:variantId', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = updateVariantSchema.parse(req.body);
    const variant = await prisma.productVariantOption.update({
      where: { id: req.params.variantId },
      data
    });
    res.json(variant);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

const createTierSchema = z.object({
  min_quantity: z.number().int().positive(),
  unit_price: z.number().positive(),
  variant_option_id: z.string().nullable().optional()
});

router.post('/:id/tiers', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = createTierSchema.parse(req.body);
    const tier = await prisma.quantityTier.create({
      data: {
        product_id: req.params.id,
        min_quantity: data.min_quantity,
        unit_price: data.unit_price,
        variant_option_id: data.variant_option_id || null
      }
    });
    res.status(201).json(tier);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

const updateTierSchema = createTierSchema.partial();
router.put('/tiers/:tierId', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = updateTierSchema.parse(req.body);
    const tier = await prisma.quantityTier.update({
      where: { id: req.params.tierId },
      data
    });
    res.json(tier);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
