import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { COUNTED_ORDER_STATUSES, type Me, openCampaignInput, SHOP_NEXT } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { lockCampaign, PaymentsService } from '../payments/payments.js';

const counted = [...COUNTED_ORDER_STATUSES];

@Injectable()
export class CampaignsService {
  constructor(private readonly db: PrismaService, private readonly payments: PaymentsService) {}

  async open(input: z.infer<typeof openCampaignInput>, user: Me) {
    const closesAt = new Date(input.closesAt), quote = await this.db.quote.findUnique({ where: { id: input.quoteId }, include: { design: true } });
    if (!quote || quote.design.designerId !== user.id) throw new NotFoundException('ไม่พบใบเสนอราคาของผลงานคุณ');
    if (closesAt <= new Date()) throw new BadRequestException('วันปิดจองต้องอยู่ในอนาคต');
    if (input.goal < quote.moq) throw new BadRequestException(`เป้าหมายต้องไม่ต่ำกว่าขั้นต่ำของร้าน (${quote.moq} ชิ้น)`);
    if (input.priceSatang < quote.unitCostSatang) throw new BadRequestException('ราคาขายต่ำกว่าต้นทุนที่ร้านเสนอ');
    return this.db.$transaction(async (tx) => {
      const { count } = await tx.design.updateMany({ where: { id: quote.designId, status: 'PLANNING', moderation: 'APPROVED' }, data: { status: 'PREORDER' } });
      if (!count) throw new ConflictException('ผลงานต้องอยู่ในขั้นหาร้านผลิต');
      return tx.campaign.create({ data: { designId: quote.designId, quoteId: quote.id, shopId: quote.shopId, priceSatang: input.priceSatang, goal: input.goal, closesAt }, select: { id: true } });
    });
  }

  /** ถึงเป้าเริ่มผลิต ไม่ถึงเป้าคืนเงินทุกคำสั่งซื้อ เรียกซ้ำได้ถ้าคืนเงินค้างกลางทาง */
  async close(id: string) {
    const status = await this.db.$transaction(async (tx) => {
      await lockCampaign(tx, id);
      const c = await tx.campaign.findUnique({ where: { id }, include: { design: true } });
      if (!c) throw new NotFoundException('ไม่พบแคมเปญนี้');
      if (c.design.status === 'REFUNDED') return 'REFUNDED' as const;
      if (c.closedAt || c.design.status !== 'PREORDER') throw new ConflictException('แคมเปญนี้ปิดรับจองแล้ว');
      const paid = (await tx.order.aggregate({ where: { campaignId: id, status: { in: counted } }, _sum: { quantity: true } }))._sum.quantity ?? 0;
      const next = paid >= c.goal ? ('PRODUCTION' as const) : ('REFUNDED' as const);
      await tx.campaign.update({ where: { id }, data: { closedAt: new Date() } });
      await tx.design.update({ where: { id: c.designId }, data: { status: next } });
      return next;
    });
    if (status === 'REFUNDED') for (const o of await this.db.order.findMany({ where: { campaignId: id, status: { in: counted } }, select: { id: true } })) await this.payments.refund(o.id);
    return { status };
  }

  /** งานของร้านพร้อมจำนวนที่ต้องผลิต */
  async mine(user: Me) {
    const rows = await this.db.campaign.findMany({ where: { shop: { ownerId: user.id } }, include: { design: { select: { slug: true, name: true, status: true } }, orders: { where: { status: { in: counted } }, select: { quantity: true } } }, orderBy: { createdAt: 'desc' } });
    return rows.map((c) => ({ id: c.id, goal: c.goal, paid: c.orders.reduce((n, o) => n + o.quantity, 0), design: c.design }));
  }

  async advance(id: string, user: Me) {
    const c = await this.db.campaign.findUnique({ where: { id }, include: { design: true, shop: true } });
    if (!c) throw new NotFoundException('ไม่พบแคมเปญนี้');
    if (c.shop.ownerId !== user.id) throw new ForbiddenException('อัปเดตได้เฉพาะงานของร้านคุณ');
    const next = SHOP_NEXT[c.design.status];
    if (!next) throw new ConflictException('งานนี้ยังไม่เริ่มผลิตหรือส่งมอบแล้ว');
    const { count } = await this.db.design.updateMany({ where: { id: c.designId, status: c.design.status }, data: { status: next } });
    if (!count) throw new ConflictException('สถานะเปลี่ยนไปแล้ว ลองใหม่');
    return { status: next };
  }
}

@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}
  @Post() @Auth('DESIGNER') open(@Body(new ZodPipe(openCampaignInput)) b: z.infer<typeof openCampaignInput>, @User() user: Me) { return this.campaigns.open(b, user); }
  @Get('mine') @Auth('SHOP') mine(@User() user: Me) { return this.campaigns.mine(user); }
  @Post(':id/close') @HttpCode(200) @Auth('ADMIN') close(@Param('id', ParseUUIDPipe) id: string) { return this.campaigns.close(id); }
  @Post(':id/advance') @HttpCode(200) @Auth('SHOP') advance(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.campaigns.advance(id, user); }
}
