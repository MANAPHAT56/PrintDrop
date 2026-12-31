import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { canMake, type chooseOfferInput, HIRE_CATEGORIES, HIRE_OPEN_DAYS, type hireJobInput, type HireJobSummary, type HireJobView, type hireOfferInput, type HireOutcome, type HireState, MAX_OPEN_HIRE_JOBS, MAX_PRODUCTION_FILES, type Me, type moderateShopInput, type MyHireOffer } from '@printdrop/shared';
import type { z } from 'zod';
import { PrismaService } from '../common/prisma.service.js';
import { Attachments } from '../files/attachments.js';
import { imageType, PrivateStorage } from '../files/files.js';
import type { Prisma } from '../generated/prisma/client.js';
import { cleanName, ProductionStorage } from '../production/storage.js';

const PAGE_SIZE = 12, DAY = 86_400_000;
type JobInput = z.infer<typeof hireJobInput>;
type Shop = { id: string; makes: string[] };
const order = [{ createdAt: 'asc' as const }, { id: 'asc' as const }];
const summary = { images: { select: { id: true }, orderBy: order }, _count: { select: { offers: true } } } satisfies Prisma.HireJobInclude;
const contacts = { facebook: true, instagram: true, line: true, website: true, phone: true } as const;
type Row = Prisma.HireJobGetPayload<{ include: typeof summary }>;
const missing = () => new NotFoundException('ไม่พบงานนี้');

const accepting = () => ({ status: 'OPEN', moderation: 'APPROVED', closesAt: { gt: new Date() } }) satisfies Prisma.HireJobWhereInput;
const chosenBy = (user: Me) => ({ status: 'CHOSEN', moderation: 'APPROVED', chosenOffer: { shop: { ownerId: user.id, verified: true } } }) satisfies Prisma.HireJobWhereInput;
/** ร้านเห็นงานที่เปิดรับราคาในหมวดที่ผลิตได้ งานที่เสนอไว้จนกว่าลูกค้าจะเลือก และงานที่ถูกเลือก */
const seenBy = (shop: Shop, user: Me): Prisma.HireJobWhereInput => ({ OR: [
  { ...accepting(), category: { in: shop.makes } }, { status: 'OPEN', moderation: 'APPROVED', offers: { some: { shopId: shop.id } } }, chosenBy(user),
] });
const stateOf = (j: Pick<Row, 'status' | 'moderation' | 'closesAt'>): HireState =>
  j.status === 'CLOSED' ? 'CLOSED' : j.moderation === 'PENDING' ? 'PENDING' : j.moderation !== 'APPROVED' ? 'REJECTED' : j.status === 'CHOSEN' ? 'CHOSEN' : j.closesAt && j.closesAt > new Date() ? 'OPEN' : 'EXPIRED';
const summaryOf = (j: Row, counted: boolean, offered = false): HireJobSummary => ({
  id: j.id, number: j.number, title: j.title, category: j.category, quantity: j.quantity, neededBy: j.neededBy.toISOString().slice(0, 10), budgetSatang: j.budgetSatang, state: stateOf(j),
  createdAt: j.createdAt.toISOString(), closesAt: j.closesAt?.toISOString() ?? null, cover: j.images[0]?.id ?? null, offers: counted ? j._count.offers : null, offered,
});

@Injectable()
export class HireService {
  constructor(private readonly db: PrismaService, private readonly attachments: Attachments, private readonly images: PrivateStorage, private readonly storage: ProductionStorage) {}

  private async myShop(user: Me): Promise<Shop> {
    const shop = await this.db.shop.findUnique({ where: { ownerId: user.id }, select: { id: true, verified: true, types: true } });
    if (!shop?.verified) throw new ForbiddenException('ร้านต้องผ่านการยืนยันก่อน');
    return { id: shop.id, makes: HIRE_CATEGORIES.filter((c) => canMake(shop.types, c)) };
  }
  private async page(where: Prisma.HireJobWhereInput, requested: number, orderBy: Prisma.HireJobOrderByWithRelationInput[]) {
    const total = await this.db.hireJob.count({ where }), pages = Math.max(1, Math.ceil(total / PAGE_SIZE)), page = Math.min(requested, pages);
    return { page, pages, total, rows: await this.db.hireJob.findMany({ where, include: summary, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }) };
  }

