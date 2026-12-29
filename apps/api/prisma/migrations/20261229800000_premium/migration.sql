-- ของพรีเมียม: ผลงานของร้าน เทมเพลตคำขอ คำขอใบเสนอราคา ไฟล์ส่วนตัว และการกดติดต่อร้าน
CREATE TYPE "PremiumStatus" AS ENUM ('SENT', 'QUOTED', 'DECLINED', 'CANCELLED');

CREATE TABLE "PremiumPost" (
  "id" UUID NOT NULL, "shopId" UUID NOT NULL, "title" TEXT NOT NULL, "description" TEXT NOT NULL, "technique" TEXT NOT NULL,
  "imageUrl" TEXT NOT NULL, "moreImages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "moderation" "Moderation" NOT NULL DEFAULT 'PENDING', "revision" INTEGER NOT NULL DEFAULT 0, "rejection" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PremiumPost_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "PremiumTemplate" (
  "shopId" UUID NOT NULL, "open" BOOLEAN NOT NULL, "note" TEXT NOT NULL, "minQuantity" INTEGER NOT NULL, "fields" JSONB NOT NULL, "revision" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "PremiumTemplate_pkey" PRIMARY KEY ("shopId")
);
CREATE TABLE "PremiumRequest" (
  "id" UUID NOT NULL, "number" SERIAL NOT NULL, "shopId" UUID NOT NULL, "buyerId" UUID NOT NULL, "postId" UUID,
  "quantity" INTEGER NOT NULL, "contact" TEXT NOT NULL, "answers" JSONB NOT NULL, "status" "PremiumStatus" NOT NULL DEFAULT 'SENT',
  "totalSatang" INTEGER, "leadDays" INTEGER, "reply" TEXT, "repliedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PremiumRequest_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "PrivateFile" (
  "id" UUID NOT NULL, "ownerId" UUID NOT NULL, "requestId" UUID, "key" TEXT NOT NULL, "name" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PrivateFile_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ShopContactClick" (
  "id" SERIAL NOT NULL, "shopId" UUID NOT NULL, "channel" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ShopContactClick_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PremiumPost_moderation_createdAt_idx" ON "PremiumPost"("moderation", "createdAt");
CREATE INDEX "PremiumPost_shopId_idx" ON "PremiumPost"("shopId");
CREATE UNIQUE INDEX "PremiumRequest_number_key" ON "PremiumRequest"("number");
CREATE INDEX "PremiumRequest_shopId_createdAt_idx" ON "PremiumRequest"("shopId", "createdAt");
CREATE INDEX "PremiumRequest_buyerId_createdAt_idx" ON "PremiumRequest"("buyerId", "createdAt");
CREATE INDEX "PrivateFile_ownerId_requestId_idx" ON "PrivateFile"("ownerId", "requestId");
CREATE INDEX "ShopContactClick_shopId_idx" ON "ShopContactClick"("shopId");
ALTER TABLE "PremiumPost" ADD CONSTRAINT "PremiumPost_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PremiumTemplate" ADD CONSTRAINT "PremiumTemplate_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PremiumRequest" ADD CONSTRAINT "PremiumRequest_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PremiumRequest" ADD CONSTRAINT "PremiumRequest_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PremiumRequest" ADD CONSTRAINT "PremiumRequest_postId_fkey" FOREIGN KEY ("postId") REFERENCES "PremiumPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PrivateFile" ADD CONSTRAINT "PrivateFile_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PrivateFile" ADD CONSTRAINT "PrivateFile_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "PremiumRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ShopContactClick" ADD CONSTRAINT "ShopContactClick_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
