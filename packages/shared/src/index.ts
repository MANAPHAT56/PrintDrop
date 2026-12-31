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

/** ส่วนแบ่งแพลตฟอร์มจากราคาสินค้า รวมค่ารับชำระเงินแล้ว ไม่คิดจากค่าส่ง เป็นอัตราทดลอง แก้ที่นี่ที่เดียว */
export const PLATFORM_FEE_PERCENT = 10;
export const platformFee = (priceSatang: number) => Math.round((priceSatang * PLATFORM_FEE_PERCENT) / 100);
/** เงินที่ดีไซเนอร์ได้ต่อชิ้น = ราคาขาย − ราคาผลิตที่ร้านเสนอ − ส่วนแบ่งแพลตฟอร์ม ติดลบคือขาดทุน */
export const designerShare = (priceSatang: number, unitCostSatang: number) => priceSatang - unitCostSatang - platformFee(priceSatang);

/** อัตราค่ารับชำระเงินสมมติ หน่วย 1/10,000 ยังไม่รวม VAT ใช้ประมาณให้ผู้ซื้อเห็นก่อนจ่าย และใช้ในระบบจำลอง ระบบจริงใช้ยอดที่ผู้ให้บริการหัก */
export const PAYMENT_FEE_RATE = { PROMPTPAY: 165, CARD: 365 } as const;
export type PayMethod = keyof typeof PAYMENT_FEE_RATE;
export const paymentFee = (amountSatang: number, method: PayMethod) => Math.round((amountSatang * PAYMENT_FEE_RATE[method] * 107) / 1_000_000);
/** PROBLEM คืนเต็ม, BEFORE_PRODUCTION เปลี่ยนใจก่อนผลิต หักค่ารับชำระเงิน, AFTER_PRODUCTION ทีมงานเลือกยอดคืน */
export type RefundKind = 'PROBLEM' | 'BEFORE_PRODUCTION' | 'AFTER_PRODUCTION';
export const REFUND_KIND_LABEL: Record<RefundKind, string> = { PROBLEM: 'มีปัญหากับสินค้าหรือร้าน', BEFORE_PRODUCTION: 'เปลี่ยนใจก่อนเริ่มผลิต', AFTER_PRODUCTION: 'เปลี่ยนใจหลังเริ่มผลิต' };

export const CLOTHING = 'เสื้อผ้า';
export const CATEGORIES = ['ฟิกเกอร์', 'ของสะสม', 'ของตั้งโต๊ะ', CLOTHING] as const;
/** ไซซ์ที่ดีไซเนอร์เลือกเปิดขายได้ เรียงจากเล็กไปใหญ่ */
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', 'ฟรีไซซ์'] as const;
export const needsSize = (category: string) => category === CLOTHING;
/** จำนวนแยกตามรูปแบบและไซซ์ที่ผู้ซื้อเลือก */
export interface OptionCount { variant: string | null; size: string | null; quantity: number }
/** รูปแบบสินค้า เช่น สี imageUrl คือภาพปกของรูปแบบ */
export interface Variant { name: string; imageUrl: string | null }
export const PREMIUM_SHOP = 'ของพรีเมียม';
/** ร้านหนึ่งเลือกได้หลายประเภท */
export const SHOP_TYPES = ['Resin', 'FDM', CLOTHING, PREMIUM_SHOP] as const;
/** หมวดเสื้อผ้าต้องเป็นร้านเสื้อผ้า หมวดอื่นต้องมีเครื่องพิมพ์ 3D */
export const canMake = (types: string[], category: string) => category === CLOTHING ? types.includes(CLOTHING) : types.includes('Resin') || types.includes('FDM');
/** รับผลิตงานของดีไซเนอร์ได้อย่างน้อยหนึ่งหมวด */
export const isProducer = (types: string[]) => CATEGORIES.some((c) => canMake(types, c));
/** ร้านที่ไม่ได้ลงประเภทนี้ใช้ระบบของพรีเมียมไม่ได้ */
export const doesPremium = (types: string[]) => types.includes(PREMIUM_SHOP);
export const SHOP_TYPE_LABEL: Record<(typeof SHOP_TYPES)[number], string> = { Resin: 'พิมพ์ 3D เรซิน (Resin)', FDM: 'พิมพ์ 3D เส้นพลาสติก (FDM)', [CLOTHING]: 'เสื้อผ้า เช่น สกรีน ปัก ตัดเย็บ', [PREMIUM_SHOP]: 'ของพรีเมียม เช่น ของแจกติดโลโก้' };
export const SHARE_CHANNELS = ['copy', 'line', 'facebook', 'x', 'device', 'story'] as const;
export const REPORT_REASONS = { SPAM: 'สแปม', COPYRIGHT: 'ละเมิดลิขสิทธิ์', IMPERSONATION: 'แอบอ้างตัวตน' } as const;