  async open(requested: number, user: Me) {
    const staff = user.role === 'ADMIN', shop = staff ? null : await this.myShop(user);
    const { rows, ...rest } = await this.page({ ...accepting(), ...(shop ? { category: { in: shop.makes }, ownerId: { not: user.id } } : {}) }, requested, [{ closesAt: 'asc' }, { id: 'asc' }]);
    const offered = new Set(shop ? (await this.db.hireOffer.findMany({ where: { shopId: shop.id, jobId: { in: rows.map((j) => j.id) } }, select: { jobId: true } })).map((o) => o.jobId) : []);
    return { ...rest, items: rows.map((j) => summaryOf(j, staff, offered.has(j.id))) };
  }
  async mine(requested: number, user: Me) {
    const { rows, ...rest } = await this.page({ ownerId: user.id }, requested, [{ createdAt: 'desc' }, { id: 'asc' }]);
    return { ...rest, items: rows.map((j) => summaryOf(j, true)) };
  }
  async pending() { return (await this.db.hireJob.findMany({ where: { moderation: 'PENDING', status: 'OPEN' }, include: summary, orderBy: order, take: 100 })).map((j) => summaryOf(j, true)); }
  /** ราคาที่ร้านเคยเสนอ รวมงานที่ไม่ได้ ร้านเปิดดูรายละเอียดได้เฉพาะงานที่ยังเกี่ยวข้อง */
  async offers(requested: number, user: Me) {
    const { id: shopId } = await this.myShop(user), total = await this.db.hireOffer.count({ where: { shopId } }), pages = Math.max(1, Math.ceil(total / PAGE_SIZE)), page = Math.min(requested, pages);
    const rows = await this.db.hireOffer.findMany({ where: { shopId }, include: { job: true }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE });
    const outcome = (o: (typeof rows)[number]): HireOutcome => o.job.status === 'CHOSEN' && o.job.chosenOfferId !== o.id ? 'LOST' : o.job.status === 'CLOSED' || o.job.moderation !== 'APPROVED' ? 'CLOSED' : o.job.status === 'CHOSEN' ? 'CHOSEN' : 'WAITING';
    return { page, pages, total, items: rows.map((o): MyHireOffer => { const result = outcome(o); return { id: o.id, totalSatang: o.totalSatang, leadDays: o.leadDays, outcome: result, open: result === 'WAITING' || result === 'CHOSEN', job: { id: o.job.id, number: o.job.number, title: o.job.title } }; }) };
  }

  /** เงื่อนไขของงานที่ผู้ใช้คนนี้เปิดดูได้ */
  private async visible(user: Me): Promise<Prisma.HireJobWhereInput> {
    if (user.role === 'ADMIN') return {};
    return { OR: [{ ownerId: user.id }, ...(user.role === 'SHOP' ? [seenBy(await this.myShop(user), user)] : [])] };
  }
  async view(id: string, user: Me): Promise<HireJobView> {
    const j = await this.db.hireJob.findFirst({ where: { id, AND: await this.visible(user) }, include: {
      ...summary, owner: { select: { name: true } }, files: { orderBy: order }, offers: { include: { shop: { select: { id: true, name: true, ownerId: true, ...contacts } } }, orderBy: [{ totalSatang: 'asc' }, { createdAt: 'asc' }] },
    } });
    if (!j) throw missing();
    const as = j.ownerId === user.id ? 'OWNER' : user.role === 'ADMIN' ? 'ADMIN' : 'SHOP', own = j.offers.find((o) => o.shop.ownerId === user.id);
    const chosen = as === 'SHOP' && !!own && own.id === j.chosenOfferId, files = as === 'OWNER' || (chosen && !!j.termsAcceptedAt);
    const list = as === 'OWNER' ? j.offers : as === 'SHOP' && own ? [own] : [];
    return {
      ...summaryOf(j, as !== 'SHOP', !!own), as, description: j.description, images: j.images.map((x) => x.id), revision: j.revision, rejection: as === 'SHOP' ? null : j.rejection,
      editable: as === 'OWNER' && j.status === 'OPEN' && !j.offers.length, owner: as !== 'SHOP' || chosen ? j.owner.name : null, contact: as === 'OWNER' || chosen ? j.contact : null,
      offerList: list.map(({ shop: { id: shopId, name, ownerId: _, ...links }, ...o }) => ({ id: o.id, revision: o.revision, totalSatang: o.totalSatang, leadDays: o.leadDays, message: o.message, updatedAt: o.updatedAt.toISOString(), chosen: o.id === j.chosenOfferId, shop: { id: shopId, name, contacts: o.id === j.chosenOfferId ? links : null } })),
      fileCount: j.files.length, files: files ? j.files.map((f) => ({ id: f.id, name: f.name, size: f.size, createdAt: f.createdAt.toISOString(), downloadedAt: f.downloadedAt?.toISOString() ?? null })) : [],
      termsAcceptedAt: as === 'OWNER' || chosen ? (j.termsAcceptedAt?.toISOString() ?? null) : null,
    };
  }

