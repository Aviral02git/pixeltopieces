-- CreateEnum
CREATE TYPE "ProductCategory" AS ENUM ('visiting_cards');

-- CreateEnum
CREATE TYPE "VariantAxis" AS ENUM ('shape', 'paper', 'finish', 'specialty');

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "category" "ProductCategory" NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "base_price" DECIMAL(10,2) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "spec" JSONB NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_variant_options" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "axis" "VariantAxis" NOT NULL,
    "value" TEXT NOT NULL,
    "price_delta" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "product_variant_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quantity_tiers" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "variant_option_id" UUID,
    "min_quantity" INTEGER NOT NULL,
    "unit_price" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "quantity_tiers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- AddForeignKey
ALTER TABLE "product_variant_options" ADD CONSTRAINT "product_variant_options_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quantity_tiers" ADD CONSTRAINT "quantity_tiers_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quantity_tiers" ADD CONSTRAINT "quantity_tiers_variant_option_id_fkey" FOREIGN KEY ("variant_option_id") REFERENCES "product_variant_options"("id") ON DELETE CASCADE ON UPDATE CASCADE;
