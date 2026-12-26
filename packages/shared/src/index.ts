// กฎและค่าคงที่ที่ web กับ api ใช้ร่วมกัน (ที่มา: IDEA.md, STACK.md, DESIGN.md)
import { z } from 'zod';

export const ROLES = ['BUYER', 'DESIGNER', 'SHOP', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const DESIGN_STATUSES = ['CONCEPT', 'VALIDATION', 'PLANNING', 'PREORDER', 'PRODUCTION', 'SHIPPING', 'COMPLETED', 'REFUNDED', 'CANCELLED'] as const;
export type DesignStatus = (typeof DESIGN_STATUSES)[number];
export const DESIGN_STATUS_LABEL: Record<DesignStatus, string> = {
  CONCEPT: 'แนวคิด', VALIDATION: 'วัดความสนใจ', PLANNING: 'หาร้านผลิต', PREORDER: 'เปิดจอง', PRODUCTION: 'กำลังผลิต',
  SHIPPING: 'จัดส่ง', COMPLETED: 'ส่งสำเร็จ', REFUNDED: 'คืนเงิน', CANCELLED: 'ยกเลิก',
};
/** สนใจซื้อใช้ก่อนเปิดจองเท่านั้น */
export const canShowInterest = (s: DesignStatus) => s === 'CONCEPT' || s === 'VALIDATION' || s === 'PLANNING';
/** ขั้นที่ดีไซเนอร์เลื่อนเองได้ */
export const DESIGNER_NEXT: Partial<Record<DesignStatus, DesignStatus>> = { CONCEPT: 'VALIDATION', VALIDATION: 'PLANNING' };
/** ขั้นที่ร้านผลิตเลื่อนได้ */
export const SHOP_NEXT: Partial<Record<DesignStatus, DesignStatus>> = { PRODUCTION: 'SHIPPING', SHIPPING: 'COMPLETED' };

export const ORDER_STATUSES = ['PENDING_PAYMENT', 'PAYMENT_FAILED', 'PAID', 'REFUND_REQUESTED', 'REFUNDED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'รอชำระเงิน', PAYMENT_FAILED: 'ชำระเงินไม่สำเร็จ', PAID: 'ชำระแล้ว', REFUND_REQUESTED: 'รอพิจารณาคืนเงิน', REFUNDED: 'คืนเงินแล้ว',
};
/** ยอดจองนับเฉพาะรายการที่ชำระเงินสำเร็จและเงินยังไม่ถูกคืน */
export const COUNTED_ORDER_STATUSES = ['PAID', 'REFUND_REQUESTED'] as const satisfies readonly OrderStatus[];

export const CATEGORIES = ['ฟิกเกอร์', 'ของสะสม', 'ของตั้งโต๊ะ'] as const;
export const SHARE_CHANNELS = ['copy', 'line', 'facebook', 'x', 'device', 'story'] as const;
export const REPORT_REASONS = { SPAM: 'สแปม', COPYRIGHT: 'ละเมิดลิขสิทธิ์', IMPERSONATION: 'แอบอ้างตัวตน' } as const;

/** ค่าสมมติจาก mockup ต้องยืนยันก่อนใช้จริง */
export const DEPOSIT_PERCENT = 50;
export const orderAmount = (priceSatang: number, quantity: number, mode: 'FULL' | 'DEPOSIT') =>
  mode === 'FULL' ? priceSatang * quantity : Math.ceil((priceSatang * quantity * DEPOSIT_PERCENT) / 100);

/** เกณฑ์แรงค์เป็นข้อเสนอใน IDEA.md ปรับได้ */
export type Rank = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
export const rankOf = (completed: number, paidUnits: number): Rank =>
  completed >= 10 && paidUnits >= 1000 ? 'Platinum' : completed >= 3 ? 'Gold' : completed >= 1 ? 'Silver' : 'Bronze';

/** อันดับคะแนนร้านถ่วงด้วยจำนวนรีวิว */
export const weightedScore = (average: number, count: number) => (count ? (average * count + 4.5 * 10) / (count + 10) : 0);

export const progressPercent = (paid: number, goal: number) => Math.min(100, Math.floor((paid / goal) * 100));

const text = (max: number) => z.string().trim().min(1).max(max);
const id = z.uuid();
export const listDesignsQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
  status: z.enum(DESIGN_STATUSES).optional(),
  sort: z.enum(['trending', 'likes', 'interests', 'latest']).default('trending'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export const createDesignInput = z.object({
  name: text(60), description: text(500), category: z.enum(CATEGORIES), imageKey: z.string().regex(/^[0-9a-f-]{36}\.(png|jpg|webp)$/),
  ownsRights: z.literal(true),
});
export const moderateInput = z.object({ approve: z.boolean() });
export const commentInput = z.object({ text: text(300) });
export const shareInput = z.object({ channel: z.enum(SHARE_CHANNELS) });
export const reportInput = z.object({ reason: z.enum(['SPAM', 'COPYRIGHT', 'IMPERSONATION']), detail: z.string().trim().max(300).optional(), designId: id.optional(), commentId: id.optional() })
  .refine((v) => !!v.designId !== !!v.commentId, 'ต้องระบุโพสต์หรือความคิดเห็นอย่างใดอย่างหนึ่ง');
export const quoteInput = z.object({ unitCostSatang: z.number().int().positive().max(100_000_000), moq: z.number().int().positive().max(100_000), leadDays: z.number().int().positive().max(365), terms: text(500) });
export const openCampaignInput = z.object({
  quoteId: id, priceSatang: z.number().int().positive().max(100_000_000), goal: z.number().int().positive().max(100_000),
  closesAt: z.iso.datetime(), sampleConfirmed: z.literal(true),
});
export const createOrderInput = z.object({
  campaignId: id, quantity: z.number().int().min(1).max(10), payMode: z.enum(['FULL', 'DEPOSIT']),
  method: z.enum(['PROMPTPAY', 'CARD']), address: text(500),
});
export const refundRequestInput = z.object({ reason: text(300) });
export const mockPaymentInput = z.object({ outcome: z.enum(['SUCCEEDED', 'FAILED']) });
const score = z.number().int().min(1).max(5);
export const reviewInput = z.object({ designScore: score, shopScore: score, text: text(300) });

// รูปแบบข้อมูลที่ API ส่งให้หน้าเว็บ
export interface CampaignView { id: string; priceSatang: number; goal: number; paid: number; closesAt: string; open: boolean; shop: { id: string; name: string }; leadDays: number }
export interface DesignCard {
  id: string; slug: string; name: string; description: string; category: string; imageUrl: string; status: DesignStatus;
  designer: { id: string; name: string; rank: Rank };
  likes: number; interests: number; shares: number; comments: number; liked: boolean; interested: boolean; following: boolean;
  campaign: CampaignView | null;
}
export interface CommentView { id: string; text: string; author: string; mine: boolean; createdAt: string }
export interface DesignDetail extends DesignCard { commentList: CommentView[] }
export interface OrderView {
  id: string; number: number; status: OrderStatus; quantity: number; payMode: 'FULL' | 'DEPOSIT'; amountSatang: number; refundReason: string | null; reviewed: boolean; createdAt: string;
  design: { slug: string; name: string; imageUrl: string; status: DesignStatus }; campaign: { goal: number; paid: number };
  payment: { id: string; status: string; simulated: boolean } | null;
}
export interface Me { id: string; name: string; role: Role }