/** ค่าสมมติจาก mockup ต้องยืนยันก่อนใช้จริง */
export const DEPOSIT_PERCENT = 50;
/** ปิดมัดจำในรอบทดลอง เพราะยังไม่มีวิธีเก็บเงินส่วนที่เหลือ คำสั่งซื้อมัดจำเดิมยังแสดงได้ */
export const DEPOSIT_ENABLED: boolean = false;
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
/** ลิงก์และไฟล์ประกอบรายละเอียดของโพสต์ อย่างละไม่เกินเท่านี้ */
export const MAX_ATTACHMENTS = 3;
const unique = (v: string[]) => new Set(v).size === v.length;
const postLink = z.string().trim().min(1).max(500).transform((v, ctx) => {
  const link = websiteLink(v);
  if (!link) { ctx.addIssue({ code: 'custom', message: 'ลิงก์ไม่ถูกต้อง' }); return z.NEVER; }
  return link;
});
/** จำนวนรูปแบบต่อโพสต์ เป็นข้อเสนอใน IDEA.md */
export const MIN_VARIANTS = 2, MAX_VARIANTS = 10, MAX_VARIANT_NAME = 30;
/** image เป็นค่าแบบเดียวกับ images ไม่ส่งมา = ไม่มีภาพปก */
const variantInput = z.object({ name: z.string().trim().min(1, 'ใส่ชื่อรูปแบบให้ครบ').max(MAX_VARIANT_NAME, `ชื่อรูปแบบยาวได้ไม่เกิน ${MAX_VARIANT_NAME} ตัวอักษร`), image: z.string().min(1).max(200).optional() });
const designInput = z.object({
  name: text(60), description: text(500), category: z.enum(CATEGORIES),
  sizes: z.array(z.enum(SIZES)).max(SIZES.length).default([]),
  /** imageKey ที่เพิ่งอัปโหลด หรือ URL ภาพเดิมของโพสต์ตอนแก้ไข ภาพแรกคือภาพปก */
  images: z.array(z.string().min(1).max(200)).min(1).max(MAX_IMAGES).refine((v) => new Set(v).size === v.length, 'มีภาพซ้ำกัน'),
  /** ค่าว่างคือมีแบบเดียว ไม่ส่งมา = ใช้ของเดิม */
  variants: z.array(variantInput).max(MAX_VARIANTS, `ใส่ได้ไม่เกิน ${MAX_VARIANTS} รูปแบบ`).refine((v) => !v.length || v.length >= MIN_VARIANTS, `ถ้าแยกรูปแบบ ต้องมีอย่างน้อย ${MIN_VARIANTS} รูปแบบ`).refine((v) => unique(v.map((x) => x.name.toLowerCase())), 'ชื่อรูปแบบซ้ำกัน').optional(),
  /** ไม่ส่งมา = ใช้ของเดิม */
  links: z.array(postLink).max(MAX_ATTACHMENTS).refine(unique, 'มีลิงก์ซ้ำกัน').optional(),
  /** id จากการอัปโหลดไฟล์แนบ */
  files: z.array(id).max(MAX_ATTACHMENTS).refine(unique, 'มีไฟล์ซ้ำกัน').optional(),
  ownsRights: z.literal(true),
});
const sized = (v: { category: string; sizes: string[] }) => !needsSize(v.category) || v.sizes.length > 0, SIZE_MISSING = { message: 'เลือกไซซ์ที่เปิดขายอย่างน้อยหนึ่งไซซ์', path: ['sizes'] };
/** หมวดอื่นไม่เก็บไซซ์ และเรียงไซซ์จากเล็กไปใหญ่เสมอ */
const tidySizes = <T extends { category: string; sizes: string[] }>(v: T): T => ({ ...v, sizes: needsSize(v.category) ? SIZES.filter((s) => v.sizes.includes(s)) : [] });
export const createDesignInput = designInput.refine(sized, SIZE_MISSING).transform(tidySizes);
export const becomeDesignerInput = z.object({ bio: z.string().trim().max(300) });
/** ไม่ส่งภาพมา = ใช้ภาพเดิม */
export const updateDesignInput = designInput.partial({ images: true }).refine(sized, SIZE_MISSING).transform(tidySizes);
/** revision คือฉบับที่ทีมงานเห็นตอนตรวจ กันการอนุมัติฉบับที่ถูกแก้ระหว่างนั้น */
export const moderateInput = z.object({ approve: z.boolean(), revision: z.number().int().min(0) });
/** วันที่คาดว่าจะเปิดจอง null คือยังไม่กำหนด */
export const openDateInput = z.object({ opensAt: z.iso.datetime().nullable() });
export const commentInput = z.object({ text: text(300) });
export const shareInput = z.object({ channel: z.enum(SHARE_CHANNELS) });
export const reportInput = z.object({ reason: z.enum(['SPAM', 'COPYRIGHT', 'IMPERSONATION']), detail: z.string().trim().max(300).optional(), designId: id.optional(), commentId: id.optional(), clipId: id.optional() })
  .refine((v) => [v.designId, v.commentId, v.clipId].filter(Boolean).length === 1, 'ต้องระบุโพสต์ วิดีโอ หรือความคิดเห็นอย่างใดอย่างหนึ่ง');
