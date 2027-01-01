// ข้อมูลตัวอย่างสำหรับเครื่องนักพัฒนา ตัวเลขทั้งหมดเป็นค่าสมมติ
import { PrismaPg } from '@prisma/adapter-pg';
import { CLOTHING, type DesignStatus, type FieldType, orderAmount, type OrderStatus, PREMIUM_SHOP, type PremiumField, type Role } from '@printdrop/shared';
import { type Prisma, PrismaClient } from './generated/prisma/client.js';

export const demoId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const DEMO = { ploy: demoId(1), mali: demoId(2), ton: demoId(3), nim: demoId(4), fah: demoId(5), layerlab: demoId(6), printhouse: demoId(7), admin: demoId(8), inkgift: demoId(9) };
const buyer = (i: number) => demoId(100 + i), DAY = 86_400_000;

const EXAMPLE = 'mock_seed_example_';
/** คำสั่งซื้อตัวอย่างให้ครบทุกสถานะ ยอดจองที่นับแล้วไม่เปลี่ยน เรียกซ้ำไม่สร้างเพิ่ม และข้ามรายการที่ถูกแก้ไปแล้ว */
async function seedOrderExamples(db: PrismaClient) {
  if (await db.payment.count({ where: { providerRef: { startsWith: EXAMPLE } } })) return false;
  const campaigns = new Map((await db.campaign.findMany({ where: { design: { slug: { in: ['rabbit-pilot', 'drop-knight'] }, status: 'PREORDER' } }, include: { design: { select: { slug: true } } } })).map((c) => [c.design.slug, c]));
  if (campaigns.size !== 2) return false;
  const added: [buyerId: string, slug: string, status: OrderStatus, payment: 'PENDING' | 'FAILED' | 'REFUNDED', quantity: number, hoursAgo: number, refundReason?: string][] = [
    [DEMO.ploy, 'drop-knight', 'PENDING_PAYMENT', 'PENDING', 1, 1], [DEMO.ploy, 'rabbit-pilot', 'PAYMENT_FAILED', 'FAILED', 2, 5], [DEMO.ploy, 'drop-knight', 'REFUNDED', 'REFUNDED', 1, 30, 'กดสั่งซ้ำ (ตัวอย่าง)'],
    [buyer(5), 'rabbit-pilot', 'PENDING_PAYMENT', 'PENDING', 1, 2], [buyer(6), 'rabbit-pilot', 'REFUNDED', 'REFUNDED', 2, 26, 'เปลี่ยนใจ (ตัวอย่าง)'],
  ];
  await db.$transaction(async (tx) => {
    for (const [i, [buyerId, slug, status, payment, quantity, hoursAgo, refundReason]] of added.entries()) {
      const c = campaigns.get(slug)!, amountSatang = orderAmount(c.priceSatang, quantity, 'FULL');
      await tx.order.create({ data: { campaignId: c.id, buyerId, quantity, payMode: 'FULL', amountSatang, address: 'ที่อยู่ตัวอย่าง', status, refundReason, createdAt: new Date(Date.now() - hoursAgo * 3_600_000),
        payment: { create: { provider: 'mock', providerRef: EXAMPLE + i, method: i % 2 ? 'CARD' : 'PROMPTPAY', amountSatang, status: payment } } } });
    }
    const paid = (ref: string) => ({ status: 'PAID' as const, refundReason: null, shippedAt: null, payment: { providerRef: `mock_seed_${ref}` } });
    await tx.order.updateMany({ where: paid('rabbit-pilot_3'), data: { status: 'REFUND_REQUESTED', refundReason: 'ย้ายที่อยู่ รับของไม่ได้ (ตัวอย่าง)' } });
    await tx.order.updateMany({ where: paid('drop-knight_2'), data: { status: 'REFUND_REQUESTED', refundReason: 'สั่งผิดรุ่น (ตัวอย่าง)' } });
    await tx.order.updateMany({ where: paid('drop-knight_5'), data: { refundReason: 'อยากเปลี่ยนสี (ตัวอย่าง)', refundRejection: 'ร้านยืนยันว่าเลือกสีได้ก่อนผลิต (ตัวอย่าง)' } });
    const deposit = orderAmount(campaigns.get('rabbit-pilot')!.priceSatang, 1, 'DEPOSIT');
    if ((await tx.order.updateMany({ where: paid('rabbit-pilot_4'), data: { payMode: 'DEPOSIT', amountSatang: deposit } })).count) await tx.payment.update({ where: { providerRef: 'mock_seed_rabbit-pilot_4' }, data: { amountSatang: deposit } });
    const delivered = await tx.order.findMany({ where: { status: 'PAID', shippedAt: null, campaign: { design: { slug: 'drop-astronaut', status: 'COMPLETED' } }, payment: { providerRef: { startsWith: 'mock_seed_drop-astronaut_' } } }, select: { id: true, number: true } });
    for (const o of delivered) await tx.order.update({ where: { id: o.id }, data: { carrier: 'ขนส่งตัวอย่าง', trackingNumber: `DEMO-${String(o.number).padStart(5, '0')}`, shippedAt: new Date(Date.now() - 20 * DAY) } });
  }, { timeout: 30_000 });
  return true;
}

