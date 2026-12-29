-- ร้านหนึ่งมีได้หลายประเภท
ALTER TABLE "Shop" ADD COLUMN "types" TEXT[];
UPDATE "Shop" SET "types" = CASE "type" WHEN 'Resin / FDM' THEN ARRAY['Resin', 'FDM'] WHEN 'สกรีน / ของพรีเมียม' THEN ARRAY['ของพรีเมียม'] ELSE ARRAY["type"] END;
-- ร้านที่ใช้ระบบของพรีเมียมอยู่แล้วต้องใช้ต่อได้
UPDATE "Shop" s SET "types" = array_append(s."types", 'ของพรีเมียม')
WHERE NOT 'ของพรีเมียม' = ANY(s."types") AND (EXISTS (SELECT 1 FROM "PremiumTemplate" t WHERE t."shopId" = s.id) OR EXISTS (SELECT 1 FROM "PremiumPost" p WHERE p."shopId" = s.id));
ALTER TABLE "Shop" DROP COLUMN "type";

ALTER TABLE "PremiumPost" ADD COLUMN "category" TEXT NOT NULL DEFAULT 'อื่น ๆ', ADD COLUMN "links" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "PremiumPost" ALTER COLUMN "category" DROP DEFAULT;
ALTER TABLE "Design" ADD COLUMN "links" TEXT[] DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "PrivateFile" ADD COLUMN "designId" UUID, ADD COLUMN "premiumPostId" UUID;
CREATE INDEX "PrivateFile_designId_idx" ON "PrivateFile"("designId");
CREATE INDEX "PrivateFile_premiumPostId_idx" ON "PrivateFile"("premiumPostId");
ALTER TABLE "PrivateFile" ADD CONSTRAINT "PrivateFile_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PrivateFile" ADD CONSTRAINT "PrivateFile_premiumPostId_fkey" FOREIGN KEY ("premiumPostId") REFERENCES "PremiumPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;
