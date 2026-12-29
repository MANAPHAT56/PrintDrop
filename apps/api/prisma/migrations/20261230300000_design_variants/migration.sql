-- รูปแบบสินค้า เช่น สี พร้อมภาพปก และรูปแบบที่ผู้ซื้อเลือก
CREATE TABLE "DesignVariant" (
    "designId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "imageUrl" TEXT,

    CONSTRAINT "DesignVariant_pkey" PRIMARY KEY ("designId","name")
);
ALTER TABLE "DesignVariant" ADD CONSTRAINT "DesignVariant_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Order" ADD COLUMN "variant" TEXT;