/** ขีดจำกัดวิดีโอสั้นเป็นข้อเสนอใน IDEA.md ปรับที่นี่ที่เดียว */
export const MAX_CLIP_SECONDS = 60, MAX_CLIP_BYTES = 50 * 1024 * 1024, MAX_CLIPS_PER_DAY = 10;
/** ไฟล์สำหรับผลิต ขีดจำกัดเป็นข้อเสนอใน IDEA.md */
export const MAX_PRODUCTION_FILES = 10, MAX_PRODUCTION_BYTES = 50 * 1024 * 1024;
export const PRODUCTION_TYPES = ['stl', '3mf', 'obj', 'step', 'stp', 'png', 'pdf'] as const;
/** สถานะที่ร้านของแคมเปญเปิดไฟล์ผลิตได้ ก่อนเปิดจองใช้ได้เฉพาะร้านที่ดีไซเนอร์เปิดให้ */
export const PRODUCTION_FILE_STATUSES = ['PREORDER', 'PRODUCTION', 'SHIPPING'] as const satisfies readonly DesignStatus[];
/** สถานะที่ดีไซเนอร์เพิ่มและลบไฟล์ผลิตได้ */
export const canEditProductionFiles = (s: DesignStatus) => isBeforePreorder(s) || (PRODUCTION_FILE_STATUSES as readonly DesignStatus[]).includes(s);
/** ข้อความร่าง ต้องให้ผู้รู้กฎหมายตรวจก่อนเปิดใช้จริง ระบบเก็บสำเนาที่ร้านยอมรับ */
export const PRODUCTION_TERMS = 'ร้านจะใช้ไฟล์นี้ผลิตงานนี้เท่านั้น ไม่ส่งต่อหรือขายไฟล์ ไม่ผลิตเกินคำสั่งซื้อ และลบไฟล์เมื่อจบงาน';
/** terms คือข้อความที่ร้านเห็น ถ้าข้อความเปลี่ยนแล้วต้องอ่านใหม่ */
export const acceptProductionInput = z.object({ terms: z.literal(PRODUCTION_TERMS, 'ข้อตกลงเปลี่ยนแล้ว โหลดหน้าใหม่แล้วอ่านอีกครั้ง') });
/** designId คือผลงานของตัวเองที่ผูกกับวิดีโอ ค่าว่างคือไม่ผูก */
export const clipInput = z.object({ caption: text(200), designId: z.union([id, z.literal('').transform(() => null), z.null()]) });
/** ค่าจากฟอร์มที่ส่งพร้อมไฟล์เป็นข้อความทั้งหมด */
export const createClipInput = clipInput.extend({ ownsRights: z.literal('true') });
export const moderateClipInput = moderateInput.extend({ reason: text(300).optional() }).refine((v) => v.approve || !!v.reason, 'บอกเหตุผลที่ไม่อนุมัติ');
export const listClipsQuery = z.object({ following: z.literal('1').optional(), designId: id.optional(), designerId: id.optional(), page: z.coerce.number().int().min(1).max(1000).default(1) });
/** before คือเวลาของรายงานล่าสุดที่ทีมงานเห็น รายงานที่เข้ามาหลังจากนั้นต้องยังรอตรวจ */
export const dismissReportsInput = z.object({ before: z.iso.datetime() });
export const hideDesignInput = z.object({ revision: z.number().int().min(0), reason: text(300) });
export const quoteInput = z.object({ unitCostSatang: z.number().int().positive().max(100_000_000), moq: z.number().int().positive().max(100_000), maxQty: z.number().int().positive().max(100_000), leadDays: z.number().int().positive().max(365), terms: text(500) })
  .refine((q) => q.maxQty >= q.moq, { path: ['maxQty'], message: 'จำนวนสูงสุดต้องไม่ต่ำกว่าจำนวนขั้นต่ำ' });