type Item = [slug: string, art: string, name: string, designerId: string, category: string, status: DesignStatus, likes: number, interests: number, age: number, campaign?: [price: number, goal: number, paid: number, closesInDays: number, shop: { id: string; leadDays: number }]];
async function seedItem(db: Prisma.TransactionClient, [slug, art, name, designerId, category, status, likes, interests, age, c]: Item, description = 'งานพิมพ์ 3D สูงประมาณ 12 ซม. (ข้อมูลตัวอย่าง)') {
  const createdAt = new Date(Date.now() - age * DAY);
  const d = await db.design.create({ data: { slug, name, designerId, category, status, createdAt, moderation: 'APPROVED', imageUrl: `/art/${art}.jpg`, description } });
  const people = (n: number) => Array.from({ length: n }, (_, i) => ({ userId: buyer(i), designId: d.id, createdAt }));
  await db.like.createMany({ data: people(likes) });
  await db.interest.createMany({ data: people(interests) });
  if (!c) return;
  const [price, goal, paid, closesInDays, shop] = c, closesAt = new Date(Date.now() + closesInDays * DAY), done = closesInDays < 0;
  const q = await db.quote.create({ data: { designId: d.id, shopId: shop.id, unitCostSatang: Math.round(price * 47), moq: goal, maxQty: Math.max(goal, paid) * 2, leadDays: shop.leadDays, terms: 'ข้อเสนอตัวอย่าง' } });
  const campaign = await db.campaign.create({ data: { designId: d.id, quoteId: q.id, shopId: shop.id, priceSatang: price * 100, goal, closesAt, closedAt: done ? closesAt : null } });
  for (let i = 0; i < paid; i++)
    await db.order.create({ data: { campaignId: campaign.id, buyerId: i === 0 ? DEMO.ploy : buyer(i), quantity: 1, payMode: 'FULL', amountSatang: price * 100, address: 'ที่อยู่ตัวอย่าง', status: 'PAID', createdAt,
      payment: { create: { provider: 'mock', providerRef: `mock_seed_${slug}_${i}`, method: 'PROMPTPAY', amountSatang: price * 100, status: 'SUCCEEDED' } },
      ...(status === 'COMPLETED' && i > 0 && i < 4 ? { review: { create: { designScore: 5, shopScore: i === 1 ? 4 : 5, text: 'งานละเอียด แพ็กมาแน่นหนา (รีวิวตัวอย่าง)' } } } : {}) } });
}