  /** ล็อกบัญชีผู้โพสต์ กันกดส่งพร้อมกันหลายครั้งแล้วเกินจำนวน */
  private async room(tx: Prisma.TransactionClient, user: Me, except?: string) {
    await tx.$queryRaw`SELECT 1 FROM "User" WHERE id = ${user.id}::uuid FOR UPDATE`;
    if (await tx.hireJob.count({ where: { ownerId: user.id, status: 'OPEN', id: { not: except }, OR: [{ moderation: 'PENDING' }, accepting()] } }) >= MAX_OPEN_HIRE_JOBS) throw new ConflictException(`เปิดงานพร้อมกันได้ไม่เกิน ${MAX_OPEN_HIRE_JOBS} งาน ปิดงานเก่าก่อน`);
  }
  private async setImages(tx: Prisma.TransactionClient, jobId: string, ids: string[], user: Me) {
    const gone = await this.attachments.attach(tx, ids, { hireJobId: jobId }, user);
    if ((await tx.privateFile.findMany({ where: { hireJobId: jobId }, select: { key: true } })).some((f) => !imageType(f.key))) throw new BadRequestException('ใช้ไฟล์ภาพ PNG, JPG หรือ WebP');
    return gone;
  }
  create({ images, ownsRights: _, neededBy, ...input }: JobInput, user: Me) {
    return this.db.$transaction(async (tx) => {
      await this.room(tx, user);
      const j = await tx.hireJob.create({ data: { ...input, neededBy: new Date(neededBy), ownerId: user.id }, select: { id: true } });
      await this.setImages(tx, j.id, images, user);
      return j;
    });
  }
  /** ล็อกงานก่อนแก้ เสนอราคา หรือเลือกร้าน เพื่อให้ทั้งสามอย่างไม่ชนกัน */
  private async lock(tx: Prisma.TransactionClient, where: Prisma.HireJobWhereInput & { id: string }) {
    await tx.$queryRaw`SELECT 1 FROM "HireJob" WHERE id = ${where.id}::uuid FOR UPDATE`;
    const j = await tx.hireJob.findFirst({ where, include: { _count: { select: { offers: true } } } });
    if (!j) throw missing();
    return j;
  }
  async update(id: string, { images, ownsRights: _, neededBy, ...input }: JobInput, user: Me) {
    await this.attachments.discard(await this.db.$transaction(async (tx) => {
      await this.room(tx, user, id);
      const j = await this.lock(tx, { id, ownerId: user.id });
      if (j.status !== 'OPEN') throw new ConflictException('งานนี้ปิดไปแล้ว แก้ไม่ได้');
      if (j._count.offers) throw new ConflictException('มีร้านเสนอราคาแล้ว แก้ไม่ได้ ถ้ารายละเอียดเปลี่ยนให้ปิดงานแล้วโพสต์ใหม่');
      await tx.hireJob.update({ where: { id }, data: { ...input, neededBy: new Date(neededBy), moderation: 'PENDING', rejection: null, closesAt: null, revision: { increment: 1 } } });
      return this.setImages(tx, id, images, user);
    }));
  }
  /** ปิดแล้วร้านทุกร้านเปิดงานและไฟล์ไม่ได้อีก */
  async close(id: string, user: Me) {
    if ((await this.db.hireJob.updateMany({ where: { id, ownerId: user.id, status: { not: 'CLOSED' } }, data: { status: 'CLOSED' } })).count) return;
    if (await this.db.hireJob.count({ where: { id, ownerId: user.id } })) throw new ConflictException('งานนี้ปิดไปแล้ว');
    throw missing();
  }
  /** นับ 14 วันจากวันที่อนุมัติ ส่วนไม่อนุมัติใช้ซ่อนงานที่ร้านเห็นแล้วได้ด้วย */
  async moderate(id: string, input: z.infer<typeof moderateShopInput>) {
    const { count } = await this.db.hireJob.updateMany({ where: { id, revision: input.revision, ...(input.approve ? { status: 'OPEN', moderation: 'PENDING' } : { status: { not: 'CLOSED' }, moderation: { in: ['PENDING', 'APPROVED'] } }) },
      data: input.approve ? { moderation: 'APPROVED', closesAt: new Date(Date.now() + HIRE_OPEN_DAYS * DAY) } : { moderation: 'REJECTED', rejection: input.reason } });
    if (!count) throw new ConflictException('งานนี้ตรวจไปแล้วหรือเพิ่งถูกแก้ไข โหลดหน้าใหม่แล้วตรวจอีกครั้ง');
  }

