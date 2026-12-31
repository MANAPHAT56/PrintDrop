-- จำนวนสูงสุดที่ร้านรับผลิตได้ ใบเสนอราคาเก่าเป็นค่าว่าง คือไม่จำกัด
ALTER TABLE "Quote" ADD COLUMN "maxQty" INTEGER;
