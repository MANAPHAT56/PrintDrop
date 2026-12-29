-- ผลการตรวจรายงาน และเหตุผลที่ซ่อนโพสต์
CREATE TYPE "ReportOutcome" AS ENUM ('DISMISSED', 'HIDDEN');
ALTER TABLE "Report" ADD COLUMN "outcome" "ReportOutcome", ADD COLUMN "resolvedAt" TIMESTAMP(3), ADD COLUMN "resolvedById" UUID;
ALTER TABLE "Report" ADD CONSTRAINT "Report_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Report_resolvedAt_createdAt_idx" ON "Report"("resolvedAt", "createdAt");
ALTER TABLE "Design" ADD COLUMN "hiddenReason" TEXT;