export const openCampaignInput = z.object({
  quoteId: id, priceSatang: z.number().int().positive().max(100_000_000), goal: z.number().int().positive().max(100_000),
  closesAt: z.iso.datetime(), sampleConfirmed: z.literal(true),
});
export const createOrderInput = z.object({
  campaignId: id, quantity: z.number().int().min(1).max(10), size: z.enum(SIZES).optional(), variant: text(MAX_VARIANT_NAME).optional(), payMode: z.enum(['FULL', 'DEPOSIT']).refine((m) => DEPOSIT_ENABLED || m === 'FULL', 'ตอนนี้รับเฉพาะจ่ายเต็มจำนวน'),
  method: z.enum(['PROMPTPAY', 'CARD']), address: text(500),
});
export const shipmentInput = z.object({ carrier: text(50), trackingNumber: z.string().trim().regex(/^[A-Za-z0-9-]{5,40}$/, 'เลขพัสดุใช้ได้เฉพาะ A-Z, 0-9 และขีด ยาว 5-40 ตัว') });
export const pageQuery = z.object({ page: z.coerce.number().int().min(1).max(1000).default(1) });
export const listOrdersQuery = pageQuery.extend({ status: z.enum(ORDER_STATUSES).optional() });
export const trophyKey = z.enum(TROPHY_KEYS);
export const revokeTrophyInput = z.object({ reason: text(300) });
export const refundRequestInput = z.object({ cause: z.enum(['CHANGED_MIND', 'PROBLEM']), reason: text(300) });
export const rejectRefundInput = z.object({ reason: text(300) });
/** deductFee ใช้เฉพาะคำขอหลังเริ่มผลิต กรณีอื่นระบบใช้กติกาเอง */
export const approveRefundInput = z.object({ deductFee: z.boolean().optional() });
/** live คือตัดเงินจริง */
export interface PaymentMode { provider: 'mock' | 'stripe' | 'disabled'; live: boolean }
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
const shopTypes = z.array(z.enum(SHOP_TYPES)).min(1, 'เลือกประเภทร้านอย่างน้อยหนึ่งแบบ').max(SHOP_TYPES.length).transform((v): string[] => SHOP_TYPES.filter((t) => v.includes(t)));
export const shopTypesInput = z.object({ types: shopTypes });
export const shopApplicationInput = shopProfileInput.extend({ name: text(60), types: shopTypes, agreed: z.literal(true) })
  .refine((v) => v.facebook || v.instagram || v.line || v.website || v.phone, 'ใส่ช่องทางติดต่ออย่างน้อยหนึ่งช่อง');
export const moderateShopInput = z.discriminatedUnion('approve', [
  z.object({ approve: z.literal(true), revision: z.number().int().min(0) }),
  z.object({ approve: z.literal(false), revision: z.number().int().min(0), reason: text(300) }),
]);

// ของพรีเมียม: ลูกค้าขอใบเสนอราคาตามแบบฟอร์มของร้าน แล้วตกลงและจ่ายกับร้านเอง
export const PREMIUM_TECHNIQUES = ['พิมพ์ 3D', 'สกรีน', 'ปัก', 'เลเซอร์', 'พิมพ์ UV', 'อื่น ๆ'] as const;
export const PREMIUM_CATEGORIES = ['เสื้อผ้า', 'แก้วและขวดน้ำ', 'กระเป๋า', 'เครื่องเขียน', 'พวงกุญแจ', 'ของตั้งโต๊ะ', 'อื่น ๆ'] as const;
export const premiumPostInput = designInput.pick({ description: true, images: true, links: true, files: true, ownsRights: true }).extend({ title: text(60), category: z.enum(PREMIUM_CATEGORIES), technique: z.enum(PREMIUM_TECHNIQUES) });
export const listPremiumQuery = z.object({ category: z.enum(PREMIUM_CATEGORIES).optional(), technique: z.enum(PREMIUM_TECHNIQUES).optional(), page: z.coerce.number().int().min(1).max(1000).default(1) });

