-- วิดีโอสั้นของดีไซเนอร์ ผูกกับผลงานได้ ใช้ความคิดเห็น แชร์ และรายงานร่วมกับโพสต์
CREATE TABLE "Clip" (
  "id" UUID NOT NULL, "designerId" UUID NOT NULL, "designId" UUID, "videoUrl" TEXT NOT NULL, "caption" TEXT NOT NULL,
  "moderation" "Moderation" NOT NULL DEFAULT 'PENDING', "revision" INTEGER NOT NULL DEFAULT 0, "rejection" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Clip_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ClipLike" ("userId" UUID NOT NULL, "clipId" UUID NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "ClipLike_pkey" PRIMARY KEY ("userId", "clipId"));
ALTER TABLE "Comment" ALTER COLUMN "designId" DROP NOT NULL, ADD COLUMN "clipId" UUID;
ALTER TABLE "Share" ALTER COLUMN "designId" DROP NOT NULL, ADD COLUMN "clipId" UUID;
ALTER TABLE "Report" ADD COLUMN "clipId" UUID;
CREATE INDEX "Clip_moderation_createdAt_idx" ON "Clip"("moderation", "createdAt");
CREATE INDEX "Clip_designerId_createdAt_idx" ON "Clip"("designerId", "createdAt");
CREATE INDEX "Clip_designId_idx" ON "Clip"("designId");
CREATE INDEX "ClipLike_clipId_idx" ON "ClipLike"("clipId");
CREATE INDEX "Comment_clipId_createdAt_idx" ON "Comment"("clipId", "createdAt");
CREATE INDEX "Share_clipId_idx" ON "Share"("clipId");
CREATE UNIQUE INDEX "Report_reporterId_clipId_key" ON "Report"("reporterId", "clipId");
ALTER TABLE "Clip" ADD CONSTRAINT "Clip_designerId_fkey" FOREIGN KEY ("designerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Clip" ADD CONSTRAINT "Clip_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ClipLike" ADD CONSTRAINT "ClipLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClipLike" ADD CONSTRAINT "ClipLike_clipId_fkey" FOREIGN KEY ("clipId") REFERENCES "Clip"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Comment" DROP CONSTRAINT "Comment_designId_fkey";
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_clipId_fkey" FOREIGN KEY ("clipId") REFERENCES "Clip"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Share" DROP CONSTRAINT "Share_designId_fkey";
ALTER TABLE "Share" ADD CONSTRAINT "Share_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Share" ADD CONSTRAINT "Share_clipId_fkey" FOREIGN KEY ("clipId") REFERENCES "Clip"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_clipId_fkey" FOREIGN KEY ("clipId") REFERENCES "Clip"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- ผูกกับโพสต์หรือวิดีโออย่างใดอย่างหนึ่งเท่านั้น
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_target_check" CHECK (num_nonnulls("designId", "clipId") = 1);
ALTER TABLE "Share" ADD CONSTRAINT "Share_target_check" CHECK (num_nonnulls("designId", "clipId") = 1);
