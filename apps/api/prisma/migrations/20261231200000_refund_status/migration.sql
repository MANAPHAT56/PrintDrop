-- เงินคืนของผู้ให้บริการจริงไม่เข้าทันที เช่น PromptPay ที่ต้องรอเลขบัญชีจากผู้ซื้อ
CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'FAILED');
ALTER TABLE "Payment" ADD COLUMN "refundStatus" "RefundStatus";
