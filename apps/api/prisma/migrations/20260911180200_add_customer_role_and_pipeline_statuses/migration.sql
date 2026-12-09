-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "OrderStatus" ADD VALUE 'PLATE_MAKING';
ALTER TYPE "OrderStatus" ADD VALUE 'ON_PRESS';
ALTER TYPE "OrderStatus" ADD VALUE 'DIE_CUTTING';
ALTER TYPE "OrderStatus" ADD VALUE 'READY_TO_SHIP';

-- AlterTable
ALTER TABLE "customers" ADD COLUMN     "role" TEXT NOT NULL DEFAULT 'CUSTOMER';