export const FIELD_TYPES = { TEXT: 'ข้อความสั้น', LONGTEXT: 'ข้อความยาว', NUMBER: 'ตัวเลข', DATE: 'วันที่', CHOICE: 'ตัวเลือก', FILE: 'ไฟล์แนบ' } as const;
export type FieldType = keyof typeof FIELD_TYPES;
export const MAX_FIELDS = 10, MAX_OPTIONS = 10, MAX_QUANTITY = 1_000_000;
/** ร้านห้ามใช้แบบฟอร์มเก็บข้อมูลยืนยันตัวตนหรือข้อมูลการเงิน */
const SENSITIVE = /รหัสผ่าน|รหัสลับ|บัตรประชาชน|บัตร\s*ปชช|เลขบัตร|บัตรเครดิต|บัตรเดบิต|พาสปอร์ต|หนังสือเดินทาง|เลขบัญชี|เลขที่บัญชี|password|passport|credit\s*card|\b(cvv|cvc|otp|pin)\b/i;
const fieldInput = z.object({ id: z.string().regex(/^[a-z0-9]{1,20}$/), label: text(60), type: z.enum(Object.keys(FIELD_TYPES) as [FieldType, ...FieldType[]]), required: z.boolean(), options: z.array(text(60)).max(MAX_OPTIONS) })
  .superRefine((f, ctx) => {
    if (SENSITIVE.test([f.label, ...f.options].join(' '))) ctx.addIssue({ code: 'custom', message: `ช่อง "${f.label}" ขอข้อมูลส่วนตัวหรือการเงินไม่ได้` });
    if (f.type === 'CHOICE' ? f.options.length < 2 || new Set(f.options).size !== f.options.length : f.options.length) ctx.addIssue({ code: 'custom', message: `ช่อง "${f.label}" ต้องมีตัวเลือก 2 ถึง ${MAX_OPTIONS} รายการที่ไม่ซ้ำกัน` });
  });
export type PremiumField = z.output<typeof fieldInput>;
export const premiumTemplateInput = z.object({
  open: z.boolean(), note: z.string().trim().max(500), minQuantity: z.number().int().min(1).max(MAX_QUANTITY),
  fields: z.array(fieldInput).max(MAX_FIELDS).refine((v) => new Set(v.map((f) => f.id)).size === v.length, 'มีช่องซ้ำกัน'),
});
export type PremiumTemplateInput = z.output<typeof premiumTemplateInput>;
/** ใช้เมื่อร้านยังไม่เคยตั้งแบบฟอร์ม */
export const DEFAULT_TEMPLATE: PremiumTemplateInput = { open: false, note: '', minQuantity: 1, fields: [
  { id: 'detail', label: 'รายละเอียดงาน', type: 'LONGTEXT', required: true, options: [] }, { id: 'date', label: 'วันที่ต้องใช้ของ', type: 'DATE', required: true, options: [] }, { id: 'logo', label: 'ไฟล์โลโก้', type: 'FILE', required: false, options: [] },
] };
export const premiumRequestInput = z.object({
  shopId: id, postId: id.optional(), templateRevision: z.number().int().min(0), quantity: z.number().int().min(1).max(MAX_QUANTITY), contact: z.string().trim().max(100),
  answers: z.record(z.string().max(20), z.string().trim().max(1000)).refine((v) => Object.keys(v).length <= MAX_FIELDS),
});
/** คืนข้อความเมื่อคำตอบใช้ไม่ได้ ช่องไฟล์ต้องให้ API ตรวจเจ้าของไฟล์ต่อ */
export function answerProblem(f: PremiumField, value: string): string | null {
  if (!value) return f.required ? `กรอก "${f.label}"` : null;
  const ok = f.type === 'TEXT' ? value.length <= 200 : f.type === 'NUMBER' ? /^-?\d{1,12}(\.\d{1,4})?$/.test(value) : f.type === 'DATE' ? z.iso.date().safeParse(value).success
    : f.type === 'CHOICE' ? f.options.includes(value) : f.type === 'FILE' ? id.safeParse(value).success : true;
  return ok ? null : `"${f.label}" ไม่ถูกต้อง`;
}
export const premiumQuoteInput = z.object({ totalSatang: z.number().int().positive().max(2_000_000_000), leadDays: z.number().int().positive().max(365), message: z.string().trim().max(500) });
export const declineInput = z.object({ reason: text(300) });

