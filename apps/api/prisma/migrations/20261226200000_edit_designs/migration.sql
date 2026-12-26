-- แก้ไขและลบโพสต์
ALTER TYPE "Moderation" ADD VALUE 'REMOVED';
ALTER TABLE "Design" ADD COLUMN "revision" INTEGER NOT NULL DEFAULT 0;
