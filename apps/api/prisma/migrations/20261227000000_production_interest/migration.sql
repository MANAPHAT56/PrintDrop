-- ร้านสนใจผลิต
CREATE TABLE "ProductionInterest" (
    "shopId" UUID NOT NULL,
    "designId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductionInterest_pkey" PRIMARY KEY ("shopId","designId")
);
CREATE INDEX "ProductionInterest_designId_idx" ON "ProductionInterest"("designId");
ALTER TABLE "ProductionInterest" ADD CONSTRAINT "ProductionInterest_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductionInterest" ADD CONSTRAINT "ProductionInterest_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
