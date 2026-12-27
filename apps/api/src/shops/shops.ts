import { Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { canShowProductionInterest, type Me, quoteInput, type ShopDetail, type ShopProfile, shopProfileInput, type ShopSummary, weightedScore } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { isUniqueViolation, PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';

const profile = { description: true, material: true, leadDays: true, facebook: true, instagram: true, line: true, website: true, phone: true } as const;

@Injectable()
export class ShopsService {
  constructor(private readonly db: PrismaService) {}
  /** คะแนนมาจากงานที่ส่งมอบแล้วเท่านั้น หน้าเว็บเรียงต่อด้วย jobs, rankScore หรือ leadDays */
  list(id: string | null = null): Promise<ShopSummary[]> {
    return this.db.$queryRaw<Omit<ShopSummary, 'rankScore'>[]>`
      SELECT s.id, s.name, s.type, s.material, s."leadDays", coalesce(avg(r."shopScore"), 0)::float8 AS average, count(r.id)::int AS reviews,
        (SELECT count(*)::int FROM "Campaign" c2 JOIN "Design" d ON d.id = c2."designId" WHERE c2."shopId" = s.id AND d.status = 'COMPLETED') AS jobs
      FROM "Shop" s LEFT JOIN "Campaign" c ON c."shopId" = s.id LEFT JOIN "Order" o ON o."campaignId" = c.id LEFT JOIN "Review" r ON r."orderId" = o.id
      WHERE s.verified AND (${id}::uuid IS NULL OR s.id = ${id}::uuid) GROUP BY s.id ORDER BY jobs DESC, s.name`.then((rows) => rows.map((s) => ({ ...s, rankScore: weightedScore(s.average, s.reviews) })));
  }
  /** หน้าร้านสาธารณะ ทุกบทบาทเห็นข้อมูลเดียวกัน */
  async detail(id: string): Promise<ShopDetail> {
    const [[summary], info, reviews] = await Promise.all([
      this.list(id), this.db.shop.findUnique({ where: { id }, select: profile }),
      this.db.review.findMany({ where: { order: { campaign: { shopId: id } } }, include: { order: { select: { buyer: { select: { name: true } }, campaign: { select: { design: { select: { name: true } } } } } } }, orderBy: { createdAt: 'desc' }, take: 50 }),
    ]);
    if (!summary || !info) throw new NotFoundException('ไม่พบร้านนี้');
    return { ...summary, ...info, reviewList: reviews.map((r) => ({ id: r.id, score: r.shopScore, text: r.text, author: r.order.buyer.name, design: r.order.campaign.design.name })) };
  }
  async mine(user: Me) {
    const shop = await this.db.shop.findUnique({ where: { ownerId: user.id }, select: { id: true, name: true, type: true, verified: true, ...profile } });
    if (!shop) throw new NotFoundException('บัญชีนี้ยังไม่มีร้าน');
    return shop;
  }
  async update(input: ShopProfile, user: Me) { if (!(await this.db.shop.updateMany({ where: { ownerId: user.id }, data: input })).count) throw new NotFoundException('บัญชีนี้ยังไม่มีร้าน'); }
  async verify(id: string) { if (!(await this.db.shop.updateMany({ where: { id }, data: { verified: true } })).count) throw new NotFoundException('ไม่พบร้านนี้'); }
  /** ถอนได้เสมอ แต่กดสนใจได้เฉพาะก่อนถึงขั้นหาร้านผลิต */
  async interest(designId: string, user: Me, on: boolean) {
    const shop = await this.db.shop.findUnique({ where: { ownerId: user.id } });
    if (!shop?.verified) throw new ForbiddenException('ร้านต้องผ่านการยืนยันก่อน');
    if (!on) { await this.db.productionInterest.deleteMany({ where: { designId, shopId: shop.id } }); return; }
    const d = await this.db.design.findFirst({ where: { id: designId, moderation: 'APPROVED' }, select: { status: true } });
    if (!d) throw new NotFoundException('ไม่พบผลงานนี้');
    if (!canShowProductionInterest(d.status)) throw new ConflictException(d.status === 'PLANNING' ? 'ผลงานนี้หาร้านผลิตแล้ว ให้ยื่นใบเสนอราคา' : 'ผลงานนี้เปิดจองหรือปิดไปแล้ว');
    await this.db.productionInterest.createMany({ data: { designId, shopId: shop.id }, skipDuplicates: true });
  }
  async quote(designId: string, input: z.infer<typeof quoteInput>, user: Me) {
    const shop = await this.db.shop.findUnique({ where: { ownerId: user.id } });
    if (!shop?.verified) throw new ForbiddenException('ร้านต้องผ่านการยืนยันก่อนเสนอราคา');
    if (!(await this.db.design.count({ where: { id: designId, moderation: 'APPROVED', status: 'PLANNING' } }))) throw new ConflictException('ผลงานนี้ไม่ได้อยู่ในขั้นหาร้านผลิต');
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
  @Get('shops/:id') detail(@Param('id', ParseUUIDPipe) id: string) { return this.shops.detail(id); }
  @Post('shops/:id/verify') @HttpCode(204) @Auth('ADMIN') verify(@Param('id', ParseUUIDPipe) id: string) { return this.shops.verify(id); }
  @Put('designs/:id/production-interest') @HttpCode(204) @Auth('SHOP') want(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.shops.interest(id, user, true); }
  @Delete('designs/:id/production-interest') @HttpCode(204) @Auth('SHOP') unwant(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.shops.interest(id, user, false); }
  @Post('designs/:id/quotes') @Auth('SHOP') quote(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(quoteInput)) b: z.infer<typeof quoteInput>, @User() user: Me) { return this.shops.quote(id, b, user); }
}
