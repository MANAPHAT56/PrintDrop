-- ไฟล์สำหรับผลิต แยกจากไฟล์แนบสาธารณะ เปิดได้เฉพาะเจ้าของกับร้านที่เจ้าของเลือก
ALTER TABLE "Quote" ADD COLUMN "filesSharedAt" TIMESTAMP(3);
CREATE TABLE "ProductionFile" (
  "id" UUID NOT NULL, "designId" UUID NOT NULL, "key" TEXT NOT NULL, "name" TEXT NOT NULL, "size" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "removedAt" TIMESTAMP(3),
  CONSTRAINT "ProductionFile_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ProductionAgreement" (
  "designId" UUID NOT NULL, "shopId" UUID NOT NULL, "userId" UUID NOT NULL, "terms" TEXT NOT NULL, "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProductionAgreement_pkey" PRIMARY KEY ("designId", "shopId")
);
CREATE TABLE "ProductionDownload" (
  "id" UUID NOT NULL, "fileId" UUID NOT NULL, "shopId" UUID NOT NULL, "userId" UUID NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProductionDownload_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ProductionFile_designId_idx" ON "ProductionFile"("designId");
CREATE INDEX "ProductionDownload_fileId_createdAt_idx" ON "ProductionDownload"("fileId", "createdAt");
ALTER TABLE "ProductionFile" ADD CONSTRAINT "ProductionFile_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductionAgreement" ADD CONSTRAINT "ProductionAgreement_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductionAgreement" ADD CONSTRAINT "ProductionAgreement_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductionAgreement" ADD CONSTRAINT "ProductionAgreement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductionDownload" ADD CONSTRAINT "ProductionDownload_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "ProductionFile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductionDownload" ADD CONSTRAINT "ProductionDownload_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProductionDownload" ADD CONSTRAINT "ProductionDownload_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
