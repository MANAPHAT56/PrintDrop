import { Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { type Me, quoteInput, weightedScore } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { isUniqueViolation, PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';

@Injectable()
export class ShopsService {
  constructor(private readonly db: PrismaService) {}
  /** คะแนนมาจากงานที่ส่งมอบแล้วเท่านั้น หน้าเว็บเรียงต่อด้วย jobs, rankScore หรือ leadDays */
  list() {
    return this.db.$queryRaw<{ id: string; name: string; type: string; material: string; leadDays: number; average: number; reviews: number; jobs: number }[]>`
      SELECT s.id, s.name, s.type, s.material, s."leadDays", coalesce(avg(r."shopScore"), 0)::float8 AS average, count(r.id)::int AS reviews,
        (SELECT count(*)::int FROM "Campaign" c2 JOIN "Design" d ON d.id = c2."designId" WHERE c2."shopId" = s.id AND d.status = 'COMPLETED') AS jobs
      FROM "Shop" s LEFT JOIN "Campaign" c ON c."shopId" = s.id LEFT JOIN "Order" o ON o."campaignId" = c.id LEFT JOIN "Review" r ON r."orderId" = o.id
      WHERE s.verified GROUP BY s.id ORDER BY jobs DESC, s.name`.then((rows) => rows.map((s) => ({ ...s, rankScore: weightedScore(s.average, s.reviews) })));
  }
  async verify(id: string) { if (!(await this.db.shop.updateMany({ where: { id }, data: { verified: true } })).count) throw new NotFoundException('ไม่พบร้านนี้'); }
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
  @Post('shops/:id/verify') @HttpCode(204) @Auth('ADMIN') verify(@Param('id', ParseUUIDPipe) id: string) { return this.shops.verify(id); }
  @Post('designs/:id/quotes') @Auth('SHOP') quote(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(quoteInput)) b: z.infer<typeof quoteInput>, @User() user: Me) { return this.shops.quote(id, b, user); }
}
