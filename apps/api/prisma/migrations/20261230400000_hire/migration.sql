-- จ้างผลิต: โพสต์หาร้านโดยไม่เปิดจอง แยกจาก Design และ Order
CREATE TYPE "HireStatus" AS ENUM ('OPEN', 'CHOSEN', 'CLOSED');
CREATE TABLE "HireJob" (
  "id" UUID NOT NULL, "number" SERIAL NOT NULL, "ownerId" UUID NOT NULL, "title" TEXT NOT NULL, "description" TEXT NOT NULL, "category" TEXT NOT NULL, "quantity" INTEGER NOT NULL,
  "neededBy" DATE NOT NULL, "budgetSatang" INTEGER, "contact" TEXT NOT NULL, "moderation" "Moderation" NOT NULL DEFAULT 'PENDING', "revision" INTEGER NOT NULL DEFAULT 0, "rejection" TEXT,
  "status" "HireStatus" NOT NULL DEFAULT 'OPEN', "closesAt" TIMESTAMP(3), "chosenOfferId" UUID, "terms" TEXT, "termsAcceptedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HireJob_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "HireOffer" (
  "id" UUID NOT NULL, "jobId" UUID NOT NULL, "shopId" UUID NOT NULL, "totalSatang" INTEGER NOT NULL, "leadDays" INTEGER NOT NULL, "message" TEXT NOT NULL, "revision" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "HireOffer_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "HireFile" (
  "id" UUID NOT NULL, "jobId" UUID NOT NULL, "key" TEXT NOT NULL, "name" TEXT NOT NULL, "size" INTEGER NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "downloadedAt" TIMESTAMP(3),
  CONSTRAINT "HireFile_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "PrivateFile" ADD COLUMN "hireJobId" UUID;
CREATE UNIQUE INDEX "HireJob_number_key" ON "HireJob"("number");
CREATE UNIQUE INDEX "HireJob_chosenOfferId_key" ON "HireJob"("chosenOfferId");
CREATE INDEX "HireJob_ownerId_createdAt_idx" ON "HireJob"("ownerId", "createdAt");
CREATE INDEX "HireJob_status_moderation_closesAt_idx" ON "HireJob"("status", "moderation", "closesAt");
CREATE UNIQUE INDEX "HireOffer_jobId_shopId_key" ON "HireOffer"("jobId", "shopId");
CREATE INDEX "HireOffer_shopId_createdAt_idx" ON "HireOffer"("shopId", "createdAt");
CREATE INDEX "HireFile_jobId_idx" ON "HireFile"("jobId");
CREATE INDEX "PrivateFile_hireJobId_idx" ON "PrivateFile"("hireJobId");
ALTER TABLE "HireJob" ADD CONSTRAINT "HireJob_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "HireJob" ADD CONSTRAINT "HireJob_chosenOfferId_fkey" FOREIGN KEY ("chosenOfferId") REFERENCES "HireOffer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "HireOffer" ADD CONSTRAINT "HireOffer_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "HireJob"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "HireOffer" ADD CONSTRAINT "HireOffer_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "HireFile" ADD CONSTRAINT "HireFile_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "HireJob"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PrivateFile" ADD CONSTRAINT "PrivateFile_hireJobId_fkey" FOREIGN KEY ("hireJobId") REFERENCES "HireJob"("id") ON DELETE SET NULL ON UPDATE CASCADE;