// จ้างผลิต: เจ้าของแบบโพสต์หาร้านโดยไม่เปิดจอง แล้วตกลงและจ่ายกับร้านเอง
/** ทั้งสองค่าเป็นข้อเสนอใน IDEA.md ปรับที่นี่ที่เดียว */
export const HIRE_OPEN_DAYS = 14, MAX_OPEN_HIRE_JOBS = 3;
export const HIRE_CATEGORIES = [...CATEGORIES, 'งานพิมพ์ 3D อื่น ๆ'] as const;
export const HIRE_STATES = { PENDING: 'รอทีมงานตรวจ', REJECTED: 'ไม่ผ่านการตรวจ', OPEN: 'เปิดรับราคา', EXPIRED: 'ปิดรับราคาแล้ว', CHOSEN: 'เลือกร้านแล้ว', CLOSED: 'ปิดงานแล้ว' } as const;
export type HireState = keyof typeof HIRE_STATES;
/** ผลของราคาที่ร้านเสนอ ในมุมของร้าน */
export const HIRE_OUTCOMES = { WAITING: 'รอลูกค้าเลือก', CHOSEN: 'ลูกค้าเลือกร้านคุณ', LOST: 'ลูกค้าเลือกร้านอื่น', CLOSED: 'ปิดงานแล้ว' } as const;
export type HireOutcome = keyof typeof HIRE_OUTCOMES;
const thaiToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
export const hireJobInput = z.object({
  title: text(60), description: text(1000), category: z.enum(HIRE_CATEGORIES), quantity: z.number().int().min(1).max(MAX_QUANTITY),
  neededBy: z.iso.date().refine((v) => v > thaiToday(), 'วันที่ต้องใช้ต้องเป็นวันพรุ่งนี้เป็นต้นไป').refine((v) => v < '2100', 'วันที่ต้องใช้ไม่ถูกต้อง'),
  /** งบรวมทั้งงาน null คือไม่ระบุ */
  budgetSatang: z.number().int().positive().max(2_000_000_000).nullable(),
  /** ร้านเห็นหลังถูกเลือกเท่านั้น */
  contact: text(100),
  /** id ของไฟล์ที่อัปโหลดผ่าน /attachments */
  images: z.array(id).min(1, 'ใส่ภาพอย่างน้อยหนึ่งภาพ').max(MAX_IMAGES).refine(unique, 'มีภาพซ้ำกัน'),
  ownsRights: z.literal(true),
});
/** revision คือโพสต์ฉบับที่ร้านเห็นตอนคิดราคา */
export const hireOfferInput = premiumQuoteInput.extend({ revision: z.number().int().min(0) });
/** revision คือราคาฉบับที่ลูกค้าเห็นตอนเลือก */
export const chooseOfferInput = z.object({ offerId: id, revision: z.number().int().min(0) });
export interface HireJobSummary {
  id: string; number: number; title: string; category: string; quantity: number; neededBy: string; budgetSatang: number | null; state: HireState; createdAt: string; closesAt: string | null; cover: string | null;
  /** จำนวนร้านที่เสนอราคา ส่งให้เจ้าของกับทีมงานเท่านั้น */
  offers: number | null;
  /** ร้านที่เปิดดูเสนอราคาไปแล้ว */
  offered: boolean;
}
export interface HireOfferView { id: string; revision: number; totalSatang: number; leadDays: number; message: string; updatedAt: string; chosen: boolean; shop: { id: string; name: string; /** มีค่าหลังเลือกร้านนี้ */ contacts: ShopContacts | null } }
export interface HireJobView extends HireJobSummary {
  as: 'OWNER' | 'SHOP' | 'ADMIN'; description: string; images: string[]; revision: number; rejection: string | null; editable: boolean;
  /** ร้านเห็นชื่อและช่องทางติดต่อหลังถูกเลือกเท่านั้น */
  owner: string | null; contact: string | null;
  /** เจ้าของเห็นทุกร้าน ร้านเห็นเฉพาะของตัวเอง */
  offerList: HireOfferView[];
  fileCount: number; files: { id: string; name: string; size: number; createdAt: string; downloadedAt: string | null }[]; termsAcceptedAt: string | null;
}
export interface MyHireOffer { id: string; totalSatang: number; leadDays: number; outcome: HireOutcome; job: { id: string; number: number; title: string }; /** ยังเปิดดูงานได้ */ open: boolean }

