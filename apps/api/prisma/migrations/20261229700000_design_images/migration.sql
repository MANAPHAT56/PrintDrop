-- ภาพที่ 2 ถึง 10 ของโพสต์ ภาพปกยังอยู่ที่ imageUrl
ALTER TABLE "Design" ADD COLUMN "moreImages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
