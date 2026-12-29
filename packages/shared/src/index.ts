// กฎและค่าคงที่ที่ web กับ api ใช้ร่วมกัน (ที่มา: IDEA.md, STACK.md, DESIGN.md)
import { z } from 'zod';

export const ROLES = ['BUYER', 'DESIGNER', 'SHOP', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const DESIGN_STATUSES = ['VALIDATION', 'PLANNING', 'PREORDER', 'PRODUCTION', 'SHIPPING', 'COMPLETED', 'REFUNDED', 'CANCELLED'] as const;
export type DesignStatus = (typeof DESIGN_STATUSES)[number];
export const DESIGN_STATUS_LABEL: Record<DesignStatus, string> = {
  VALIDATION: 'โพสต์ใหม่', PLANNING: 'หาร้านผลิต', PREORDER: 'เปิดจอง', PRODUCTION: 'กำลังผลิต',
  SHIPPING: 'จัดส่ง', COMPLETED: 'ส่งสำเร็จ', REFUNDED: 'คืนเงิน', CANCELLED: 'ยกเลิก',
};
/** สนใจซื้อใช้ก่อนเปิดจองเท่านั้น */
export const canShowInterest = (s: DesignStatus) => s === 'VALIDATION' || s === 'PLANNING';
/** ร้านกดสนใจผลิตได้ก่อนถึงขั้นหาร้านผลิต จากนั้นให้ยื่นใบเสนอราคาแทน */
export const canShowProductionInterest = (s: DesignStatus) => s === 'VALIDATION';
/** แก้ไขและลบโพสต์ได้ก่อนเปิดจองเท่านั้น หลังจากนั้นมีผู้ซื้อและร้านเกี่ยวข้องแล้ว */
export const EDITABLE_STATUSES = ['VALIDATION', 'PLANNING'] as const satisfies readonly DesignStatus[];
export const isBeforePreorder = (s: DesignStatus) => (EDITABLE_STATUSES as readonly DesignStatus[]).includes(s);
/** ซ่อนโพสต์ได้เมื่อไม่มีการจองหรือการผลิตค้างอยู่ */
export const HIDEABLE_STATUSES = [...EDITABLE_STATUSES, 'COMPLETED', 'REFUNDED', 'CANCELLED'] as const satisfies readonly DesignStatus[];
export const canHide = (s: DesignStatus) => (HIDEABLE_STATUSES as readonly DesignStatus[]).includes(s);
/** ขั้นที่ดีไซเนอร์เลื่อนเองได้ */
export const DESIGNER_NEXT: Partial<Record<DesignStatus, DesignStatus>> = { VALIDATION: 'PLANNING' };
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
export const SHOP_TYPES = ['Resin', 'FDM', 'Resin / FDM'] as const;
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

/** เกณฑ์ถ้วยรางวัลจาก IDEA.md ปรับตัวเลขที่นี่ที่เดียว likes, followers และ units ต้องมากกว่าเกณฑ์ */
export const TROPHY_GOALS = { likes: 2000, followers: 1000, units: 500, completed: 3 } as const;
export const TROPHY_KEYS = ['LIKED', 'FOLLOWED', 'FUNDED', 'BESTSELLER', 'DELIVERED'] as const;
export type Trophy = (typeof TROPHY_KEYS)[number];
const n = (v: number) => v.toLocaleString('en-US');
export const TROPHIES: Record<Trophy, { name: string; rule: string }> = {
  LIKED: { name: 'คนชอบเยอะ', rule: `มีโพสต์ที่ไลค์เกิน ${n(TROPHY_GOALS.likes)}` },
  FOLLOWED: { name: 'ขวัญใจผู้ติดตาม', rule: `ผู้ติดตามเกิน ${n(TROPHY_GOALS.followers)} คน` },
  FUNDED: { name: 'จองครบเป้า', rule: 'มีแคมเปญที่ยอดจ่ายจองถึงเป้า' },
  BESTSELLER: { name: 'ขายดี', rule: `จ่ายจองสะสมเกิน ${n(TROPHY_GOALS.units)} ชิ้น` },
  DELIVERED: { name: 'ส่งของได้จริง', rule: `ส่งครบ ${TROPHY_GOALS.completed} แคมเปญ` },
};
/** topLikes คือไลค์ของโพสต์ที่มากที่สุด ส่วน funded คือจำนวนแคมเปญที่ปิดจองแล้วถึงเป้า */
export interface TrophyStats { topLikes: number; followers: number; funded: number; units: number; completed: number }
export const earnedTrophies = (s: TrophyStats): Trophy[] => {
  const earned: Record<Trophy, boolean> = { LIKED: s.topLikes > TROPHY_GOALS.likes, FOLLOWED: s.followers > TROPHY_GOALS.followers, FUNDED: s.funded > 0, BESTSELLER: s.units > TROPHY_GOALS.units, DELIVERED: s.completed >= TROPHY_GOALS.completed };
  return TROPHY_KEYS.filter((k) => earned[k]);
};

/** อันดับคะแนนร้านถ่วงด้วยจำนวนรีวิว */
export const weightedScore = (average: number, count: number) => (count ? (average * count + 4.5 * 10) / (count + 10) : 0);

export const progressPercent = (paid: number, goal: number) => Math.min(100, Math.floor((paid / goal) * 100));

const text = (max: number) => z.string().trim().min(1).max(max);
const id = z.uuid();
export const listDesignsQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
  /** ใส่ได้หลายสถานะ คั่นด้วยจุลภาค */
  status: z.string().transform((v) => v.split(',')).pipe(z.array(z.enum(DESIGN_STATUSES)).max(DESIGN_STATUSES.length)).optional(),
  /** เฉพาะดีไซเนอร์ที่ติดตาม ต้องเข้าสู่ระบบ */
  following: z.literal('1').optional(),
  sort: z.enum(['trending', 'likes', 'interests', 'latest', 'closing']).default('trending'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export const MAX_IMAGES = 10, MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const createDesignInput = z.object({
  name: text(60), description: text(500), category: z.enum(CATEGORIES),
  /** imageKey ที่เพิ่งอัปโหลด หรือ URL ภาพเดิมของโพสต์ตอนแก้ไข ภาพแรกคือภาพปก */
  images: z.array(z.string().min(1).max(200)).min(1).max(MAX_IMAGES).refine((v) => new Set(v).size === v.length, 'มีภาพซ้ำกัน'),
  ownsRights: z.literal(true),
});
export const becomeDesignerInput = z.object({ bio: z.string().trim().max(300) });
/** ไม่ส่งภาพมา = ใช้ภาพเดิม */
export const updateDesignInput = createDesignInput.partial({ images: true });
/** revision คือฉบับที่ทีมงานเห็นตอนตรวจ กันการอนุมัติฉบับที่ถูกแก้ระหว่างนั้น */
export const moderateInput = z.object({ approve: z.boolean(), revision: z.number().int().min(0) });
/** วันที่คาดว่าจะเปิดจอง null คือยังไม่กำหนด */
export const openDateInput = z.object({ opensAt: z.iso.datetime().nullable() });
export const commentInput = z.object({ text: text(300) });
export const shareInput = z.object({ channel: z.enum(SHARE_CHANNELS) });
export const reportInput = z.object({ reason: z.enum(['SPAM', 'COPYRIGHT', 'IMPERSONATION']), detail: z.string().trim().max(300).optional(), designId: id.optional(), commentId: id.optional() })
  .refine((v) => !!v.designId !== !!v.commentId, 'ต้องระบุโพสต์หรือความคิดเห็นอย่างใดอย่างหนึ่ง');
/** before คือเวลาของรายงานล่าสุดที่ทีมงานเห็น รายงานที่เข้ามาหลังจากนั้นต้องยังรอตรวจ */
export const dismissReportsInput = z.object({ before: z.iso.datetime() });
export const hideDesignInput = z.object({ revision: z.number().int().min(0), reason: text(300) });
export const quoteInput = z.object({ unitCostSatang: z.number().int().positive().max(100_000_000), moq: z.number().int().positive().max(100_000), leadDays: z.number().int().positive().max(365), terms: text(500) });
export const openCampaignInput = z.object({
  quoteId: id, priceSatang: z.number().int().positive().max(100_000_000), goal: z.number().int().positive().max(100_000),
  closesAt: z.iso.datetime(), sampleConfirmed: z.literal(true),
});
export const createOrderInput = z.object({
  campaignId: id, quantity: z.number().int().min(1).max(10), payMode: z.enum(['FULL', 'DEPOSIT']),
  method: z.enum(['PROMPTPAY', 'CARD']), address: text(500),
});
export const shipmentInput = z.object({ carrier: text(50), trackingNumber: z.string().trim().regex(/^[A-Za-z0-9-]{5,40}$/, 'เลขพัสดุใช้ได้เฉพาะ A-Z, 0-9 และขีด ยาว 5-40 ตัว') });
export const pageQuery = z.object({ page: z.coerce.number().int().min(1).max(1000).default(1) });
export const listOrdersQuery = pageQuery.extend({ status: z.enum(ORDER_STATUSES).optional() });
export const trophyKey = z.enum(TROPHY_KEYS);
export const revokeTrophyInput = z.object({ reason: text(300) });
export const refundRequestInput = z.object({ reason: text(300) });
export const mockPaymentInput = z.object({ outcome: z.enum(['SUCCEEDED', 'FAILED']) });
const score = z.number().int().min(1).max(5);
export const reviewInput = z.object({ designScore: score, shopScore: score, text: text(300) });

/** รับลิงก์หรือชื่อบัญชี แล้วคืนลิงก์ https ของเว็บนั้นเท่านั้น ค่าว่างคือไม่แสดง */
function contactLink(value: string, hosts: string[], handle: RegExp, fromHandle: (name: string) => string): string | null {
  if (!value) return '';
  if (!hosts.includes(value.toLowerCase()) && handle.test(value)) return fromHandle(value);
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`), host = u.hostname.replace(/^(www|m|web)\./, '');
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port || !hosts.includes(host) || u.pathname === '/') return null;
    const profile = host === 'facebook.com' && u.pathname === '/profile.php' ? u.searchParams.get('id') : null;
    return `https://${host}${u.pathname}${profile ? `?id=${encodeURIComponent(profile)}` : ''}`;
  } catch { return null; }
}
function websiteLink(value: string): string | null {
  if (!value) return '';
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
    return /^https?:$/.test(u.protocol) && !u.username && !u.password && u.hostname.includes('.') ? u.href : null;
  } catch { return null; }
}
const contact = (message: string, parse: (v: string) => string | null) => z.string().trim().max(200).transform((v, ctx) => {
  const link = parse(v);
  if (link === null) { ctx.addIssue({ code: 'custom', message }); return z.NEVER; }
  return link;
});
/** ส่วนที่ร้านแก้เองได้ ชื่อ ประเภท สถานะยืนยัน และคะแนน ร้านแก้เองไม่ได้ */
export const shopProfileInput = z.object({
  description: z.string().trim().max(1000), material: text(100), leadDays: z.number().int().min(1).max(365),
  facebook: contact('ลิงก์ Facebook ไม่ถูกต้อง', (v) => contactLink(v, ['facebook.com', 'fb.com'], /^@?[\w.]{3,50}$/, (n) => `https://facebook.com/${n.replace('@', '')}`)),
  instagram: contact('ลิงก์ Instagram ไม่ถูกต้อง', (v) => contactLink(v, ['instagram.com'], /^@?[\w.]{1,30}$/, (n) => `https://instagram.com/${n.replace('@', '')}`)),
  line: contact('LINE ไม่ถูกต้อง', (v) => contactLink(v, ['line.me', 'lin.ee'], /^@?[\w.-]{3,30}$/, (n) => `https://line.me/R/ti/p/${n.startsWith('@') ? n : `~${n}`}`)),
  website: contact('ลิงก์เว็บไซต์ไม่ถูกต้อง', websiteLink),
  phone: contact('เบอร์โทรไม่ถูกต้อง', (v) => (!v || (/^\+?[\d\s-]+$/.test(v) && /^\d{9,15}$/.test(v.replace(/\D/g, ''))) ? v : null)),
});
/** ใบสมัครเปิดร้าน ต้องมีช่องทางติดต่ออย่างน้อยหนึ่งช่องให้ทีมงานตรวจสอบ */
export const shopApplicationInput = shopProfileInput.extend({ name: text(60), type: z.enum(SHOP_TYPES), agreed: z.literal(true) })
  .refine((v) => v.facebook || v.instagram || v.line || v.website || v.phone, 'ใส่ช่องทางติดต่ออย่างน้อยหนึ่งช่อง');
