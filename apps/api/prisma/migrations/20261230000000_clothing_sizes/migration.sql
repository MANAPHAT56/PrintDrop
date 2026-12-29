-- ไซซ์ที่เปิดขายของผลงานหมวดเสื้อผ้า และไซซ์ที่ผู้ซื้อเลือก
ALTER TABLE "Design" ADD COLUMN "sizes" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Order" ADD COLUMN "size" TEXT;
