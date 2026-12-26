import { Body, ConflictException, Controller, ForbiddenException, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { type Me, reviewInput } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { isUniqueViolation, PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';

@Injectable()
export class ReviewsService {
  constructor(private readonly db: PrismaService) {}
  async create(orderId: string, input: z.infer<typeof reviewInput>, user: Me) {
    const o = await this.db.order.findFirst({ where: { id: orderId, buyerId: user.id }, include: { campaign: { include: { design: true, shop: { select: { ownerId: true } } } } } });
    if (!o) throw new NotFoundException('ไม่พบคำสั่งซื้อนี้');
    if (o.campaign.design.designerId === user.id) throw new ForbiddenException('รีวิวผลงานของตัวเองไม่ได้');
    if (o.campaign.shop.ownerId === user.id) throw new ForbiddenException('รีวิวงานที่ร้านของตัวเองผลิตไม่ได้');
    if (o.status !== 'PAID' || o.campaign.design.status !== 'COMPLETED') throw new ConflictException('รีวิวได้หลังส่งมอบสินค้าแล้ว');
    try { await this.db.review.create({ data: { ...input, orderId } }); }
    catch (e) { if (isUniqueViolation(e)) throw new ConflictException('คุณรีวิวงานนี้แล้ว'); throw e; }
  }
}

@Controller('orders/:id/review')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}
  @Post() @HttpCode(204) @Auth() create(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(reviewInput)) b: z.infer<typeof reviewInput>, @User() user: Me) { return this.reviews.create(id, b, user); }
}