export const CONTACT_CHANNELS = ['facebook', 'instagram', 'line', 'website', 'phone'] as const;
export type ContactChannel = (typeof CONTACT_CHANNELS)[number];
export const contactClickInput = z.object({ channel: z.enum(CONTACT_CHANNELS) });
export const PREMIUM_STATUS_LABEL = { SENT: 'รอร้านตอบ', QUOTED: 'ได้ราคาแล้ว', DECLINED: 'ร้านไม่รับงาน', CANCELLED: 'ยกเลิกแล้ว' } as const;
export type PremiumStatus = keyof typeof PREMIUM_STATUS_LABEL;

// รูปแบบข้อมูลที่ API ส่งให้หน้าเว็บ
export type ShopContacts = Pick<ShopProfile, ContactChannel>;
export interface ProductionFileView { id: string; name: string; size: number; createdAt: string }
/** ร้านได้ shops และ downloads ว่างเสมอ ส่วน acceptedAt มีเฉพาะร้าน */
export interface ProductionView {
  owner: boolean; editable: boolean; files: ProductionFileView[]; acceptedAt: string | null;
  shops: { quoteId: string; shop: { id: string; name: string }; /** open คือร้านเปิดไฟล์ได้ตอนนี้ */ open: boolean; /** chosen คือร้านของแคมเปญ ปิดสิทธิ์เองไม่ได้ */ chosen: boolean; acceptedAt: string | null }[];
  downloads: { id: string; shop: string; file: string; at: string }[];
}
/** เปิดที่ /attachments/:id */
export interface AttachedFile { id: string; name: string }
export interface PremiumPostView {
  id: string; title: string; description: string; links: string[]; files: AttachedFile[]; category: string; technique: string; images: string[]; mine: boolean;
  /** accepting คือร้านเปิดรับคำขอใบเสนอราคาอยู่ */
  shop: { id: string; name: string; accepting: boolean; contacts: ShopContacts };
  moderation: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED'; revision: number; rejection: string | null;
}
export interface PremiumShop {
  shop: PremiumPostView['shop']; mine: boolean; posts: PremiumPostView[];
  /** null คือร้านไม่ได้เปิดรับคำขอ เจ้าของร้านเห็นแบบฟอร์มของตัวเองเสมอ */
  template: (PremiumTemplateInput & { revision: number }) | null;
}
export interface PremiumAnswer { label: string; type: FieldType; value: string; fileId?: string }
export interface PremiumRequestSummary { id: string; number: number; status: PremiumStatus; createdAt: string; quantity: number; shop: string; buyer: string; post: string | null; totalSatang: number | null }
export interface PremiumRequestView {
  id: string; number: number; status: PremiumStatus; createdAt: string; quantity: number; contact: string; answers: PremiumAnswer[]; buyer: string; shop: PremiumPostView['shop']; post: { id: string; title: string } | null;
  /** ผู้ที่เปิดดูเป็นร้านที่ได้รับคำขอ */
  asShop: boolean; totalSatang: number | null; leadDays: number | null; reply: string | null; repliedAt: string | null;
}
export interface PremiumStats { id: string; name: string; requests: number; quoted: number; contacts: number }
export interface ShopSummary { id: string; name: string; types: string[]; material: string; leadDays: number; average: number; reviews: number; jobs: number; rankScore: number }
export type ShopProfile = z.output<typeof shopProfileInput>;
/** รายการคำสั่งซื้อที่ทีมงานเห็น ไม่มีที่อยู่ผู้ซื้อ */
export interface AdminOrders {
  items: { id: string; number: number; status: OrderStatus; quantity: number; size: string | null; variant: string | null; payMode: 'FULL' | 'DEPOSIT'; amountSatang: number; createdAt: string; buyer: string; shop: string; design: { slug: string; name: string }; refundReason: string | null; refundRejection: string | null; refundSatang: number | null; shipment: Shipment | null }[];
  page: number; pages: number; total: number; counts: Record<OrderStatus, number>;
}
export interface ReportedItem {
  id: string; latestAt: string;
  /** รายงานวิดีโอ หรือความคิดเห็นในวิดีโอ */
  clip: { id: string; caption: string; videoUrl: string; revision: number; moderation: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED'; designer: string } | null;
  /** null เมื่อเป็นเรื่องของวิดีโอ */
  design: { slug: string; name: string; status: DesignStatus; moderation: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED'; images: string[]; variants: Variant[]; description: string; revision: number; designer: string } | null;
  /** null คือรายงานโพสต์หรือวิดีโอ */
  comment: { text: string; author: string; deleted: boolean } | null;
  reports: { id: string; reason: keyof typeof REPORT_REASONS; detail: string | null; reporter: string; createdAt: string }[];
}
export interface ShopApplication extends ShopProfile { id: string; name: string; types: string[]; rejection: string | null; revision: number; submittedAt: string }
export interface ShopDetail extends ShopSummary, Omit<ShopProfile, 'material' | 'leadDays'> { partners: Partner[]; reviewList: { id: string; score: number; text: string; author: string; design: string }[] }
export interface CampaignView { id: string; priceSatang: number; goal: number; paid: number;
  /** จำนวนที่ยังจองได้ ค่าว่างคือร้านไม่ได้จำกัด */
  remaining: number | null;
  closesAt: string; open: boolean; shop: { id: string; name: string }; leadDays: number;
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
  viewerShop: { verified: boolean; /** ร้านรับผลิตหมวดของผลงานนี้ได้ */ makes: boolean; interested: boolean; quoted: boolean; /** ร้านนี้เปิดไฟล์สำหรับผลิตได้ตอนนี้ */ files: boolean } | null;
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
export interface DesignDetail extends DesignCard { sizes: string[]; variants: Variant[]; links: string[]; files: AttachedFile[]; commentList: CommentView[] }
export interface ClipView {
  id: string; videoUrl: string; caption: string; createdAt: string; designer: { id: string; name: string };
  likes: number; comments: number; shares: number; liked: boolean; following: boolean; mine: boolean;
  /** ผลงานที่ผูกไว้และเผยแพร่แล้ว */
  product: DesignCard | null;
}
export interface MyClips {
  products: { id: string; name: string; visible: boolean }[];
  items: { id: string; videoUrl: string; caption: string; designId: string | null; moderation: 'PENDING' | 'APPROVED' | 'REJECTED'; rejection: string | null; likes: number; comments: number; shares: number }[];
}
export interface PendingClip { id: string; videoUrl: string; caption: string; revision: number; designer: string; product: { name: string; slug: string } | null }
export interface OrderView {
  id: string; number: number; status: OrderStatus; quantity: number; size: string | null; variant: string | null; payMode: 'FULL' | 'DEPOSIT'; amountSatang: number; refundReason: string | null; refundRejection: string | null; refundKind: RefundKind | null; reviewed: boolean; createdAt: string;
  design: { slug: string; name: string; imageUrl: string; status: DesignStatus }; campaign: { goal: number; paid: number };
  payment: { id: string; status: string; simulated: boolean; feeSatang: number | null; /** มีค่าระหว่างรอเงินคืนถึงผู้ซื้อ */ refundStatus: 'PENDING' | 'FAILED' | null; refundSatang: number | null } | null;
  shipment: Shipment | null;
}
export interface Shipment { carrier: string; trackingNumber: string; shippedAt: string }
/** รายการจัดส่งที่ร้านเจ้าของงานเห็น ที่อยู่ส่งเฉพาะระหว่างผลิตและจัดส่ง */
export interface ShipmentList {
  design: { slug: string; name: string; status: DesignStatus }; page: number; pages: number; total: number; shipped: number;
  /** จำนวนที่ต้องผลิตแยกตามไซซ์ ว่างเมื่อไม่ใช่เสื้อผ้า */
  options: OptionCount[];
  items: { id: string; number: number; buyer: string; quantity: number; size: string | null; variant: string | null; payMode: 'FULL' | 'DEPOSIT'; address: string | null; refundRequested: boolean; shipment: Shipment | null }[];
}
export interface Me { id: string; name: string; role: Role }
