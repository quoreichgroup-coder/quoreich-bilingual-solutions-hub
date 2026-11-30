CREATE TYPE "PaymentMethod" AS ENUM ('COD');

ALTER TABLE "Order"
ADD COLUMN "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'COD';
