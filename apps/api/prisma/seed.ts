import { PrismaClient, ProductCategory, VariantAxis } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting Multi-Product Commercial Catalog Seed ---');

  // Clean up any test slugs
  await prisma.product.deleteMany({ where: { slug: 'test-slug' } });

  // 1. VISITING CARDS (VISITING_CARD)
  console.log('Seeding / Updating: Visiting Cards (VISITING_CARD)...');
  const visitingCard = await prisma.product.upsert({
    where: { sku: 'VISITING_CARD' },
    update: {
      name: 'Visiting Cards',
      slug: 'visiting-cards',
      category: ProductCategory.visiting_cards,
      base_price: 1.30,
      trimWidthMm: 85,
      trimHeightMm: 55,
      bleedMm: 3,
      defaultDpi: 300,
      pricingMatrix: [
        { gsm: '350 GSM Artboard', quantities: [{ qty: 1000, price: 1.30 }, { qty: 2000, price: 1.20 }] }
      ],
      spec: {
        trim_size_mm: '85x55',
        bleed_mm: '3',
        safety_margin_mm: '3',
        dpi: 300,
        substrate: '350 GSM Premium Artboard',
        finishes: ['Matte Lamination', 'Gloss Lamination', 'Velvet Soft-Touch'],
      },
    },
    create: {
      sku: 'VISITING_CARD',
      category: ProductCategory.visiting_cards,
      name: 'Visiting Cards',
      slug: 'visiting-cards',
      base_price: 1.30,
      trimWidthMm: 85,
      trimHeightMm: 55,
      bleedMm: 3,
      defaultDpi: 300,
      pricingMatrix: [
        { gsm: '350 GSM Artboard', quantities: [{ qty: 1000, price: 1.30 }, { qty: 2000, price: 1.20 }] }
      ],
      spec: {
        trim_size_mm: '85x55',
        bleed_mm: '3',
        safety_margin_mm: '3',
        dpi: 300,
        substrate: '350 GSM Premium Artboard',
        finishes: ['Matte Lamination', 'Gloss Lamination', 'Velvet Soft-Touch'],
      },
    },
  });

  await prisma.quantityTier.deleteMany({ where: { product_id: visitingCard.id } });
  await prisma.productVariantOption.deleteMany({ where: { product_id: visitingCard.id } });

  await prisma.quantityTier.createMany({
    data: [
      { product_id: visitingCard.id, min_quantity: 1000, unit_price: 1.30 },
      { product_id: visitingCard.id, min_quantity: 2000, unit_price: 1.20 },
    ],
  });

  const standardShape = await prisma.productVariantOption.create({
    data: { product_id: visitingCard.id, axis: VariantAxis.shape, value: 'standard', price_delta: 0 },
  });
  const roundedShape = await prisma.productVariantOption.create({
    data: { product_id: visitingCard.id, axis: VariantAxis.shape, value: 'rounded', price_delta: 0.30 },
  });
  const squareShape = await prisma.productVariantOption.create({
    data: { product_id: visitingCard.id, axis: VariantAxis.shape, value: 'square', price_delta: 0.25 },
  });

  await prisma.quantityTier.createMany({
    data: [
      { product_id: visitingCard.id, variant_option_id: roundedShape.id, min_quantity: 1000, unit_price: 1.60 },
      { product_id: visitingCard.id, variant_option_id: roundedShape.id, min_quantity: 2000, unit_price: 1.42 },
      { product_id: visitingCard.id, variant_option_id: squareShape.id, min_quantity: 1000, unit_price: 1.55 },
      { product_id: visitingCard.id, variant_option_id: squareShape.id, min_quantity: 2000, unit_price: 1.37 },
    ],
  });

  // 2. CORPORATE LETTERHEADS (LETTERHEAD_A4)
  console.log('Seeding / Updating: Corporate Letterheads (LETTERHEAD_A4)...');
  const letterhead = await prisma.product.upsert({
    where: { sku: 'LETTERHEAD_A4' },
    update: {
      name: 'Corporate Letterheads (A4)',
      slug: 'letterheads-a4',
      category: ProductCategory.stationery_letterheads,
      base_price: 3.50,
      trimWidthMm: 210,
      trimHeightMm: 297,
      bleedMm: 3,
      defaultDpi: 300,
      pricingMatrix: [
        { gsm: '100 GSM Executive Bond', quantities: [{ qty: 500, price: 3.50 }, { qty: 1000, price: 2.80 }, { qty: 2000, price: 2.40 }] },
        { gsm: '120 GSM Royal Bond', quantities: [{ qty: 500, price: 4.20 }, { qty: 1000, price: 3.40 }, { qty: 2000, price: 2.90 }] }
      ],
      spec: {
        trim_size_mm: '210x297',
        bleed_mm: '3',
        safety_margin_mm: '4',
        dpi: 300,
        substrate: '100 GSM / 120 GSM Executive Bond Paper',
        finishes: ['Smooth Laser-Safe Finish'],
      },
    },
    create: {
      sku: 'LETTERHEAD_A4',
      category: ProductCategory.stationery_letterheads,
      name: 'Corporate Letterheads (A4)',
      slug: 'letterheads-a4',
      base_price: 3.50,
      trimWidthMm: 210,
      trimHeightMm: 297,
      bleedMm: 3,
      defaultDpi: 300,
      pricingMatrix: [
        { gsm: '100 GSM Executive Bond', quantities: [{ qty: 500, price: 3.50 }, { qty: 1000, price: 2.80 }, { qty: 2000, price: 2.40 }] },
        { gsm: '120 GSM Royal Bond', quantities: [{ qty: 500, price: 4.20 }, { qty: 1000, price: 3.40 }, { qty: 2000, price: 2.90 }] }
      ],
      spec: {
        trim_size_mm: '210x297',
        bleed_mm: '3',
        safety_margin_mm: '4',
        dpi: 300,
        substrate: '100 GSM / 120 GSM Executive Bond Paper',
        finishes: ['Smooth Laser-Safe Finish'],
      },
    },
  });

  await prisma.quantityTier.deleteMany({ where: { product_id: letterhead.id } });
  await prisma.productVariantOption.deleteMany({ where: { product_id: letterhead.id } });

  await prisma.quantityTier.createMany({
    data: [
      { product_id: letterhead.id, min_quantity: 500, unit_price: 3.50 },
      { product_id: letterhead.id, min_quantity: 1000, unit_price: 2.80 },
      { product_id: letterhead.id, min_quantity: 2000, unit_price: 2.40 },
    ],
  });

  const paper100 = await prisma.productVariantOption.create({
    data: { product_id: letterhead.id, axis: VariantAxis.paper, value: '100gsm', price_delta: 0 },
  });
  const paper120 = await prisma.productVariantOption.create({
    data: { product_id: letterhead.id, axis: VariantAxis.paper, value: '120gsm', price_delta: 0.70 },
  });

  await prisma.quantityTier.createMany({
    data: [
      { product_id: letterhead.id, variant_option_id: paper120.id, min_quantity: 500, unit_price: 4.20 },
      { product_id: letterhead.id, variant_option_id: paper120.id, min_quantity: 1000, unit_price: 3.40 },
      { product_id: letterhead.id, variant_option_id: paper120.id, min_quantity: 2000, unit_price: 2.90 },
    ],
  });

  // 3. MARKETING FLYERS (FLYER_A5)
  console.log('Seeding / Updating: Marketing Flyers (FLYER_A5)...');
  const flyer = await prisma.product.upsert({
    where: { sku: 'FLYER_A5' },
    update: {
      name: 'Marketing Flyers (A5)',
      slug: 'flyers-a5',
      category: ProductCategory.marketing_flyers,
      base_price: 2.40,
      trimWidthMm: 148,
      trimHeightMm: 210,
      bleedMm: 3,
      defaultDpi: 300,
      pricingMatrix: [
        { gsm: '130 GSM Gloss Art', quantities: [{ qty: 500, price: 2.40 }, { qty: 1000, price: 1.90 }, { qty: 2500, price: 1.50 }] },
        { gsm: '170 GSM Matte Art', quantities: [{ qty: 500, price: 3.00 }, { qty: 1000, price: 2.40 }, { qty: 2500, price: 1.90 }] }
      ],
      spec: {
        trim_size_mm: '148x210',
        bleed_mm: '3',
        safety_margin_mm: '3',
        dpi: 300,
        substrate: '130 GSM Gloss / 170 GSM Matte Art Paper',
        finishes: ['Aqueous Gloss Coating', 'Silk Matte Coating'],
      },
    },
    create: {
      sku: 'FLYER_A5',
      category: ProductCategory.marketing_flyers,
      name: 'Marketing Flyers (A5)',
      slug: 'flyers-a5',
      base_price: 2.40,
      trimWidthMm: 148,
      trimHeightMm: 210,
      bleedMm: 3,
      defaultDpi: 300,
      pricingMatrix: [
        { gsm: '130 GSM Gloss Art', quantities: [{ qty: 500, price: 2.40 }, { qty: 1000, price: 1.90 }, { qty: 2500, price: 1.50 }] },
        { gsm: '170 GSM Matte Art', quantities: [{ qty: 500, price: 3.00 }, { qty: 1000, price: 2.40 }, { qty: 2500, price: 1.90 }] }
      ],
      spec: {
        trim_size_mm: '148x210',
        bleed_mm: '3',
        safety_margin_mm: '3',
        dpi: 300,
        substrate: '130 GSM Gloss / 170 GSM Matte Art Paper',
        finishes: ['Aqueous Gloss Coating', 'Silk Matte Coating'],
      },
    },
  });

  await prisma.quantityTier.deleteMany({ where: { product_id: flyer.id } });
  await prisma.productVariantOption.deleteMany({ where: { product_id: flyer.id } });

  await prisma.quantityTier.createMany({
    data: [
      { product_id: flyer.id, min_quantity: 500, unit_price: 2.40 },
      { product_id: flyer.id, min_quantity: 1000, unit_price: 1.90 },
      { product_id: flyer.id, min_quantity: 2500, unit_price: 1.50 },
    ],
  });

  const paper130 = await prisma.productVariantOption.create({
    data: { product_id: flyer.id, axis: VariantAxis.paper, value: '130gsm', price_delta: 0 },
  });
  const paper170 = await prisma.productVariantOption.create({
    data: { product_id: flyer.id, axis: VariantAxis.paper, value: '170gsm', price_delta: 0.60 },
  });

  await prisma.quantityTier.createMany({
    data: [
      { product_id: flyer.id, variant_option_id: paper170.id, min_quantity: 500, unit_price: 3.00 },
      { product_id: flyer.id, variant_option_id: paper170.id, min_quantity: 1000, unit_price: 2.40 },
      { product_id: flyer.id, variant_option_id: paper170.id, min_quantity: 2500, unit_price: 1.90 },
    ],
  });

  // 4. EXECUTIVE ENVELOPES (ENVELOPE_DL)
  console.log('Seeding / Updating: Executive Envelopes (ENVELOPE_DL)...');
  const envelope = await prisma.product.upsert({
    where: { sku: 'ENVELOPE_DL' },
    update: {
      name: 'Executive Envelopes (DL)',
      slug: 'envelopes-dl',
      category: ProductCategory.envelopes,
      base_price: 4.00,
      trimWidthMm: 110,
      trimHeightMm: 220,
      bleedMm: 3,
      defaultDpi: 300,
      pricingMatrix: [
        { gsm: '100 GSM Premium Maplitho', quantities: [{ qty: 500, price: 4.00 }, { qty: 1000, price: 3.40 }, { qty: 2500, price: 2.90 }] }
      ],
      spec: {
        trim_size_mm: '110x220',
        bleed_mm: '3',
        safety_margin_mm: '4',
        dpi: 300,
        substrate: '100 GSM Maplitho with peel & seal adhesive strip',
        finishes: ['Peel & Seal Flap'],
      },
    },
    create: {
      sku: 'ENVELOPE_DL',
      category: ProductCategory.envelopes,
      name: 'Executive Envelopes (DL)',
      slug: 'envelopes-dl',
      base_price: 4.00,
      trimWidthMm: 110,
      trimHeightMm: 220,
      bleedMm: 3,
      defaultDpi: 300,
      pricingMatrix: [
        { gsm: '100 GSM Premium Maplitho', quantities: [{ qty: 500, price: 4.00 }, { qty: 1000, price: 3.40 }, { qty: 2500, price: 2.90 }] }
      ],
      spec: {
        trim_size_mm: '110x220',
        bleed_mm: '3',
        safety_margin_mm: '4',
        dpi: 300,
        substrate: '100 GSM Maplitho with peel & seal adhesive strip',
        finishes: ['Peel & Seal Flap'],
      },
    },
  });

  await prisma.quantityTier.deleteMany({ where: { product_id: envelope.id } });
  await prisma.productVariantOption.deleteMany({ where: { product_id: envelope.id } });

  await prisma.quantityTier.createMany({
    data: [
      { product_id: envelope.id, min_quantity: 500, unit_price: 4.00 },
      { product_id: envelope.id, min_quantity: 1000, unit_price: 3.40 },
      { product_id: envelope.id, min_quantity: 2500, unit_price: 2.90 },
    ],
  });

  const standardStyle = await prisma.productVariantOption.create({
    data: { product_id: envelope.id, axis: VariantAxis.shape, value: 'standard', price_delta: 0 },
  });
  const windowStyle = await prisma.productVariantOption.create({
    data: { product_id: envelope.id, axis: VariantAxis.shape, value: 'window', price_delta: 0.50 },
  });

  await prisma.quantityTier.createMany({
    data: [
      { product_id: envelope.id, variant_option_id: windowStyle.id, min_quantity: 500, unit_price: 4.50 },
      { product_id: envelope.id, variant_option_id: windowStyle.id, min_quantity: 1000, unit_price: 3.90 },
      { product_id: envelope.id, variant_option_id: windowStyle.id, min_quantity: 2500, unit_price: 3.40 },
    ],
  });

  console.log('--- Multi-Product Commercial Catalog Seed Completed Successfully ---');
}

main()
  .catch((e) => {
    console.error('Seed execution failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
