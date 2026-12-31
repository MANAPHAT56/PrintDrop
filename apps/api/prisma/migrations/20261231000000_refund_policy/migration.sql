-- กติกาคืนเงิน: ชนิดคำขอ ค่ารับชำระเงินที่จ่ายจริง และยอดที่คืน
CREATE TYPE "RefundKind" AS ENUM ('PROBLEM', 'BEFORE_PRODUCTION', 'AFTER_PRODUCTION');
ALTER TABLE "Order" ADD COLUMN "refundKind" "RefundKind";
ALTER TABLE "Payment" ADD COLUMN "feeSatang" INTEGER, ADD COLUMN "refundSatang" INTEGER;
