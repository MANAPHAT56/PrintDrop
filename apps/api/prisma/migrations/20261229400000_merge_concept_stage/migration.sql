-- รวมขั้นแนวคิด (CONCEPT) เข้ากับ VALIDATION เพราะทำได้เหมือนกันทุกอย่าง
CREATE TYPE "DesignStatus_new" AS ENUM ('VALIDATION', 'PLANNING', 'PREORDER', 'PRODUCTION', 'SHIPPING', 'COMPLETED', 'REFUNDED', 'CANCELLED');
ALTER TABLE "Design" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Design" ALTER COLUMN "status" TYPE "DesignStatus_new" USING (CASE "status"::text WHEN 'CONCEPT' THEN 'VALIDATION' ELSE "status"::text END)::"DesignStatus_new";
DROP TYPE "DesignStatus";
ALTER TYPE "DesignStatus_new" RENAME TO "DesignStatus";
ALTER TABLE "Design" ALTER COLUMN "status" SET DEFAULT 'VALIDATION';
