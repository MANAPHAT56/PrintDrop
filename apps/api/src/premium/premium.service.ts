import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { answerProblem, type ContactChannel, type declineInput, DEFAULT_TEMPLATE, doesPremium, type listPremiumQuery, type Me, type moderateShopInput, PREMIUM_SHOP, type PremiumAnswer, type PremiumField, type premiumPostInput, type PremiumPostView, type premiumQuoteInput, type premiumRequestInput, type PremiumRequestSummary, type PremiumRequestView, type PremiumShop, type PremiumStats, type PremiumTemplateInput } from '@printdrop/shared';
import type { z } from 'zod';
import { PrismaService } from '../common/prisma.service.js';
import { Attachments, fileList, LOOSE } from '../files/attachments.js';
import { imagesOf, ImageStorage } from '../files/files.js';
import type { Prisma } from '../generated/prisma/client.js';

const PAGE_SIZE = 12, LIST_SIZE = 20;
/** คำขอที่ร้านยังไม่ตอบต่อลูกค้าหนึ่งคนต่อหนึ่งร้าน กันสแปม */
const MAX_WAITING = 3;
const PREMIUM = { verified: true, types: { has: PREMIUM_SHOP } } as const;
const shopSelect = { id: true, name: true, types: true, ownerId: true, facebook: true, instagram: true, line: true, website: true, phone: true, premiumTemplate: { select: { open: true } } } as const;
const include = { shop: { select: shopSelect }, files: fileList } satisfies Prisma.PremiumPostInclude;
type ShopRow = Prisma.ShopGetPayload<{ select: typeof shopSelect }>;
type PostRow = Prisma.PremiumPostGetPayload<{ include: typeof include }>;

const shopView = ({ id, name, types, ownerId: _, premiumTemplate, ...contacts }: ShopRow): PremiumPostView['shop'] => ({ id, name, accepting: doesPremium(types) && !!premiumTemplate?.open, contacts });
const postView = (p: PostRow, user?: Me): PremiumPostView => {
  const mine = p.shop.ownerId === user?.id;
  return { id: p.id, title: p.title, description: p.description, links: p.links, files: p.files, category: p.category, technique: p.technique, images: imagesOf(p), mine, shop: shopView(p.shop), moderation: p.moderation, revision: p.revision, rejection: mine || user?.role === 'ADMIN' ? p.rejection : null };
};

@Injectable()
export class PremiumService {
  constructor(private readonly db: PrismaService, private readonly images: ImageStorage, private readonly files: Attachments) {}

  private async myShop(user: Me) {
    const shop = await this.db.shop.findUnique({ where: { ownerId: user.id }, select: { id: true, verified: true, types: true } });
    if (!shop?.verified) throw new ForbiddenException('ร้านต้องผ่านการยืนยันก่อน');
    if (!doesPremium(shop.types)) throw new ForbiddenException('ร้านนี้ไม่ได้ลงประเภทของพรีเมียม ให้ทีมงานเพิ่มประเภทให้ก่อน');
    return shop.id;
  }

  async list(q: z.infer<typeof listPremiumQuery>, user?: Me) {
    const rows = await this.db.premiumPost.findMany({ where: { moderation: 'APPROVED', shop: PREMIUM, category: q.category, technique: q.technique }, include, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (q.page - 1) * PAGE_SIZE, take: PAGE_SIZE + 1 });
    return { items: rows.slice(0, PAGE_SIZE).map((p) => postView(p, user)), hasMore: rows.length > PAGE_SIZE };
  }
  /** ร้านที่เปิดรับคำขอ รวมร้านที่ยังไม่มีโพสต์ */
  async openShops() { return (await this.db.shop.findMany({ where: { ...PREMIUM, premiumTemplate: { open: true } }, select: { id: true, name: true, material: true, leadDays: true, premiumTemplate: { select: { minQuantity: true } } }, orderBy: { name: 'asc' }, take: 50 })).map(({ premiumTemplate, ...s }) => ({ ...s, minQuantity: premiumTemplate!.minQuantity })); }
  async post(id: string, user?: Me) {
    const p = await this.db.premiumPost.findUnique({ where: { id }, include });
    if (!p || p.moderation === 'REMOVED' || ((p.moderation !== 'APPROVED' || !doesPremium(p.shop.types)) && p.shop.ownerId !== user?.id && user?.role !== 'ADMIN')) throw new NotFoundException('ไม่พบผลงานนี้');
    return postView(p, user);
  }
  async mine(user: Me) { return (await this.db.premiumPost.findMany({ where: { shopId: await this.myShop(user), moderation: { not: 'REMOVED' } }, include, orderBy: { createdAt: 'desc' }, take: 100 })).map((p) => postView(p, user)); }
  async pending(user: Me) { return (await this.db.premiumPost.findMany({ where: { moderation: 'PENDING' }, include, orderBy: { createdAt: 'asc' }, take: 100 })).map((p) => postView(p, user)); }

