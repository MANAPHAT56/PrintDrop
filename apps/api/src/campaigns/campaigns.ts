import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Injectable, Logger, NotFoundException, type OnApplicationBootstrap, type OnModuleDestroy, Param, ParseUUIDPipe, Post, Query, ServiceUnavailableException } from '@nestjs/common';
import { COUNTED_ORDER_STATUSES, type Me, needsSize, openCampaignInput, pageQuery, SHOP_NEXT, type ShipmentList, type OptionCount, SIZES } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { variantList } from '../designs/designs.service.js';
import { shipmentOf } from '../orders/orders.js';
import { lockCampaign, notRefunding, paidUnits, PaymentsService } from '../payments/payments.js';

const counted = [...COUNTED_ORDER_STATUSES], CLOSE_EVERY_MS = 60_000, SHIPMENTS_PER_PAGE = 20;
/** รวมจำนวนแยกตามรูปแบบและไซซ์ เรียงตามลำดับรูปแบบของโพสต์ แล้วไซซ์จากเล็กไปใหญ่ สินค้าแบบเดียวไม่มีไซซ์ได้รายการว่าง */
const byOption = (rows: { variant: string | null; size: string | null; quantity: number }[], variants: { name: string }[]): OptionCount[] =>
  [...variants.map((v) => v.name), null].flatMap((variant) => [...SIZES, null].map((size) => ({ variant, size, quantity: rows.filter((r) => r.variant === variant && r.size === size).reduce((n, r) => n + r.quantity, 0) }))).filter((r) => r.quantity && (r.variant || r.size));

