-- ถ้วยที่ทีมงานถอน และประวัติที่ร้านยืนยันหรือถอนการยืนยันร่วมงาน
CREATE TABLE "TrophyRevocation" (
  "designerId" UUID NOT NULL,
  "trophy" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "revokedById" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TrophyRevocation_pkey" PRIMARY KEY ("designerId", "trophy")
);
CREATE TABLE "PartnershipEvent" (
  "id" SERIAL NOT NULL,
  "shopId" UUID NOT NULL,
  "designerId" UUID NOT NULL,
  "confirmed" BOOLEAN NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PartnershipEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PartnershipEvent_designerId_shopId_id_idx" ON "PartnershipEvent"("designerId", "shopId", "id");
ALTER TABLE "TrophyRevocation" ADD CONSTRAINT "TrophyRevocation_designerId_fkey" FOREIGN KEY ("designerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TrophyRevocation" ADD CONSTRAINT "TrophyRevocation_revokedById_fkey" FOREIGN KEY ("revokedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PartnershipEvent" ADD CONSTRAINT "PartnershipEvent_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PartnershipEvent" ADD CONSTRAINT "PartnershipEvent_designerId_fkey" FOREIGN KEY ("designerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