  async create({ images, files, ownsRights: _, ...input }: z.infer<typeof premiumPostInput>, user: Me) {
    const shopId = await this.myShop(user);
    const pictures = await this.images.resolve(images);
    return this.db.$transaction(async (tx) => {
      const p = await tx.premiumPost.create({ data: { ...input, shopId, ...pictures }, select: { id: true } });
      await this.files.attach(tx, files ?? [], { premiumPostId: p.id }, user);
      return p;
    });
  }
  /** แก้แล้วต้องตรวจใหม่ เหมือนโพสต์ของดีไซเนอร์ */
  async update(id: string, { images, files, ownsRights: _, ...input }: z.infer<typeof premiumPostInput>, user: Me) {
    const where = { id, shopId: await this.myShop(user), moderation: { not: 'REMOVED' as const } }, p = await this.db.premiumPost.findFirst({ where });
    if (!p) throw new NotFoundException('ไม่พบผลงานของร้าน');
    const pictures = await this.images.resolve(images, imagesOf(p));
    await this.files.discard(await this.db.$transaction(async (tx) => {
      const { count } = await tx.premiumPost.updateMany({ where, data: { ...input, ...pictures, moderation: 'PENDING', rejection: null, revision: { increment: 1 } } });
      if (!count) throw new NotFoundException('ไม่พบผลงานของร้าน');
      return files ? this.files.attach(tx, files, { premiumPostId: id }, user) : [];
    }));
  }
  async remove(id: string, user: Me) {
    const { count } = await this.db.premiumPost.updateMany({ where: { id, shopId: await this.myShop(user), moderation: { not: 'REMOVED' } }, data: { moderation: 'REMOVED' } });
    if (!count) throw new NotFoundException('ไม่พบผลงานของร้าน');
  }
  /** อนุมัติได้เฉพาะที่รอตรวจ ส่วนไม่อนุมัติใช้ซ่อนโพสต์ที่ขึ้นแล้วได้ด้วย */
  async moderate(id: string, input: z.infer<typeof moderateShopInput>) {
    const { count } = await this.db.premiumPost.updateMany({ where: { id, revision: input.revision, moderation: input.approve ? 'PENDING' : { in: ['PENDING', 'APPROVED'] } }, data: input.approve ? { moderation: 'APPROVED' } : { moderation: 'REJECTED', rejection: input.reason } });
    if (!count) throw new ConflictException('โพสต์นี้ตรวจไปแล้วหรือเพิ่งถูกแก้ไข โหลดหน้าใหม่แล้วตรวจอีกครั้ง');
  }

  async template(user: Me) {
    const t = await this.db.premiumTemplate.findUnique({ where: { shopId: await this.myShop(user) } });
    return t ? { open: t.open, note: t.note, minQuantity: t.minQuantity, fields: t.fields as unknown as PremiumField[] } : DEFAULT_TEMPLATE;
  }
  async saveTemplate(input: PremiumTemplateInput, user: Me) {
    const shopId = await this.myShop(user), data = { ...input, fields: input.fields as unknown as Prisma.InputJsonValue };
    await this.db.premiumTemplate.upsert({ where: { shopId }, create: { shopId, ...data }, update: { ...data, revision: { increment: 1 } } });
  }
  async shop(id: string, user?: Me): Promise<PremiumShop> {
    const s = await this.db.shop.findFirst({ where: { id, ...PREMIUM }, select: { ...shopSelect, premiumTemplate: true } });
    if (!s) throw new NotFoundException('ไม่พบร้านนี้');
    const t = s.premiumTemplate, mine = s.ownerId === user?.id, posts = await this.db.premiumPost.findMany({ where: { shopId: id, moderation: 'APPROVED' }, include, orderBy: { createdAt: 'desc' }, take: 50 });
    return { shop: shopView(s), mine, posts: posts.map((p) => postView(p, user)), template: t && (t.open || mine) ? { open: t.open, note: t.note, minQuantity: t.minQuantity, revision: t.revision, fields: t.fields as unknown as PremiumField[] } : null };
  }
  async contacted(shopId: string, channel: ContactChannel) {
    if (!(await this.db.shop.count({ where: { id: shopId, verified: true } }))) throw new NotFoundException('ไม่พบร้านนี้');
    await this.db.shopContactClick.create({ data: { shopId, channel } });
  }

