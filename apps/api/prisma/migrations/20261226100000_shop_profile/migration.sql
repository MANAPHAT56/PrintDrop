-- รายละเอียดและช่องทางติดต่อที่ร้านแก้เองได้
ALTER TABLE "Shop" ADD COLUMN "description" TEXT NOT NULL DEFAULT '',
ADD COLUMN "facebook" TEXT NOT NULL DEFAULT '',
ADD COLUMN "instagram" TEXT NOT NULL DEFAULT '',
ADD COLUMN "line" TEXT NOT NULL DEFAULT '',
ADD COLUMN "website" TEXT NOT NULL DEFAULT '',
ADD COLUMN "phone" TEXT NOT NULL DEFAULT '';