  async offer(id: string, { revision, ...price }: z.infer<typeof hireOfferInput>, user: Me) {
    const shop = await this.myShop(user);
    await this.db.$transaction(async (tx) => {
      const j = await this.lock(tx, { id, AND: seenBy(shop, user) });
      if (j.ownerId === user.id) throw new ForbiddenException('เสนอราคางานของตัวเองไม่ได้');
      if (stateOf(j) !== 'OPEN' || !shop.makes.includes(j.category)) throw new ConflictException('งานนี้ปิดรับราคาแล้ว');
      if (j.revision !== revision) throw new ConflictException('ลูกค้าเพิ่งแก้รายละเอียดงาน โหลดหน้าใหม่แล้วคิดราคาอีกครั้ง');
      await tx.hireOffer.upsert({ where: { jobId_shopId: { jobId: id, shopId: shop.id } }, create: { ...price, jobId: id, shopId: shop.id }, update: { ...price, revision: { increment: 1 } } });
    });
  }
  /** ถอนได้แม้ปิดรับราคาแล้ว เพราะลูกค้ายังเลือกราคานี้ได้ */
  async withdraw(id: string, user: Me) {
    const shop = await this.myShop(user);
    await this.db.$transaction(async (tx) => {
      const j = await this.lock(tx, { id, offers: { some: { shopId: shop.id } } });
      if (j.status !== 'OPEN') throw new ConflictException('ลูกค้าเลือกร้านหรือปิดงานแล้ว ถอนราคาไม่ได้');
      await tx.hireOffer.delete({ where: { jobId_shopId: { jobId: id, shopId: shop.id } } });
    });
  }
  async choose(id: string, { offerId, revision }: z.infer<typeof chooseOfferInput>, user: Me) {
    await this.db.$transaction(async (tx) => {
      const j = await this.lock(tx, { id, ownerId: user.id });
      if (!['OPEN', 'EXPIRED'].includes(stateOf(j))) throw new ConflictException('งานนี้เลือกร้านหรือปิดไปแล้ว โหลดหน้าใหม่');
      const o = await tx.hireOffer.findFirst({ where: { id: offerId, jobId: id, shop: { verified: true } } });
      if (!o) throw new NotFoundException('ร้านถอนราคานี้ไปแล้ว โหลดหน้าใหม่');
      if (o.revision !== revision) throw new ConflictException('ร้านเพิ่งแก้ราคา โหลดหน้าใหม่แล้วดูอีกครั้ง');
      await tx.hireJob.update({ where: { id }, data: { status: 'CHOSEN', chosenOfferId: o.id } });
    });
  }

  async accept(id: string, terms: string, user: Me) {
    const where = { id, ...chosenBy(user) };
    if (!(await this.db.hireJob.count({ where }))) throw missing();
    await this.db.hireJob.updateMany({ where: { ...where, termsAcceptedAt: null }, data: { terms, termsAcceptedAt: new Date() } });
  }
  async upload(id: string, file: { path: string; originalname: string }, user: Me) {
    const name = cleanName(file.originalname), where = { id, ownerId: user.id };
    if (!(await this.db.hireJob.count({ where }))) throw missing();
    const { key, size } = await this.storage.save(file.path, name);
    try {
      return await this.db.$transaction(async (tx) => {
        if ((await this.lock(tx, where)).status === 'CLOSED') throw new ConflictException('งานนี้ปิดไปแล้ว ใส่ไฟล์ไม่ได้');
        if (await tx.hireFile.count({ where: { jobId: id } }) >= MAX_PRODUCTION_FILES) throw new ConflictException(`ใส่ได้ไม่เกิน ${MAX_PRODUCTION_FILES} ไฟล์ ลบไฟล์เก่าก่อน`);
        return tx.hireFile.create({ data: { jobId: id, key, name, size }, select: { id: true } });
      });
    } catch (e) { await this.storage.remove(key); throw e; }
  }
  async removeFile(id: string, user: Me) {
    const f = await this.db.hireFile.findFirst({ where: { id, job: { ownerId: user.id } } });
    if (!f || !(await this.db.hireFile.deleteMany({ where: { id } })).count) throw new NotFoundException('ไม่พบไฟล์นี้');
    await this.storage.remove(f.key);
  }
  async download(id: string, user: Me) {
    const f = await this.db.hireFile.findFirst({ where: { id, job: { OR: [{ ownerId: user.id }, chosenBy(user)] } }, include: { job: { select: { ownerId: true, termsAcceptedAt: true } } } });
    if (!f) throw new NotFoundException('ไม่พบไฟล์นี้');
    await this.storage.check(f.key);
    if (f.job.ownerId !== user.id) {
      if (!f.job.termsAcceptedAt) throw new ForbiddenException('ยอมรับข้อตกลงการใช้ไฟล์ก่อนโหลด');
      await this.db.hireFile.updateMany({ where: { id, downloadedAt: null }, data: { downloadedAt: new Date() } });
    }
    return { name: f.name, size: f.size, data: this.storage.stream(f.key) };
  }
  async image(id: string, user: Me) {
    const f = await this.db.privateFile.findFirst({ where: { id, hireJobId: { not: null }, hireJob: await this.visible(user) } }), type = f && imageType(f.key);
    if (!f || !type) throw new NotFoundException('ไม่พบภาพนี้');
    return { type, data: await this.images.read(f.key) };
  }
}