  async request({ answers, templateRevision, ...input }: z.infer<typeof premiumRequestInput>, user: Me) {
    const { shop, template, mine, posts } = await this.shop(input.shopId, user);
    if (mine) throw new ForbiddenException('ขอใบเสนอราคาจากร้านตัวเองไม่ได้');
    if (!template) throw new ConflictException('ร้านนี้ปิดรับคำขออยู่');
    if (template.revision !== templateRevision) throw new ConflictException('ร้านเพิ่งแก้แบบฟอร์ม โหลดหน้าใหม่แล้วกรอกอีกครั้ง');
    if (input.quantity < template.minQuantity) throw new BadRequestException(`ร้านนี้รับขั้นต่ำ ${template.minQuantity.toLocaleString('en-US')} ชิ้น`);
    if (input.postId && !posts.some((p) => p.id === input.postId)) throw new NotFoundException('ไม่พบผลงานนี้');
    for (const f of template.fields) { const problem = answerProblem(f, answers[f.id] ?? ''); if (problem) throw new BadRequestException(problem); }
    const filled = template.fields.filter((f) => answers[f.id]), fileIds = filled.filter((f) => f.type === 'FILE').map((f) => answers[f.id]!);
    if (new Set(fileIds).size !== fileIds.length) throw new BadRequestException('แนบไฟล์เดียวกันซ้ำหลายช่อง');
    return this.db.$transaction(async (tx) => {
      // ล็อกบัญชีลูกค้า กันกดส่งพร้อมกันหลายครั้งแล้วเกินจำนวน
      await tx.$queryRaw`SELECT 1 FROM "User" WHERE id = ${user.id}::uuid FOR UPDATE`;
      if (await tx.premiumRequest.count({ where: { shopId: shop.id, buyerId: user.id, status: 'SENT' } }) >= MAX_WAITING) throw new ConflictException(`คุณมีคำขอที่ร้านนี้ยังไม่ตอบ ${MAX_WAITING} รายการ รอร้านตอบหรือยกเลิกก่อน`);
      const files = new Map((await tx.privateFile.findMany({ where: { id: { in: fileIds }, ownerId: user.id, ...LOOSE } })).map((f) => [f.id, f.name]));
      if (files.size !== fileIds.length) throw new BadRequestException('ไม่พบไฟล์ที่แนบ อัปโหลดใหม่อีกครั้ง');
      const saved = filled.map((f): PremiumAnswer => { const value = answers[f.id]!; return f.type === 'FILE' ? { label: f.label, type: f.type, value: files.get(value)!, fileId: value } : { label: f.label, type: f.type, value }; });
      const r = await tx.premiumRequest.create({ data: { ...input, buyerId: user.id, answers: saved as unknown as Prisma.InputJsonValue }, select: { id: true } });
      if ((await tx.privateFile.updateMany({ where: { id: { in: fileIds }, ...LOOSE }, data: { requestId: r.id } })).count !== fileIds.length) throw new ConflictException('ไฟล์ที่แนบถูกใช้ไปแล้ว อัปโหลดใหม่อีกครั้ง');
      return r;
    });
  }
  private async requests(where: Prisma.PremiumRequestWhereInput, requested: number) {
    const total = await this.db.premiumRequest.count({ where }), pages = Math.max(1, Math.ceil(total / LIST_SIZE)), page = Math.min(requested, pages);
    const rows = await this.db.premiumRequest.findMany({ where, include: { shop: { select: { name: true } }, buyer: { select: { name: true } }, post: { select: { title: true } } }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (page - 1) * LIST_SIZE, take: LIST_SIZE });
    return { page, pages, total, waiting: await this.db.premiumRequest.count({ where: { ...where, status: 'SENT' } }), items: rows.map((r): PremiumRequestSummary => ({ id: r.id, number: r.number, status: r.status, createdAt: r.createdAt.toISOString(), quantity: r.quantity, shop: r.shop.name, buyer: r.buyer.name, post: r.post?.title ?? null, totalSatang: r.totalSatang })) };
  }
  sent(page: number, user: Me) { return this.requests({ buyerId: user.id }, page); }
  async received(page: number, user: Me) { return this.requests({ shopId: await this.myShop(user) }, page); }
  async view(id: string, user: Me): Promise<PremiumRequestView> {
    const r = await this.db.premiumRequest.findFirst({ where: { id, OR: [{ buyerId: user.id }, { shop: { ownerId: user.id } }] }, include: { shop: { select: shopSelect }, buyer: { select: { name: true } }, post: { select: { id: true, title: true } } } });
    if (!r) throw new NotFoundException('ไม่พบคำขอนี้');
    return { id: r.id, number: r.number, status: r.status, createdAt: r.createdAt.toISOString(), quantity: r.quantity, contact: r.contact, answers: r.answers as unknown as PremiumAnswer[], buyer: r.buyer.name, shop: shopView(r.shop), post: r.post,
      asShop: r.shop.ownerId === user.id, totalSatang: r.totalSatang, leadDays: r.leadDays, reply: r.reply, repliedAt: r.repliedAt?.toISOString() ?? null };
  }
  private async change(where: Prisma.PremiumRequestWhereInput & { id: string }, from: Prisma.EnumPremiumStatusFilter['in'], data: Prisma.PremiumRequestUpdateManyMutationInput) {
    if ((await this.db.premiumRequest.updateMany({ where: { ...where, status: { in: from } }, data })).count) return;
    if (await this.db.premiumRequest.count({ where })) throw new ConflictException('คำขอนี้ปิดไปแล้ว โหลดหน้าใหม่');
    throw new NotFoundException('ไม่พบคำขอนี้');
  }
  /** แก้ราคาได้จนกว่าลูกค้าจะยกเลิก */
  async quote(id: string, { message, ...price }: z.infer<typeof premiumQuoteInput>, user: Me) { await this.change({ id, shopId: await this.myShop(user) }, ['SENT', 'QUOTED'], { ...price, reply: message || null, repliedAt: new Date(), status: 'QUOTED' }); }
  async decline(id: string, { reason }: z.infer<typeof declineInput>, user: Me) { await this.change({ id, shopId: await this.myShop(user) }, ['SENT', 'QUOTED'], { totalSatang: null, leadDays: null, reply: reason, repliedAt: new Date(), status: 'DECLINED' }); }
  cancel(id: string, user: Me) { return this.change({ id, buyerId: user.id }, ['SENT', 'QUOTED'], { status: 'CANCELLED' }); }

  /** ใช้ตัดสินใจว่าควรทำรอบถัดไปไหม ไม่มีชื่อลูกค้าหรือเนื้อหาคำขอ */
  stats(shopId: string | null = null) {
    return this.db.$queryRaw<PremiumStats[]>`
      SELECT s.id, s.name, (SELECT count(*)::int FROM "PremiumRequest" r WHERE r."shopId" = s.id) AS requests,
        (SELECT count(*)::int FROM "PremiumRequest" r WHERE r."shopId" = s.id AND r."totalSatang" IS NOT NULL) AS quoted, (SELECT count(*)::int FROM "ShopContactClick" c WHERE c."shopId" = s.id) AS contacts
      FROM "Shop" s WHERE s.verified AND ${PREMIUM_SHOP} = ANY(s.types) AND (${shopId}::uuid IS NULL OR s.id = ${shopId}::uuid) ORDER BY requests DESC, contacts DESC, s.name LIMIT 100`;
  }
  async myStats(user: Me) { return (await this.stats(await this.myShop(user)))[0]; }
}
