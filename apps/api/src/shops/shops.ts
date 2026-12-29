import { BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Inject, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { canMake, canShowProductionInterest, CATEGORIES, doesPremium, type Me, moderateShopInput, needsSize, type Partner, PREMIUM_SHOP, quoteInput, type ShopApplication, shopApplicationInput, type ShopDetail, type ShopPartner, type ShopProfile, shopProfileInput, type ShopSummary, shopTypesInput, weightedScore } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { isUniqueViolation, PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { CONFIG, type Config } from '../config.js';

const profile = { description: true, material: true, leadDays: true, facebook: true, instagram: true, line: true, website: true, phone: true } as const;
const application = { id: true, name: true, types: true, rejection: true, revision: true, submittedAt: true, ...profile } as const;
const WRONG_TYPE = 'ประเภทร้านของคุณรับผลิตหมวดนี้ไม่ได้';

@Injectable()
export class ShopsService {
  constructor(private readonly db: PrismaService, @Inject(CONFIG) private readonly config: Config) {}
  /** คะแนนมาจากงานที่ส่งมอบแล้วเท่านั้น หน้าเว็บเรียงต่อด้วย jobs, rankScore หรือ leadDays */
  list(id: string | null = null): Promise<ShopSummary[]> {
    return this.db.$queryRaw<Omit<ShopSummary, 'rankScore'>[]>`
      SELECT s.id, s.name, s.types, s.material, s."leadDays", coalesce(avg(r."shopScore"), 0)::float8 AS average, count(r.id)::int AS reviews,
        (SELECT count(*)::int FROM "Campaign" c2 JOIN "Design" d ON d.id = c2."designId" WHERE c2."shopId" = s.id AND d.status = 'COMPLETED') AS jobs
      FROM "Shop" s LEFT JOIN "Campaign" c ON c."shopId" = s.id LEFT JOIN "Order" o ON o."campaignId" = c.id LEFT JOIN "Review" r ON r."orderId" = o.id
      WHERE s.verified AND (${id}::uuid IS NULL OR s.id = ${id}::uuid) GROUP BY s.id ORDER BY jobs DESC, s.name`.then((rows) => rows.map((s) => ({ ...s, rankScore: weightedScore(s.average, s.reviews) })));
  }
  /** หน้าร้านสาธารณะ ทุกบทบาทเห็นข้อมูลเดียวกัน */
  async detail(id: string): Promise<ShopDetail> {
    const [[summary], info, reviews, partners] = await Promise.all([
      this.list(id), this.db.shop.findUnique({ where: { id }, select: profile }),
      this.db.review.findMany({ where: { order: { campaign: { shopId: id } } }, include: { order: { select: { buyer: { select: { name: true } }, campaign: { select: { design: { select: { name: true } } } } } } }, orderBy: { createdAt: 'desc' }, take: 50 }),
      this.db.$queryRaw<Partner[]>`
        SELECT u.id, u.name, count(*)::int AS projects, (array_agg(d."imageUrl" ORDER BY d."createdAt" DESC))[1:3] AS covers
        FROM "Campaign" c JOIN "Design" d ON d.id = c."designId" JOIN "User" u ON u.id = d."designerId"
        WHERE c."shopId" = ${id}::uuid AND d.status = 'COMPLETED' AND d.moderation = 'APPROVED'
          AND (SELECT e.confirmed FROM "PartnershipEvent" e WHERE e."designerId" = u.id AND e."shopId" = c."shopId" ORDER BY e.id DESC LIMIT 1)
        GROUP BY u.id ORDER BY projects DESC, u.name`,
    ]);
    if (!summary || !info) throw new NotFoundException('ไม่พบร้านนี้');
    return { ...summary, ...info, partners, reviewList: reviews.map((r) => ({ id: r.id, score: r.shopScore, text: r.text, author: r.order.buyer.name, design: r.order.campaign.design.name })) };
  }
  async mine(user: Me) {
    const shop = await this.db.shop.findUnique({ where: { ownerId: user.id }, select: { id: true, name: true, types: true, verified: true, ...profile } });
    if (!shop) throw new NotFoundException('บัญชีนี้ยังไม่มีร้าน');
    return shop;
  }
  async update(input: ShopProfile, user: Me) { if (!(await this.db.shop.updateMany({ where: { ownerId: user.id }, data: input })).count) throw new NotFoundException('บัญชีนี้ยังไม่มีร้าน'); }
  /** ผู้ซื้อส่งหรือแก้ใบสมัคร บัญชียังเป็นผู้ซื้อจนกว่าทีมงานจะอนุมัติ */
  async apply({ agreed: _, ...input }: z.infer<typeof shopApplicationInput>, user: Me) {
    if (!this.config.premium && doesPremium(input.types)) throw new BadRequestException('ยังไม่เปิดรับร้านของพรีเมียม');
    if (await this.db.shop.count({ where: { verified: true, name: { equals: input.name, mode: 'insensitive' } } })) throw new ConflictException('มีร้านชื่อนี้แล้ว');
    const { count } = await this.db.shop.updateMany({ where: { ownerId: user.id, verified: false }, data: { ...input, rejection: null, submittedAt: new Date(), revision: { increment: 1 } } });
    if (count) return;
    try { await this.db.shop.create({ data: { ...input, ownerId: user.id } }); }
    catch (e) { if (isUniqueViolation(e)) throw new ConflictException('คุณส่งใบสมัครแล้ว โหลดหน้าใหม่'); throw e; }
  }
  async application(user: Me): Promise<ShopApplication> {
    const s = await this.db.shop.findUnique({ where: { ownerId: user.id }, select: application });
    if (!s) throw new NotFoundException('ยังไม่มีใบสมัคร');
    return { ...s, submittedAt: s.submittedAt.toISOString() };
  }
  applications() { return this.db.shop.findMany({ where: { verified: false, rejection: null }, select: { ...application, owner: { select: { name: true } } }, orderBy: { submittedAt: 'asc' }, take: 100 }); }
  /** อนุมัติแล้วบัญชีเจ้าของเปลี่ยนเป็นร้านในคราวเดียวกัน */
  async moderate(id: string, input: z.infer<typeof moderateShopInput>) {
    await this.db.$transaction(async (tx) => {
      const { count } = await tx.shop.updateMany({ where: { id, verified: false, rejection: null, revision: input.revision }, data: input.approve ? { verified: true } : { rejection: input.reason } });
      if (!count) throw new ConflictException('ใบสมัครนี้ตรวจไปแล้วหรือเพิ่งถูกแก้ไข โหลดหน้าใหม่แล้วตรวจอีกครั้ง');
      if (!input.approve) return;
      const owner = await tx.user.updateMany({ where: { shop: { id }, role: { in: ['BUYER', 'SHOP'] } }, data: { role: 'SHOP' } });
      if (!owner.count) throw new ConflictException('บัญชีนี้เปลี่ยนเป็นบทบาทอื่นแล้ว เปิดร้านไม่ได้');
    });
  }
  /** ถอนประเภทที่ยังมีงานค้างไม่ได้ ข้อมูลเดิมเก็บไว้และกลับมาใช้ได้เมื่อเพิ่มประเภทคืน */
  async setTypes(id: string, wanted: string[]) {
    await this.db.$transaction(async (tx) => {
      const [shop] = await tx.$queryRaw<{ types: string[] }[]>`SELECT types FROM "Shop" WHERE id = ${id}::uuid AND verified FOR UPDATE`;
      if (!shop) throw new NotFoundException('ไม่พบร้านนี้');
      // ระหว่างพักของพรีเมียม หน้าเว็บไม่แสดงประเภทนี้ จึงคงค่าเดิมไว้
      const types = this.config.premium ? wanted : [...wanted.filter((t) => t !== PREMIUM_SHOP), ...shop.types.filter((t) => t === PREMIUM_SHOP)];
      const lost = CATEGORIES.filter((c) => canMake(shop.types, c) && !canMake(types, c));
      if (lost.length) {
        const busy = await tx.campaign.count({ where: { shopId: id, design: { category: { in: lost }, status: { in: ['PREORDER', 'PRODUCTION', 'SHIPPING'] } } } }) + await tx.quote.count({ where: { shopId: id, design: { category: { in: lost }, status: 'PLANNING', moderation: { not: 'REMOVED' } } } });
        if (busy) throw new ConflictException('ร้านยังมีงานผลิตหรือใบเสนอราคาของประเภทนี้ค้างอยู่ จึงถอนไม่ได้');
        await tx.productionInterest.deleteMany({ where: { shopId: id, design: { category: { in: lost } } } });
      }
      if (doesPremium(shop.types) && !doesPremium(types) && await tx.premiumRequest.count({ where: { shopId: id, status: 'SENT' } })) throw new ConflictException('ร้านยังมีคำขอของพรีเมียมที่ไม่ได้ตอบ ถอนประเภทนี้ไม่ได้');
      await tx.shop.update({ where: { id }, data: { types } });
    });
  }
  /** ดีไซเนอร์ที่ร้านส่งมอบงานให้สำเร็จแล้ว */
  partners(user: Me) {
    return this.db.$queryRaw<ShopPartner[]>`
      SELECT u.id, u.name, count(*)::int AS projects,
        coalesce((SELECT e.confirmed FROM "PartnershipEvent" e WHERE e."designerId" = u.id AND e."shopId" = s.id ORDER BY e.id DESC LIMIT 1), false) AS confirmed
      FROM "Campaign" c JOIN "Shop" s ON s.id = c."shopId" JOIN "Design" d ON d.id = c."designId" JOIN "User" u ON u.id = d."designerId"
      WHERE s."ownerId" = ${user.id}::uuid AND d.status = 'COMPLETED' GROUP BY s.id, u.id ORDER BY confirmed, projects DESC, u.name`;
  }
  /** ชื่อร้านขึ้นบนโปรไฟล์ดีไซเนอร์เมื่อร้านยืนยัน ทุกการเปลี่ยนแปลงเพิ่มแถวใหม่ไว้ตรวจสอบ */
  async confirmPartner(designerId: string, user: Me, confirmed: boolean) {
    const [shop, partner] = await Promise.all([this.db.shop.findUnique({ where: { ownerId: user.id }, select: { id: true } }), this.partners(user).then((rows) => rows.find((p) => p.id === designerId))]);
    if (!shop || !partner) throw new ConflictException('ยืนยันได้เฉพาะดีไซเนอร์ที่ร้านส่งมอบงานสำเร็จแล้ว');
    if (partner.confirmed !== confirmed) await this.db.partnershipEvent.create({ data: { shopId: shop.id, designerId, confirmed } });
  }
  /** ถอนได้เสมอ แต่กดสนใจได้เฉพาะก่อนถึงขั้นหาร้านผลิต */
  async interest(designId: string, user: Me, on: boolean) {
    const shop = await this.db.shop.findUnique({ where: { ownerId: user.id } });
    if (!shop?.verified) throw new ForbiddenException('ร้านต้องผ่านการยืนยันก่อน');
    if (!on) { await this.db.productionInterest.deleteMany({ where: { designId, shopId: shop.id } }); return; }
    const d = await this.db.design.findFirst({ where: { id: designId, moderation: 'APPROVED' }, select: { status: true, category: true } });
    if (!d) throw new NotFoundException('ไม่พบผลงานนี้');
    if (!canMake(shop.types, d.category)) throw new ForbiddenException(WRONG_TYPE);
    if (!canShowProductionInterest(d.status)) throw new ConflictException(d.status === 'PLANNING' ? 'ผลงานนี้หาร้านผลิตแล้ว ให้ยื่นใบเสนอราคา' : 'ผลงานนี้เปิดจองหรือปิดไปแล้ว');
    await this.db.productionInterest.createMany({ data: { designId, shopId: shop.id }, skipDuplicates: true });
  }
  async quote(designId: string, input: z.infer<typeof quoteInput>, user: Me) {
    const shop = await this.db.shop.findUnique({ where: { ownerId: user.id } });
    if (!shop?.verified) throw new ForbiddenException('ร้านต้องผ่านการยืนยันก่อนเสนอราคา');
    const d = await this.db.design.findFirst({ where: { id: designId, moderation: 'APPROVED', status: 'PLANNING' }, select: { category: true, sizes: true } });
    if (!d) throw new ConflictException('ผลงานนี้ไม่ได้อยู่ในขั้นหาร้านผลิต');
    if (!canMake(shop.types, d.category)) throw new ForbiddenException(WRONG_TYPE);
    // หลังมีใบเสนอราคาแก้โพสต์ไม่ได้ จึงต้องมีไซซ์ก่อน
    if (needsSize(d.category) && !d.sizes.length) throw new ConflictException('ดีไซเนอร์ยังไม่ได้กำหนดไซซ์ เสนอราคาได้หลังกำหนดแล้ว');
    try { return await this.db.quote.create({ data: { ...input, designId, shopId: shop.id }, select: { id: true } }); }
    catch (e) { if (isUniqueViolation(e)) throw new ConflictException('ร้านนี้เสนอราคาแล้ว'); throw e; }
  }
}

@Controller()
export class ShopsController {
  constructor(private readonly shops: ShopsService) {}
  @Get('shops') list() { return this.shops.list(); }
  @Get('shops/mine') @Auth('SHOP') mine(@User() user: Me) { return this.shops.mine(user); }
  @Put('shops/mine') @HttpCode(204) @Auth('SHOP') update(@Body(new ZodPipe(shopProfileInput)) b: ShopProfile, @User() user: Me) { return this.shops.update(b, user); }
  @Get('shops/mine/partners') @Auth('SHOP') partners(@User() user: Me) { return this.shops.partners(user); }
  @Put('shops/mine/partners/:id') @HttpCode(204) @Auth('SHOP') confirm(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.shops.confirmPartner(id, user, true); }
  @Delete('shops/mine/partners/:id') @HttpCode(204) @Auth('SHOP') unconfirm(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.shops.confirmPartner(id, user, false); }
  @Get('shops/application') @Auth('BUYER') application(@User() user: Me) { return this.shops.application(user); }
  @Put('shops/application') @HttpCode(204) @Auth('BUYER') apply(@Body(new ZodPipe(shopApplicationInput)) b: z.infer<typeof shopApplicationInput>, @User() user: Me) { return this.shops.apply(b, user); }
  @Get('shops/applications') @Auth('ADMIN') applications() { return this.shops.applications(); }
  @Get('shops/:id') detail(@Param('id', ParseUUIDPipe) id: string) { return this.shops.detail(id); }
  @Post('shops/:id/moderate') @HttpCode(204) @Auth('ADMIN') moderate(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(moderateShopInput)) b: z.infer<typeof moderateShopInput>) { return this.shops.moderate(id, b); }
  @Put('shops/:id/types') @HttpCode(204) @Auth('ADMIN') setTypes(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(shopTypesInput)) b: z.infer<typeof shopTypesInput>) { return this.shops.setTypes(id, b.types); }
  @Put('designs/:id/production-interest') @HttpCode(204) @Auth('SHOP') want(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.shops.interest(id, user, true); }
  @Delete('designs/:id/production-interest') @HttpCode(204) @Auth('SHOP') unwant(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.shops.interest(id, user, false); }
  @Post('designs/:id/quotes') @Auth('SHOP') quote(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(quoteInput)) b: z.infer<typeof quoteInput>, @User() user: Me) { return this.shops.quote(id, b, user); }
}