/** ฐานข้อมูลเดิมที่ยังใช้ภาพจากภายนอก เปลี่ยนเป็นสินค้าที่ออกแบบเอง ข้ามโพสต์ที่มีคนเปลี่ยนภาพแล้ว ยอดและคำสั่งซื้อไม่เปลี่ยน */
async function useOwnProducts(db: PrismaClient) {
  const rows: [old: string, slug: string, name: string, more?: number[], description?: string][] = [
    ['cat-pilot', 'rabbit-pilot', 'กระต่ายนักบิน', [2, 3]], ['frog-desk', 'drop-pot', 'กระถางหยดยิ้ม'], ['monster-home', 'drop-robot', 'หุ่นยนต์หยด'], ['pumpkin-jar', 'twist-vase', 'แจกันบิดเกลียว'],
    ['old-guard', 'drop-knight', 'หยดอัศวิน'], ['frog-monitor', 'phone-stand', 'ที่วางมือถือหยดยิ้ม'], ['shelf-guard', 'drop-astronaut', 'หยดนักบินอวกาศ', [2, 3]], ['pumpkin-lamp', 'twist-lamp', 'โคมบิดเกลียว'],
    ['drop-tee', 'drop-tee', 'เสื้อยืดหยดยิ้มเก้าตัว', [2], 'เสื้อยืดคอกลมสีขาว สกรีนลายหยดยิ้มเก้าตัวด้านหน้า มีหนึ่งตัวขยิบตา (ข้อมูลตัวอย่าง)'],
    ['denim-jacket', 'layer-tee', 'เสื้อยืด Layer by Layer', [], 'เสื้อยืดสีดำ สกรีนลายหยดที่ก่อขึ้นทีละชั้นเหมือนงานพิมพ์ 3D (ข้อมูลตัวอย่าง)'],
  ];
  const old = { in: ['cat', 'frog', 'monster', 'pumpkin', 'tee', 'jean'].map((n) => `/art/${n}.jpg`) };
  return db.$transaction(async (tx) => {
    let count = 0;
    for (const [from, slug, name, more = [], description] of rows) {
      const d = await tx.design.findFirst({ where: { slug: from, imageUrl: old }, select: { id: true } });
      if (!d) continue;
      count++;
      await tx.design.update({ where: { id: d.id }, data: { slug, name, imageUrl: `/art/${slug}.jpg`, moreImages: more.map((n) => `/art/${slug}-${n}.jpg`), ...(description ? { description } : {}) } });
      for (const p of await tx.payment.findMany({ where: { providerRef: { startsWith: `mock_seed_${from}_` } }, select: { id: true, providerRef: true } })) await tx.payment.update({ where: { id: p.id }, data: { providerRef: p.providerRef!.replace(from, slug) } });
      if (from !== 'cat-pilot') continue;
      for (const [was, now, art] of [['สีฟ้า', 'สีน้ำเงิน', ''], ['สีชมพู', 'สีชมพู', '-pink'], ['สีเขียว', 'สีเขียว', '-green']] as const) {
        await tx.designVariant.updateMany({ where: { designId: d.id, name: was, imageUrl: { startsWith: '/art/cat' } }, data: { name: now, imageUrl: `/art/${slug}${art}.jpg` } });
        if (was !== now) await tx.order.updateMany({ where: { variant: was, campaign: { designId: d.id } }, data: { variant: now } });
      }
    }
    for (const [was, now, title] of [['pumpkin', 'twist-vase', 'แจกันของชำร่วย'], ['monster', 'drop-astronaut', 'มาสคอตบริษัท']] as const) count += (await tx.premiumPost.updateMany({ where: { imageUrl: `/art/${was}.jpg` }, data: { title, imageUrl: `/art/${now}.jpg`, moreImages: was === 'monster' ? [2, 3].map((n) => `/art/${now}-${n}.jpg`) : [] } })).count;
    for (const [was, now, caption] of [['cat', 'rabbit-pilot', 'กระต่ายนักบินพร้อมออกบิน เปิดจองแล้ว'], ['monster', 'drop-knight', 'หยดอัศวิน ดูรายละเอียดรอบตัว']] as const) count += (await tx.clip.updateMany({ where: { videoUrl: `/art/clip-${was}.mp4` }, data: { videoUrl: `/art/clip-${now}.mp4`, caption: `${caption} (ข้อมูลตัวอย่าง)` } })).count;
    return count > 0;
  }, { timeout: 30_000 });
}
const LAMP = 'twist-lamp';
/** ให้ดีไซเนอร์และร้านมีของที่ซื้อเอง และมีงานขั้นจัดส่งที่ใส่เลขพัสดุไปบางส่วน ยอดจองของผลงานเดิมไม่เปลี่ยน ตั้งใจให้ Fah Craft ว่างไว้ดูหน้าที่ยังไม่มีคำสั่งซื้อ */
async function seedRoleOrders(db: PrismaClient) {
  if (await db.payment.count({ where: { providerRef: { startsWith: `mock_seed_${LAMP}_` } } })) return false;
  const house = await db.shop.findUnique({ where: { ownerId: DEMO.printhouse } });
  if (!house || await db.design.count({ where: { slug: LAMP } })) return false;
  // เปลี่ยนชื่อผู้ซื้อของรายการตัวอย่างเดิม ไม่มีใครได้ผลงานของตัวเองหรืองานที่ร้านตัวเองผลิต
  const owners: [buyerId: string, slug: string, i: number][] = [
    [DEMO.mali, 'drop-astronaut', 10], [DEMO.mali, 'phone-stand', 10], [DEMO.ton, 'rabbit-pilot', 10], [DEMO.ton, 'phone-stand', 11], [DEMO.nim, 'drop-knight', 10], [DEMO.nim, 'drop-astronaut', 12],
    [DEMO.layerlab, 'drop-astronaut', 11], [DEMO.layerlab, 'drop-knight', 11], [DEMO.printhouse, 'rabbit-pilot', 11], [DEMO.printhouse, 'phone-stand', 12],
  ];
  await db.$transaction(async (tx) => {
    for (const [buyerId, slug, i] of owners) await tx.order.updateMany({ where: { buyerId: buyer(i), status: 'PAID', refundReason: null, payment: { providerRef: `mock_seed_${slug}_${i}` } }, data: { buyerId } });
    await seedItem(tx, [LAMP, 'twist-lamp', 'โคมบิดเกลียว', DEMO.fah, 'ของตั้งโต๊ะ', 'SHIPPING', 24, 12, 45, [690, 10, 12, -25, house]]);
    const sent = await tx.order.findMany({ where: { payment: { providerRef: { in: Array.from({ length: 7 }, (_, i) => `mock_seed_${LAMP}_${i}`) } } }, select: { id: true, number: true } });
    for (const o of sent) await tx.order.update({ where: { id: o.id }, data: { carrier: 'ขนส่งตัวอย่าง', trackingNumber: `DEMO-${String(o.number).padStart(5, '0')}`, shippedAt: new Date(Date.now() - DAY) } });
  }, { timeout: 30_000 });
  return true;
}
/** วันที่คาดว่าจะเปิดจอง ตั้งใจให้บางผลงานยังไม่กำหนด ไม่ทับค่าที่มีคนตั้งไว้ */
async function seedOpenDates(db: PrismaClient) {
  if (await db.design.count({ where: { expectedOpenAt: { not: null } } })) return false;
  const day = (n: number) => new Date(`${new Date(Date.now() + n * DAY).toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' })}T00:00:00+07:00`);
  let count = 0;
  for (const [slug, n] of [['drop-robot', 14], ['drop-pot', 30]] as const) count += (await db.design.updateMany({ where: { slug, status: { in: ['VALIDATION', 'PLANNING'] } }, data: { expectedOpenAt: day(n) } })).count;
  return count > 0;
}
/** มุมใกล้และด้านหลังของโมเดลเดียวกัน ไว้ลองเลื่อนดูหลายภาพ */
async function seedImages(db: PrismaClient) {
  if (await db.design.count({ where: { moreImages: { isEmpty: false } } })) return false;
  let count = 0;
  for (const slug of ['rabbit-pilot', 'drop-astronaut']) count += (await db.design.updateMany({ where: { slug, imageUrl: `/art/${slug}.jpg` }, data: { moreImages: [2, 3].map((n) => `/art/${slug}-${n}.jpg`) } })).count;
  return count > 0;
}
/** ร้านของพรีเมียมตัวอย่าง ร้านสกรีนยังไม่มีโพสต์ของพรีเมียม */
async function seedPremium(db: PrismaClient) {
  if (await db.premiumTemplate.count() || await db.user.count({ where: { id: DEMO.inkgift } })) return false;
  const house = await db.shop.findUnique({ where: { ownerId: DEMO.printhouse } });
  if (!house) return false;
  const field = (id: string, label: string, type: FieldType, required = true, options: string[] = []): PremiumField => ({ id, label, type, required, options });
  await db.$transaction(async (tx) => {
    await tx.user.create({ data: { id: DEMO.inkgift, name: 'InkGift', role: 'SHOP' } });
    if (!house.types.includes(PREMIUM_SHOP)) await tx.shop.update({ where: { id: house.id }, data: { types: { push: PREMIUM_SHOP } } });
    const ink = await tx.shop.create({ data: { ownerId: DEMO.inkgift, name: 'InkGift', types: [PREMIUM_SHOP], material: 'เสื้อยืด / แก้ว / ถุงผ้า / ปากกา', leadDays: 14, description: 'รับสกรีนโลโก้ของแจกงานแต่งและงานอีเวนต์ (ข้อมูลตัวอย่าง)', website: 'https://example.com/', verified: true } });
    await tx.premiumTemplate.createMany({ data: [
      { shopId: ink.id, open: true, note: 'ส่งโลโก้เป็น PDF จะคมที่สุด (ข้อความตัวอย่าง)', minQuantity: 50, fields: [field('item', 'ของที่ต้องการ', 'CHOICE', true, ['เสื้อยืด', 'แก้วน้ำ', 'ถุงผ้า', 'ปากกา']), field('colors', 'จำนวนสีที่สกรีน', 'NUMBER'), field('date', 'วันที่ต้องใช้ของ', 'DATE'), field('logo', 'ไฟล์โลโก้', 'FILE', false), field('detail', 'รายละเอียดเพิ่มเติม', 'LONGTEXT', false)] },
      { shopId: house.id, open: true, note: '', minQuantity: 20, fields: [field('event', 'ชื่องาน', 'TEXT'), field('size', 'ขนาดชิ้นงาน', 'CHOICE', true, ['ไม่เกิน 5 ซม.', '6-10 ซม.', 'มากกว่า 10 ซม.']), field('date', 'วันที่ต้องใช้ของ', 'DATE'), field('logo', 'ไฟล์โลโก้', 'FILE', false)] },
    ] });
    await tx.premiumPost.createMany({ data: [
      { shopId: house.id, title: 'แจกันของชำร่วย', category: 'ของตั้งโต๊ะ', technique: 'พิมพ์ 3D', description: 'ของแจกพิมพ์ 3D เปลี่ยนสีและเพิ่มชื่องานได้ (ข้อมูลตัวอย่าง)', imageUrl: '/art/twist-vase.jpg', moderation: 'APPROVED' },
      { shopId: house.id, title: 'มาสคอตบริษัท', category: 'ของตั้งโต๊ะ', technique: 'พิมพ์ 3D', description: 'พิมพ์มาสคอตตั้งโต๊ะเป็นของขวัญลูกค้า (ข้อมูลตัวอย่าง)', imageUrl: '/art/drop-astronaut.jpg', moreImages: ['/art/drop-astronaut-2.jpg', '/art/drop-astronaut-3.jpg'], moderation: 'APPROVED' },
    ] });
  });
  return true;
}
/** ให้ InkGift รับผลิตหมวดเสื้อผ้า และเพิ่มโพสต์ตัวอย่าง ทั้งสองโพสต์ยังไม่เปิดจอง */
async function seedClothing(db: PrismaClient) {
  const { count } = await db.shop.updateMany({ where: { ownerId: DEMO.inkgift, name: 'InkGift', types: { equals: [PREMIUM_SHOP] } }, data: { types: [CLOTHING, PREMIUM_SHOP], description: 'รับสกรีนและปักเสื้อผ้า จำนวนน้อยก็ทำได้ (ข้อมูลตัวอย่าง)' } });
  const sizes = async (tx: Prisma.TransactionClient) => (await tx.design.updateMany({ where: { slug: 'drop-tee', category: CLOTHING, sizes: { isEmpty: true } }, data: { sizes: ['S', 'M', 'L', 'XL'] } })).count + (await tx.design.updateMany({ where: { slug: 'layer-tee', category: CLOTHING, sizes: { isEmpty: true } }, data: { sizes: ['M', 'L', 'XL'] } })).count;
  if (await db.design.count({ where: { slug: { in: ['drop-tee', 'layer-tee'] } } })) return (await sizes(db)) + count > 0;
  await db.$transaction(async (tx) => {
    await seedItem(tx, ['drop-tee', 'drop-tee', 'เสื้อยืดหยดยิ้มเก้าตัว', DEMO.mali, CLOTHING, 'PLANNING', 29, 16, 2], 'เสื้อยืดคอกลมสีขาว สกรีนลายหยดยิ้มเก้าตัวด้านหน้า มีหนึ่งตัวขยิบตา (ข้อมูลตัวอย่าง)');
    await tx.design.update({ where: { slug: 'drop-tee' }, data: { moreImages: ['/art/drop-tee-2.jpg'] } });
    await seedItem(tx, ['layer-tee', 'layer-tee', 'เสื้อยืด Layer by Layer', DEMO.fah, CLOTHING, 'VALIDATION', 22, 11, 1], 'เสื้อยืดสีดำ สกรีนลายหยดที่ก่อขึ้นทีละชั้นเหมือนงานพิมพ์ 3D (ข้อมูลตัวอย่าง)');
    await sizes(tx);
  }, { timeout: 30_000 });
  return true;
}
const BRAND_TEE = 'printdrop-tee';
/** เสื้อสกรีนของแบรนด์ เปิดจองอยู่ มีทั้งไซซ์และสี */
async function seedBrandTee(db: PrismaClient) {
  const ink = await db.shop.findUnique({ where: { ownerId: DEMO.inkgift } });
  if (!ink || await db.design.count({ where: { slug: BRAND_TEE } })) return false;
  const sizes = ['S', 'M', 'L', 'XL'], variants = [['สีขาว', BRAND_TEE], ['สีดำ', `${BRAND_TEE}-black`], ['สีน้ำเงิน', `${BRAND_TEE}-blue`]] as const;
  await db.$transaction(async (tx) => {
    await seedItem(tx, [BRAND_TEE, BRAND_TEE, 'เสื้อยืดสกรีน PrintDrop', DEMO.mali, CLOTHING, 'PREORDER', 47, 28, 4, [590, 50, 31, 14, ink]], 'เสื้อยืดคอกลม สกรีนโลโก้หยดยิ้ม PrintDrop ที่อก (ข้อมูลตัวอย่าง)');
    const d = await tx.design.update({ where: { slug: BRAND_TEE }, data: { sizes, moreImages: [`/art/${BRAND_TEE}-2.jpg`] }, include: { campaign: { include: { orders: { select: { id: true }, orderBy: { number: 'asc' } } } } } });
    await tx.designVariant.createMany({ data: variants.map(([name, art], position) => ({ designId: d.id, name, position, imageUrl: `/art/${art}.jpg` })) });
    for (const [i, o] of (d.campaign?.orders ?? []).entries()) await tx.order.update({ where: { id: o.id }, data: { size: sizes[i % sizes.length], variant: variants[i % variants.length]![0] } });
    // ฐานข้อมูลเดิมมีวิดีโอเสื้อจากภาพภายนอก ย้ายมาที่เสื้อตัวนี้
    await tx.clip.updateMany({ where: { videoUrl: '/art/clip-tee.mp4' }, data: { designId: d.id, designerId: d.designerId, videoUrl: `/art/clip-${BRAND_TEE}.mp4`, caption: 'เสื้อยืดสกรีน PrintDrop มีไซซ์ S ถึง XL (ข้อมูลตัวอย่าง)' } });
  }, { timeout: 30_000 });
  return true;
}
/** วิดีโอตัวอย่างที่ผูกกับผลงานตัวอย่าง */
async function seedClips(db: PrismaClient) {
  const items = [[1, 'rabbit-pilot', 'กระต่ายนักบินพร้อมออกบิน เปิดจองแล้ว', 9], [2, 'drop-knight', 'หยดอัศวิน ดูรายละเอียดรอบตัว', 6], [3, BRAND_TEE, 'เสื้อยืดสกรีน PrintDrop มีไซซ์ S ถึง XL', 4]] as const;
  const id = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, '0')}`;
  if (await db.clip.count({ where: { id: { in: items.map(([n]) => id(n)) } } })) return false;
  const designs = await db.design.findMany({ where: { slug: { in: items.map((x) => x[1]) } }, select: { id: true, slug: true, designerId: true } });
  await db.$transaction(async (tx) => { for (const [n, slug, caption, likes] of items) {
    const d = designs.find((x) => x.slug === slug); if (!d) continue;
    await tx.clip.create({ data: { id: id(n), designId: d.id, designerId: d.designerId, videoUrl: `/art/clip-${slug}.mp4`, caption: `${caption} (ข้อมูลตัวอย่าง)`, moderation: 'APPROVED' } });
    await tx.clipLike.createMany({ data: Array.from({ length: likes }, (_, i) => ({ clipId: id(n), userId: buyer(i) })) });
  } });
  return true;
}
/** รูปแบบสีตัวอย่าง และกระจายสีให้คำสั่งซื้อตัวอย่างเดิม ข้ามถ้ามีรูปแบบอยู่แล้ว */
async function seedVariants(db: PrismaClient) {
  const rabbit = await db.design.findFirst({ where: { slug: 'rabbit-pilot', designerId: DEMO.mali, variants: { none: {} } }, select: { id: true } });
  if (!rabbit) return false;
  const variants = [['สีน้ำเงิน', 'rabbit-pilot'], ['สีชมพู', 'rabbit-pilot-pink'], ['สีเขียว', 'rabbit-pilot-green']] as const;
  await db.$transaction(async (tx) => {
    await tx.designVariant.createMany({ data: variants.map(([name, art], position) => ({ designId: rabbit.id, name, position, imageUrl: `/art/${art}.jpg` })) });
    const orders = await tx.order.findMany({ where: { variant: null, campaign: { designId: rabbit.id } }, select: { id: true }, orderBy: { number: 'asc' } });
    for (const [i, [name]] of variants.entries()) await tx.order.updateMany({ where: { id: { in: orders.filter((_, n) => n % variants.length === i).map((o) => o.id) } }, data: { variant: name } });
  });
  return true;
}
const seedExtras = async (db: PrismaClient) => { const own = await useOwnProducts(db), orders = await seedOrderExamples(db), roles = await seedRoleOrders(db), dates = await seedOpenDates(db), images = await seedImages(db), premium = await seedPremium(db), clothing = await seedClothing(db), brand = await seedBrandTee(db), clips = await seedClips(db), variants = await seedVariants(db); return own || brand || orders || roles || dates || images || premium || clothing || clips || variants; };

export async function seed(databaseUrl: string) {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  try {
    if (await db.user.count()) return await seedExtras(db);
    const user = (id: string, name: string, role: Role, bio = '') => ({ id, name, role, bio });
    await db.user.createMany({ data: [
      user(DEMO.ploy, 'Ploy', 'BUYER'), user(DEMO.mali, 'Mali Studio', 'DESIGNER', 'ฟิกเกอร์ออริจินัล'), user(DEMO.ton, 'Ton Forge', 'DESIGNER', 'หุ่นและผู้พิทักษ์สายคลาสสิก'),
      user(DEMO.nim, 'Nim.3D', 'DESIGNER', 'ของตั้งโต๊ะรูปสัตว์'), user(DEMO.fah, 'Fah Craft', 'DESIGNER', 'ตัวละครจากป่าและสวน'),
      user(DEMO.layerlab, 'LayerLab', 'SHOP'), user(DEMO.printhouse, 'PrintHouse', 'SHOP'), user(DEMO.admin, 'ทีมงาน PrintDrop', 'ADMIN'),
      ...Array.from({ length: 60 }, (_, i) => user(buyer(i), `ผู้ซื้อตัวอย่าง ${i + 1}`, 'BUYER')),
    ] });
    const lab = await db.shop.create({ data: { ownerId: DEMO.layerlab, name: 'LayerLab', types: ['Resin'], material: 'เรซิน', leadDays: 30, description: 'รับพิมพ์ฟิกเกอร์เรซินรายละเอียดสูง ขัดและลงสีรองพื้นให้ (ข้อมูลตัวอย่าง)', verified: true } });
    const house = await db.shop.create({ data: { ownerId: DEMO.printhouse, name: 'PrintHouse', types: ['FDM', PREMIUM_SHOP], material: 'PLA / PETG', leadDays: 21, description: 'พิมพ์ FDM งานชิ้นใหญ่และของตั้งโต๊ะ (ข้อมูลตัวอย่าง)', verified: true } });
    const items: Item[] = [
      ['rabbit-pilot', 'rabbit-pilot', 'กระต่ายนักบิน', DEMO.mali, 'ฟิกเกอร์', 'PREORDER', 58, 30, 3, [890, 50, 41, 12, lab]],
      ['drop-pot', 'drop-pot', 'กระถางหยดยิ้ม', DEMO.nim, 'ของตั้งโต๊ะ', 'VALIDATION', 44, 21, 2],
      ['drop-robot', 'drop-robot', 'หุ่นยนต์หยด', DEMO.ton, 'ของสะสม', 'PLANNING', 36, 17, 5],
      ['twist-vase', 'twist-vase', 'แจกันบิดเกลียว', DEMO.fah, 'ของตั้งโต๊ะ', 'VALIDATION', 27, 9, 1],
      ['drop-knight', 'drop-knight', 'หยดอัศวิน', DEMO.ton, 'ของสะสม', 'PREORDER', 31, 14, 9, [1290, 40, 28, 18, house]],
      ['phone-stand', 'phone-stand', 'ที่วางมือถือหยดยิ้ม', DEMO.nim, 'ของตั้งโต๊ะ', 'PRODUCTION', 33, 15, 40, [590, 40, 44, -10, lab]],
      ['drop-astronaut', 'drop-astronaut', 'หยดนักบินอวกาศ', DEMO.ton, 'ของสะสม', 'COMPLETED', 52, 25, 90, [990, 30, 36, -50, house]],
    ];
    for (const item of items) await seedItem(db, item);
    const rabbit = await db.design.findUniqueOrThrow({ where: { slug: 'rabbit-pilot' } });
    await db.comment.create({ data: { designId: rabbit.id, authorId: buyer(1), text: 'ปรับเป็นสีอื่นได้ไหม' } });
    await seedExtras(db);
    return true;
  } finally { await db.$disconnect(); }
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/seed.js')) {
  if (process.env.NODE_ENV === 'production') throw new Error('ห้ามใส่ข้อมูลตัวอย่างใน production');
  console.log((await seed(process.env.DATABASE_URL!)) ? 'ใส่ข้อมูลตัวอย่างแล้ว' : 'มีข้อมูลอยู่แล้ว ไม่ได้เปลี่ยนอะไร');
}
