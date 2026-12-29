-- เลขพัสดุรายคำสั่งซื้อ
ALTER TABLE "Order" ADD COLUMN "carrier" TEXT, ADD COLUMN "trackingNumber" TEXT, ADD COLUMN "shippedAt" TIMESTAMP(3);
