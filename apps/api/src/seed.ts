// ข้อมูลตัวอย่างสำหรับเครื่องนักพัฒนา ตัวเลขทั้งหมดเป็นค่าสมมติ
import { PrismaPg } from '@prisma/adapter-pg';
import type { DesignStatus, Role } from '@printdrop/shared';
import { PrismaClient } from './generated/prisma/client.js';

export const demoId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const DEMO = { ploy: demoId(1), mali: demoId(2), ton: demoId(3), nim: demoId(4), fah: demoId(5), layerlab: demoId(6), printhouse: demoId(7), admin: demoId(8) };
const buyer = (i: number) => demoId(100 + i), DAY = 86_400_000;

export async function seed(databaseUrl: string) {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  try {
    if (await db.user.count()) return false;
    const user = (id: string, name: string, role: Role, bio = '') => ({ id, name, role, bio });
    await db.user.createMany({ data: [
      user(DEMO.ploy, 'Ploy', 'BUYER'), user(DEMO.mali, 'Mali Studio', 'DESIGNER', 'ฟิกเกอร์ออริจินัล'), user(DEMO.ton, 'Ton Forge', 'DESIGNER', 'หุ่นและผู้พิทักษ์สายคลาสสิก'),
      user(DEMO.nim, 'Nim.3D', 'DESIGNER', 'ของตั้งโต๊ะรูปสัตว์'), user(DEMO.fah, 'Fah Craft', 'DESIGNER', 'ตัวละครจากป่าและสวน'),
      user(DEMO.layerlab, 'LayerLab', 'SHOP'), user(DEMO.printhouse, 'PrintHouse', 'SHOP'), user(DEMO.admin, 'ทีมงาน PrintDrop', 'ADMIN'),
      ...Array.from({ length: 60 }, (_, i) => user(buyer(i), `ผู้ซื้อตัวอย่าง ${i + 1}`, 'BUYER')),
    ] });
    const lab = await db.shop.create({ data: { ownerId: DEMO.layerlab, name: 'LayerLab', type: 'Resin', material: 'เรซิน', leadDays: 30, description: 'รับพิมพ์ฟิกเกอร์เรซินรายละเอียดสูง ขัดและลงสีรองพื้นให้ (ข้อมูลตัวอย่าง)', verified: true } });
    const house = await db.shop.create({ data: { ownerId: DEMO.printhouse, name: 'PrintHouse', type: 'FDM', material: 'PLA / PETG', leadDays: 21, description: 'พิมพ์ FDM งานชิ้นใหญ่และของตั้งโต๊ะ (ข้อมูลตัวอย่าง)', verified: true } });
    type Item = [slug: string, art: string, name: string, designerId: string, category: string, status: DesignStatus, likes: number, interests: number, age: number, campaign?: [price: number, goal: number, paid: number, closesInDays: number, shop: typeof lab]];
    const items: Item[] = [
      ['cat-pilot', 'cat', 'นักบินแมวฟ้า', DEMO.mali, 'ฟิกเกอร์', 'PREORDER', 58, 30, 3, [890, 50, 41, 12, lab]],
      ['frog-desk', 'frog', 'กบฟ้าบนโต๊ะ', DEMO.nim, 'ของตั้งโต๊ะ', 'VALIDATION', 44, 21, 2],
      ['monster-home', 'monster', 'มอนสเตอร์เฝ้าบ้าน', DEMO.ton, 'ของสะสม', 'PLANNING', 36, 17, 5],
      ['pumpkin-jar', 'pumpkin', 'โถฟักทองยิ้มร้าย', DEMO.fah, 'ของตั้งโต๊ะ', 'CONCEPT', 27, 9, 1],
      ['old-guard', 'monster', 'มอนสเตอร์เมืองเก่า', DEMO.ton, 'ของสะสม', 'PREORDER', 31, 14, 9, [1290, 40, 28, 18, house]],
      ['frog-monitor', 'frog', 'กบฟ้าเฝ้าจอ', DEMO.nim, 'ของตั้งโต๊ะ', 'PRODUCTION', 33, 15, 40, [590, 40, 44, -10, lab]],
      ['shelf-guard', 'monster', 'มอนสเตอร์เฝ้าชั้นหนังสือ', DEMO.ton, 'ของสะสม', 'COMPLETED', 52, 25, 90, [990, 30, 36, -50, house]],
    ];
    for (const [slug, art, name, designerId, category, status, likes, interests, age, c] of items) {
      const createdAt = new Date(Date.now() - age * DAY);
      const d = await db.design.create({ data: { slug, name, designerId, category, status, createdAt, moderation: 'APPROVED', imageUrl: `/art/${art}.jpg`, description: 'งานพิมพ์ 3D สูงประมาณ 12 ซม. (ข้อมูลตัวอย่าง)' } });
      const people = (n: number) => Array.from({ length: n }, (_, i) => ({ userId: buyer(i), designId: d.id, createdAt }));
      await db.like.createMany({ data: people(likes) });
      await db.interest.createMany({ data: people(interests) });
      if (!c) continue;
      const [price, goal, paid, closesInDays, shop] = c, closesAt = new Date(Date.now() + closesInDays * DAY), done = closesInDays < 0;
      const q = await db.quote.create({ data: { designId: d.id, shopId: shop.id, unitCostSatang: Math.round(price * 47), moq: goal, leadDays: shop.leadDays, terms: 'ข้อเสนอตัวอย่าง' } });
      const campaign = await db.campaign.create({ data: { designId: d.id, quoteId: q.id, shopId: shop.id, priceSatang: price * 100, goal, closesAt, closedAt: done ? closesAt : null } });
      for (let i = 0; i < paid; i++)
        await db.order.create({ data: { campaignId: campaign.id, buyerId: i === 0 ? DEMO.ploy : buyer(i), quantity: 1, payMode: 'FULL', amountSatang: price * 100, address: 'ที่อยู่ตัวอย่าง', status: 'PAID', createdAt,
          payment: { create: { provider: 'mock', providerRef: `mock_seed_${slug}_${i}`, method: 'PROMPTPAY', amountSatang: price * 100, status: 'SUCCEEDED' } },
          ...(status === 'COMPLETED' && i > 0 && i < 4 ? { review: { create: { designScore: 5, shopScore: i === 1 ? 4 : 5, text: 'งานละเอียด แพ็กมาแน่นหนา (รีวิวตัวอย่าง)' } } } : {}) } });
    }
    const cat = await db.design.findUniqueOrThrow({ where: { slug: 'cat-pilot' } });
    await db.comment.create({ data: { designId: cat.id, authorId: buyer(1), text: 'ปรับเป็นสีอื่นได้ไหม' } });
    return true;
  } finally { await db.$disconnect(); }
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/seed.js')) {
  if (process.env.NODE_ENV === 'production') throw new Error('ห้ามใส่ข้อมูลตัวอย่างใน production');
  console.log((await seed(process.env.DATABASE_URL!)) ? 'ใส่ข้อมูลตัวอย่างแล้ว' : 'มีข้อมูลอยู่แล้ว ไม่ได้เปลี่ยนอะไร');
}
