import { PrismaClient, ProductCategory, VariantAxis } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const existingProduct = await prisma.product.findFirst({
    where: { slug: 'visiting-cards' }
  });

  if (existingProduct) {
    console.log('Seed data already exists. Skipping...');
    return;
  }

  console.log('Seeding Visiting Cards...');

  const product = await prisma.product.create({
    data: {
      category: ProductCategory.visiting_cards,
      name: 'Visiting Cards',
      slug: 'visiting-cards',
      base_price: 1.30,
      spec: {
        trim_size_mm: "89x51",
        bleed_mm: "3",
        safety_margin_mm: "3",
        dpi: 300
      }
    }
  });

  await prisma.quantityTier.createMany({
    data: [
      { product_id: product.id, min_quantity: 1000, unit_price: 1.30 },
      { product_id: product.id, min_quantity: 2000, unit_price: 1.20 }
    ]
  });

  const standardShape = await prisma.productVariantOption.create({
    data: { product_id: product.id, axis: VariantAxis.shape, value: 'standard', price_delta: 0 }
  });

  const roundedShape = await prisma.productVariantOption.create({
    data: { product_id: product.id, axis: VariantAxis.shape, value: 'rounded', price_delta: 0 }
  });

  const squareShape = await prisma.productVariantOption.create({
    data: { product_id: product.id, axis: VariantAxis.shape, value: 'square', price_delta: 0 }
  });

  await prisma.quantityTier.createMany({
    data: [
      { product_id: product.id, variant_option_id: roundedShape.id, min_quantity: 1000, unit_price: 1.60 },
      { product_id: product.id, variant_option_id: roundedShape.id, min_quantity: 2000, unit_price: 1.42 },
      { product_id: product.id, variant_option_id: squareShape.id, min_quantity: 1000, unit_price: 1.60 },
      { product_id: product.id, variant_option_id: squareShape.id, min_quantity: 2000, unit_price: 1.42 }
    ]
  });

  console.log('Seeding complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
