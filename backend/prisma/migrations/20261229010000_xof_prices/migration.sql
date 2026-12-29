CREATE TYPE "Currency" AS ENUM ('XOF', 'USD');

-- Null until an administrator sets the CFA price of an existing product.
ALTER TABLE "Product" ADD COLUMN "priceXof" INTEGER;

-- Existing orders were all placed in US dollars.
ALTER TABLE "Order" ADD COLUMN "currency" "Currency" NOT NULL DEFAULT 'USD';