export const moderateShopInput = z.discriminatedUnion('approve', [
  z.object({ approve: z.literal(true), revision: z.number().int().min(0) }),
  z.object({ approve: z.literal(false), revision: z.number().int().min(0), reason: text(300) }),
]);

// รูปแบบข้อมูลที่ API ส่งให้หน้าเว็บ
export interface ShopSummary { id: string; name: string; type: string; material: string; leadDays: number; average: number; reviews: number; jobs: number; rankScore: number }
export type ShopProfile = z.output<typeof shopProfileInput>;
/** รายการคำสั่งซื้อที่ทีมงานเห็น ไม่มีที่อยู่ผู้ซื้อ */
export interface AdminOrders {
  items: { id: string; number: number; status: OrderStatus; quantity: number; payMode: 'FULL' | 'DEPOSIT'; amountSatang: number; createdAt: string; buyer: string; shop: string; design: { slug: string; name: string }; refundReason: string | null; refundRejection: string | null; shipment: Shipment | null }[];
  page: number; pages: number; total: number; counts: Record<OrderStatus, number>;
}
export interface ReportedItem {
  id: string; latestAt: string; design: { slug: string; name: string; status: DesignStatus; moderation: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED'; images: string[]; description: string; revision: number; designer: string };
  /** null คือรายงานโพสต์ */
  comment: { text: string; author: string; deleted: boolean } | null;
  reports: { id: string; reason: keyof typeof REPORT_REASONS; detail: string | null; reporter: string; createdAt: string }[];
}
export interface ShopApplication extends ShopProfile { id: string; name: string; type: string; rejection: string | null; revision: number; submittedAt: string }
export interface ShopDetail extends ShopSummary, Omit<ShopProfile, 'material' | 'leadDays'> { partners: Partner[]; reviewList: { id: string; score: number; text: string; author: string; design: string }[] }
export interface CampaignView { id: string; priceSatang: number; goal: number; paid: number; closesAt: string; open: boolean; shop: { id: string; name: string }; leadDays: number;
  /** ผู้ที่เปิดดูเป็นร้านที่ผลิตงานนี้ จึงจองและรีวิวไม่ได้ */
  producing: boolean;
  /** คนดูเป็นทีมงาน จึงจองไม่ได้ */
  staff: boolean }
export interface DesignCard {
  id: string; slug: string; name: string; description: string; category: string; imageUrl: string; status: DesignStatus;
  /** ทุกภาพตามลำดับ ภาพแรกคือ imageUrl */
  images: string[];
  designer: { id: string; name: string; rank: Rank };
  /** วันที่คาดว่าจะเปิดจอง มีค่าเฉพาะก่อนเปิดจองและยังไม่เลยกำหนด */
  opensAt: string | null;
  likes: number; interests: number; shares: number; comments: number; liked: boolean; interested: boolean; following: boolean;
  /** ผู้ที่เปิดดูเป็นเจ้าของผลงาน จึงจองและรีวิวไม่ได้ */
  mine: boolean;
  /** มีค่าเมื่อผู้ที่เปิดดูเป็นร้านผลิต และบอกเฉพาะข้อมูลของร้านนั้นเอง */
  viewerShop: { verified: boolean; interested: boolean; quoted: boolean } | null;
  campaign: CampaignView | null;
}
/** คู่ร่วมงานที่ร้านยืนยันแล้ว covers คือภาพปกงานล่าสุดไม่เกิน 3 ภาพ */
export interface Partner { id: string; name: string; projects: number; covers: string[] }
/** งานที่ส่งมอบสำเร็จของดีไซเนอร์กับร้านคู่หนึ่ง */
export interface PartnerWork { designer: { id: string; name: string }; shop: { id: string; name: string }; designs: DesignCard[] }
export interface DesignerProfile {
  id: string; name: string; bio: string; rank: Rank; followers: number; following: boolean; designs: DesignCard[];
  /** revoked คือเหตุผลที่ทีมงานถอน ส่งให้เฉพาะเจ้าของและทีมงาน */
  trophies: { key: Trophy; earned: boolean; revoked: string | null }[];
  /** เฉพาะร้านที่ยืนยันแล้ว projects นับงานที่ส่งมอบสำเร็จ */
  partners: Partner[];
  reviews: { id: string; score: number; text: string; author: string; design: string }[];
}
/** ดีไซเนอร์ที่ร้านเคยส่งมอบงานให้สำเร็จ */
export interface ShopPartner { id: string; name: string; projects: number; confirmed: boolean }
export interface CommentView { id: string; text: string; author: string; mine: boolean; createdAt: string }
export interface DesignDetail extends DesignCard { commentList: CommentView[] }
export interface OrderView {
  id: string; number: number; status: OrderStatus; quantity: number; payMode: 'FULL' | 'DEPOSIT'; amountSatang: number; refundReason: string | null; refundRejection: string | null; reviewed: boolean; createdAt: string;
  design: { slug: string; name: string; imageUrl: string; status: DesignStatus }; campaign: { goal: number; paid: number };
  payment: { id: string; status: string; simulated: boolean } | null;
  shipment: Shipment | null;
}
export interface Shipment { carrier: string; trackingNumber: string; shippedAt: string }
/** รายการจัดส่งที่ร้านเจ้าของงานเห็น ที่อยู่ส่งเฉพาะระหว่างผลิตและจัดส่ง */
export interface ShipmentList {
  design: { slug: string; name: string; status: DesignStatus }; page: number; pages: number; total: number; shipped: number;
  items: { id: string; number: number; buyer: string; quantity: number; payMode: 'FULL' | 'DEPOSIT'; address: string | null; refundRequested: boolean; shipment: Shipment | null }[];
}
export interface Me { id: string; name: string; role: Role }