@Injectable()
export class CampaignsService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly log = new Logger(CampaignsService.name);
  private timer?: NodeJS.Timeout;
  private closing = false;
  constructor(private readonly db: PrismaService, private readonly payments: PaymentsService) {}

  onApplicationBootstrap() { void this.tick(); this.timer = setInterval(() => void this.tick(), CLOSE_EVERY_MS); }
  onModuleDestroy() { clearInterval(this.timer); }
  private async tick() {
    if (this.closing) return;
    this.closing = true;
    try { await this.closeDue(); } catch (e) { this.log.error('ปิดจองอัตโนมัติไม่สำเร็จ จะลองใหม่', e); } finally { this.closing = false; }
  }

  /** ปิดแคมเปญที่ถึงวันปิด และคืนเงินที่ค้างจากรอบก่อน งานที่พลาดไม่ขวางงานอื่น */
  async closeDue() {
    const due = await this.db.campaign.findMany({
      where: { OR: [{ closedAt: null, closesAt: { lte: new Date() }, design: { status: 'PREORDER' } }, { design: { status: 'REFUNDED' }, orders: { some: { status: { in: counted }, payment: { refundStatus: null } } } }] },
      select: { id: true }, orderBy: { closesAt: 'asc' },
    });
    for (const { id } of due) {
      try { const { status } = await this.close(id); this.log.log(`ปิดจอง ${id}: ${status}`); }
      // 409 คือทีมงานหรือ API อีกเครื่องปิดไปก่อนแล้ว
      catch (e) { if (!(e instanceof ConflictException)) this.log.error(`ปิดจอง ${id} ไม่สำเร็จ จะลองใหม่`, e); }
    }
    // เงินที่เข้าหลังปิดหรือเกินจำนวน แล้วรอบก่อนคืนไม่สำเร็จ
    for (const { id } of await this.db.order.findMany({ where: { status: 'PAID', payment: { status: 'SUCCEEDED', refundSatang: { not: null }, refundStatus: null } }, select: { id: true } })) {
      try { await this.payments.refund(id); } catch (e) { if (!(e instanceof ConflictException)) this.log.error(`คืนเงิน ${id} ไม่สำเร็จ จะลองใหม่`, e); }
    }
  }

  async open(input: z.infer<typeof openCampaignInput>, user: Me) {
    const closesAt = new Date(input.closesAt), quote = await this.db.quote.findUnique({ where: { id: input.quoteId }, include: { design: true } });
    if (!quote || quote.design.designerId !== user.id) throw new NotFoundException('ไม่พบใบเสนอราคาของผลงานคุณ');
    if (needsSize(quote.design.category) && !quote.design.sizes.length) throw new ConflictException('กำหนดไซซ์ก่อนเปิดจอง');
    if (closesAt <= new Date()) throw new BadRequestException('วันปิดจองต้องอยู่ในอนาคต');
    if (input.goal < quote.moq) throw new BadRequestException(`เป้าหมายต้องไม่ต่ำกว่าขั้นต่ำของร้าน (${quote.moq} ชิ้น)`);
    if (quote.maxQty !== null && input.goal > quote.maxQty) throw new BadRequestException(`เป้าหมายต้องไม่เกินจำนวนที่ร้านรับผลิตได้ (${quote.maxQty} ชิ้น)`);
    if (input.priceSatang < quote.unitCostSatang) throw new BadRequestException('ราคาขายต่ำกว่าราคาผลิตที่ร้านเสนอ');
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
      const paid = await paidUnits(tx, id);
      const next = paid >= c.goal ? ('PRODUCTION' as const) : ('REFUNDED' as const);
      await tx.campaign.update({ where: { id }, data: { closedAt: new Date() } });
      await tx.design.update({ where: { id: c.designId }, data: { status: next } });
      return next;
    });
    if (status === 'REFUNDED') {
      let failed = 0;
      for (const o of await this.db.order.findMany({ where: { campaignId: id, status: { in: counted }, payment: { refundStatus: null } }, select: { id: true } })) {
        try { await this.payments.refund(o.id); }
        // 409 คือรายการนี้ถูกคืนเงินไปแล้วระหว่างนั้น
        catch (e) { if (!(e instanceof ConflictException)) { failed++; this.log.error(`คืนเงิน ${o.id} ไม่สำเร็จ`, e); } }
      }
      if (failed) throw new ServiceUnavailableException(`คืนเงินไม่สำเร็จ ${failed} รายการ ระบบจะลองใหม่`);
    }
    return { status };
  }

  /** งานของร้านพร้อมจำนวนที่ต้องผลิต */
  async mine(user: Me) {
    const rows = await this.db.campaign.findMany({ where: { shop: { ownerId: user.id } }, include: { design: { select: { slug: true, name: true, status: true, variants: variantList } }, orders: { where: { status: { in: counted }, ...notRefunding }, select: { quantity: true, size: true, variant: true, status: true, shippedAt: true } } }, orderBy: { createdAt: 'desc' } });
    return rows.map(({ design: { variants, ...design }, ...c }) => ({ id: c.id, goal: c.goal, paid: c.orders.reduce((n, o) => n + o.quantity, 0), options: byOption(c.orders, variants), toShip: c.orders.filter((o) => o.status === 'PAID').length, shipped: c.orders.filter((o) => o.status === 'PAID' && o.shippedAt).length, design }));
  }

  /** ร้านเห็นที่อยู่หลังถึงเป้าเท่านั้น และไม่เห็นอีกเมื่อส่งมอบครบ */
  async shipments(id: string, requested: number, user: Me): Promise<ShipmentList> {
    const c = await this.db.campaign.findFirst({ where: { id, shop: { ownerId: user.id } }, select: { design: { select: { slug: true, name: true, status: true, variants: variantList } } } });
    if (!c) throw new NotFoundException('ไม่พบงานนี้ในร้านของคุณ');
    const { variants, ...design } = c.design, { status } = design, active = status === 'PRODUCTION' || status === 'SHIPPING';
    if (!active && status !== 'COMPLETED') throw new ConflictException('ดูรายการจัดส่งได้หลังปิดจองและถึงเป้าแล้ว');
    const where = { campaignId: id, status: { in: counted }, ...notRefunding };
    const [groups, total, shipped] = await Promise.all([this.db.order.groupBy({ by: ['variant', 'size'], where, _sum: { quantity: true } }), this.db.order.count({ where: { ...where, status: 'PAID' } }), this.db.order.count({ where: { ...where, status: 'PAID', shippedAt: { not: null } } })]);
    const pages = Math.max(1, Math.ceil((await this.db.order.count({ where })) / SHIPMENTS_PER_PAGE)), page = Math.min(requested, pages);
    const rows = await this.db.order.findMany({ where, include: { buyer: { select: { name: true } } }, orderBy: [{ shippedAt: { sort: 'asc', nulls: 'first' } }, { number: 'asc' }], skip: (page - 1) * SHIPMENTS_PER_PAGE, take: SHIPMENTS_PER_PAGE });
    return { design, page, pages, total, shipped, options: byOption(groups.map((g) => ({ variant: g.variant, size: g.size, quantity: g._sum.quantity ?? 0 })), variants), items: rows.map((o) => ({ id: o.id, number: o.number, buyer: o.buyer.name, quantity: o.quantity, size: o.size, variant: o.variant, payMode: o.payMode, address: active ? o.address : null, refundRequested: o.status === 'REFUND_REQUESTED', shipment: shipmentOf(o) })) };
  }

  async advance(id: string, user: Me) {
    const c = await this.db.campaign.findUnique({ where: { id }, include: { design: true, shop: true } });
    if (!c) throw new NotFoundException('ไม่พบแคมเปญนี้');
    if (c.shop.ownerId !== user.id) throw new ForbiddenException('อัปเดตได้เฉพาะงานของร้านคุณ');
    const next = SHOP_NEXT[c.design.status];
    if (!next) throw new ConflictException('งานนี้ยังไม่เริ่มผลิตหรือส่งมอบแล้ว');
    return this.db.$transaction(async (tx) => {
      await lockCampaign(tx, id);
      if (next === 'COMPLETED') {
        const unshipped = (status: 'PAID' | 'REFUND_REQUESTED') => tx.order.count({ where: { campaignId: id, status, shippedAt: null, ...notRefunding } });
        const missing = await unshipped('PAID'), waiting = await unshipped('REFUND_REQUESTED');
        if (missing) throw new ConflictException(`ยังไม่ได้ใส่เลขพัสดุอีก ${missing} คำสั่งซื้อ`);
        // ถ้าปิดงานไปก่อนแล้วทีมงานไม่อนุมัติคืนเงิน ร้านจะส่งของให้ไม่ได้
        if (waiting) throw new ConflictException(`รอทีมงานพิจารณาคืนเงินอีก ${waiting} คำสั่งซื้อ`);
      }
      const { count } = await tx.design.updateMany({ where: { id: c.designId, status: c.design.status }, data: { status: next } });
      if (!count) throw new ConflictException('สถานะเปลี่ยนไปแล้ว ลองใหม่');
      return { status: next };
    });
  }
}

@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}
  @Post() @Auth('DESIGNER') open(@Body(new ZodPipe(openCampaignInput)) b: z.infer<typeof openCampaignInput>, @User() user: Me) { return this.campaigns.open(b, user); }
  @Get('mine') @Auth('SHOP') mine(@User() user: Me) { return this.campaigns.mine(user); }
  @Get(':id/shipments') @Auth('SHOP') shipments(@Param('id', ParseUUIDPipe) id: string, @Query(new ZodPipe(pageQuery)) q: z.infer<typeof pageQuery>, @User() user: Me) { return this.campaigns.shipments(id, q.page, user); }
  @Post(':id/close') @HttpCode(200) @Auth('ADMIN') close(@Param('id', ParseUUIDPipe) id: string) { return this.campaigns.close(id); }
  @Post(':id/advance') @HttpCode(200) @Auth('SHOP') advance(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.campaigns.advance(id, user); }
}
