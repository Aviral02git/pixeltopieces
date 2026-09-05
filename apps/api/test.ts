import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function test() {
  const product = await prisma.product.findUnique({
    where: { slug: 'visiting-cards' },
    include: { variants: true, quantityTiers: true }
  });

  console.log(JSON.stringify(product, null, 2));
}

test().finally(() => prisma.$disconnect());
