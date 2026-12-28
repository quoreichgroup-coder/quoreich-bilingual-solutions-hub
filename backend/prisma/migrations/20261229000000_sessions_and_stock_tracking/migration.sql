-- Lets logout invalidate tokens that were already issued.
ALTER TABLE "User" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- Records whether an order's items are currently taken out of stock.
ALTER TABLE "Order" ADD COLUMN "stockDeducted" BOOLEAN NOT NULL DEFAULT true;
UPDATE "Order" SET "stockDeducted" = false WHERE "status" = 'CANCELLED';
