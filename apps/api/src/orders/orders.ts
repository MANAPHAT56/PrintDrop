import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { type AdminOrders, approveRefundInput, createOrderInput, listOrdersQuery, type Me, needsSize, ORDER_STATUSES, orderAmount, type OrderView, refundRequestInput, rejectRefundInput, type Shipment, shipmentInput } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { DesignsService, variantList } from '../designs/designs.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { lockCampaign, notRefunding, paidUnits, PaymentsService } from '../payments/payments.js';

const include = { payment: true, review: { select: { id: true } }, campaign: { include: { design: { include: { variants: variantList } } } } } satisfies Prisma.OrderInclude;

const ADMIN_PAGE_SIZE = 20;
/** คำขอของผู้ซื้อ และรายการที่ผู้ให้บริการคืนเงินไม่สำเร็จซึ่งทีมงานต้องจัดการ */
const refundQueue: Prisma.OrderWhereInput[] = [{ status: 'REFUND_REQUESTED' }, { status: 'PAID', payment: { refundStatus: 'FAILED' } }];
export const shipmentOf = (o: { carrier: string | null; trackingNumber: string | null; shippedAt: Date | null }): Shipment | null =>
  o.carrier && o.trackingNumber && o.shippedAt ? { carrier: o.carrier, trackingNumber: o.trackingNumber, shippedAt: o.shippedAt.toISOString() } : null;

@Injectable()
export class OrdersService {
  constructor(private readonly db: PrismaService, private readonly payments: PaymentsService, private readonly designs: DesignsService) {}

  private async views(rows: Prisma.OrderGetPayload<{ include: typeof include }>[]): Promise<OrderView[]> {
    const paid = await this.designs.paidUnits(rows.map((r) => r.campaignId));
    return rows.map((o) => ({
      id: o.id, number: o.number, status: o.status, quantity: o.quantity, size: o.size, variant: o.variant, payMode: o.payMode, amountSatang: o.amountSatang, refundReason: o.refundReason, refundRejection: o.refundRejection, refundKind: o.refundKind, reviewed: !!o.review, createdAt: o.createdAt.toISOString(),
      design: { slug: o.campaign.design.slug, name: o.campaign.design.name, imageUrl: o.campaign.design.variants.find((v) => v.name === o.variant)?.imageUrl ?? o.campaign.design.imageUrl, status: o.campaign.design.status },
      campaign: { goal: o.campaign.goal, paid: paid.get(o.campaignId) ?? 0 },
      payment: o.payment && { id: o.payment.id, status: o.payment.status, simulated: o.payment.provider === 'mock', feeSatang: o.payment.feeSatang, refundStatus: o.payment.refundStatus, refundSatang: o.payment.status === 'REFUNDED' || o.payment.refundStatus ? o.payment.refundSatang : null },
      shipment: shipmentOf(o),
    }));
  }
  async list(user: Me) { return this.views(await this.db.order.findMany({ where: { buyerId: user.id }, include, orderBy: { createdAt: 'desc' }, take: 100 })); }
  async get(id: string, user: Me) {
    const o = await this.db.order.findFirst({ where: { id, buyerId: user.id }, include });
    if (!o) throw new NotFoundException('ไม่พบคำสั่งซื้อนี้');
    return (await this.views([o]))[0];
  }

  /** ราคาคำนวณจากฐานข้อมูล ไม่รับยอดจากหน้าเว็บ */
  async create(input: z.infer<typeof createOrderInput>, user: Me) {
    // ทีมงานปิดแคมเปญและอนุมัติคืนเงินได้ จึงห้ามมียอดจองของตัวเอง
    if (user.role === 'ADMIN') throw new ForbiddenException('บัญชีทีมงานจองสินค้าไม่ได้');
    const order = await this.db.$transaction(async (tx) => {
      await lockCampaign(tx, input.campaignId);
      const c = await tx.campaign.findUnique({ where: { id: input.campaignId }, include: { design: { include: { variants: true } }, shop: { select: { ownerId: true } }, quote: { select: { maxQty: true } } } });
      if (!c) throw new NotFoundException('ไม่พบแคมเปญนี้');
      if (c.design.designerId === user.id) throw new ForbiddenException('จองผลงานของตัวเองไม่ได้');
      if (c.shop.ownerId === user.id) throw new ForbiddenException('จองงานที่ร้านของตัวเองผลิตไม่ได้');
      if (c.closedAt || c.closesAt <= new Date() || c.design.status !== 'PREORDER') throw new ConflictException('แคมเปญนี้ปิดรับจองแล้ว');
      if (needsSize(c.design.category) && !(input.size && c.design.sizes.includes(input.size))) throw new BadRequestException('เลือกไซซ์ที่เปิดขาย');
      const { variants } = c.design;
      if (variants.length && !variants.some((v) => v.name === input.variant)) throw new BadRequestException('เลือกรูปแบบที่เปิดขาย');
      // นับเฉพาะยอดที่จ่ายแล้ว คนที่ค้างจ่ายจึงกันที่ไว้ไม่ได้ ใครจ่ายสำเร็จก่อนได้ก่อน
      if (c.quote.maxQty !== null) {
        const left = c.quote.maxQty - (await paidUnits(tx, c.id));
        if (input.quantity > left) throw new ConflictException(left > 0 ? `จองได้อีก ${left} ชิ้น` : 'ครบจำนวนที่ร้านรับผลิตได้แล้ว');
      }
      return tx.order.create({ data: { campaignId: c.id, buyerId: user.id, quantity: input.quantity, size: needsSize(c.design.category) ? input.size : null, variant: variants.length ? input.variant : null, payMode: input.payMode, address: input.address, amountSatang: orderAmount(c.priceSatang, input.quantity, input.payMode) } });
    });
    try { const p = await this.payments.start({ orderId: order.id, orderNumber: order.number, amountSatang: order.amountSatang, method: input.method }); return { id: order.id, paymentId: p.id, checkoutUrl: p.checkoutUrl }; }
    catch (e) { await this.db.order.update({ where: { id: order.id }, data: { status: 'PAYMENT_FAILED' } }); throw e; }
  }

  /** ชนิดคำขอยึดขั้นของงานตอนยื่น ไม่ใช่ตอนทีมงานพิจารณา */
  async requestRefund(id: string, { cause, reason }: z.infer<typeof refundRequestInput>, user: Me) {
    await this.db.$transaction(async (tx) => {
      const o = await tx.order.findFirst({ where: { id, buyerId: user.id }, select: { campaignId: true } });
      if (!o) throw new ConflictException('คำสั่งซื้อนี้ขอคืนเงินไม่ได้');
      await lockCampaign(tx, o.campaignId);
      const { design } = await tx.campaign.findUniqueOrThrow({ where: { id: o.campaignId }, select: { design: { select: { status: true } } } });
      const refundKind = cause === 'PROBLEM' ? 'PROBLEM' : design.status === 'PREORDER' ? 'BEFORE_PRODUCTION' : 'AFTER_PRODUCTION';
      const { count } = await tx.order.updateMany({ where: { id, status: 'PAID', ...notRefunding }, data: { status: 'REFUND_REQUESTED', refundReason: reason, refundKind, refundRejection: null } });
      if (!count) throw new ConflictException('คำสั่งซื้อนี้ขอคืนเงินไม่ได้');
    });
  }
  async approveRefund(id: string, deductFee?: boolean) {
    const o = await this.db.order.findFirst({ where: { id, OR: refundQueue }, select: { refundKind: true, payment: { select: { refundSatang: true } } } });
    if (!o) throw new ConflictException('คำขอนี้พิจารณาไปแล้ว');
    // ตัดสินยอดคืนไปแล้วแต่ผู้ให้บริการคืนไม่สำเร็จ สั่งซ้ำด้วยยอดเดิม
    if (o.payment?.refundSatang != null) return this.payments.refund(id);
    if (o.refundKind === 'AFTER_PRODUCTION' && deductFee === undefined) throw new BadRequestException('เลือกว่าจะคืนเต็มหรือหักค่ารับชำระเงิน');
    await this.payments.refund(id, o.refundKind === 'BEFORE_PRODUCTION' || (o.refundKind === 'AFTER_PRODUCTION' && deductFee));
  }
  /** ไม่อนุมัติ: คำสั่งซื้อกลับเป็นชำระแล้ว ร้านจึงส่งของต่อได้ */
  async rejectRefund(id: string, reason: string) {
    const { count } = await this.db.order.updateMany({ where: { id, status: 'REFUND_REQUESTED', payment: { refundSatang: null } }, data: { status: 'PAID', refundRejection: reason } });
    if (!count) throw new ConflictException('คำขอนี้พิจารณาไปแล้ว');
  }
  /** ร้านใส่หรือแก้เลขพัสดุได้ระหว่างจัดส่ง เฉพาะงานของร้านตัวเอง */
  async ship(id: string, input: z.infer<typeof shipmentInput>, user: Me) {
    const o = await this.db.order.findFirst({ where: { id, campaign: { shop: { ownerId: user.id } } }, select: { campaignId: true } });
    if (!o) throw new NotFoundException('ไม่พบคำสั่งซื้อนี้ในงานของร้านคุณ');
    await this.db.$transaction(async (tx) => {
      await lockCampaign(tx, o.campaignId);
      const { count } = await tx.order.updateMany({ where: { id, status: 'PAID', ...notRefunding, campaign: { design: { status: 'SHIPPING' } } }, data: { ...input, shippedAt: new Date() } });
      if (!count) throw new ConflictException('ใส่เลขพัสดุได้เฉพาะคำสั่งซื้อที่ชำระแล้วและงานอยู่ในขั้นจัดส่ง');
    });
  }
  async all({ status, page: requested }: z.infer<typeof listOrdersQuery>): Promise<AdminOrders> {
    const groups = await this.db.order.groupBy({ by: ['status'], _count: true }), count = (s: string) => groups.find((g) => g.status === s)?._count ?? 0;
    const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, count(s)])) as AdminOrders['counts'], total = status ? counts[status] : groups.reduce((n, g) => n + g._count, 0);
    const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)), page = Math.min(requested, pages);
    const rows = await this.db.order.findMany({ where: { status }, orderBy: [{ createdAt: 'desc' }, { number: 'desc' }], skip: (page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE,
      include: { buyer: { select: { name: true } }, payment: { select: { status: true, refundSatang: true } }, campaign: { select: { shop: { select: { name: true } }, design: { select: { slug: true, name: true } } } } } });
    return { page, pages, total, counts, items: rows.map((o) => ({ id: o.id, number: o.number, status: o.status, quantity: o.quantity, size: o.size, variant: o.variant, payMode: o.payMode, amountSatang: o.amountSatang, createdAt: o.createdAt.toISOString(),
      buyer: o.buyer.name, shop: o.campaign.shop.name, design: o.campaign.design, refundReason: o.refundReason, refundRejection: o.refundRejection, refundSatang: o.payment?.status === 'REFUNDED' ? o.payment.refundSatang : null, shipment: shipmentOf(o) })) };
  }
  refundRequests() { return this.db.order.findMany({ where: { OR: refundQueue }, select: { id: true, number: true, quantity: true, size: true, amountSatang: true, refundReason: true, refundKind: true, payment: { select: { feeSatang: true, refundSatang: true, refundStatus: true } }, buyer: { select: { name: true } } }, orderBy: { createdAt: 'asc' } }); }
}

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Get() @Auth() list(@User() user: Me) { return this.orders.list(user); }
  @Get('all') @Auth('ADMIN') all(@Query(new ZodPipe(listOrdersQuery)) q: z.infer<typeof listOrdersQuery>) { return this.orders.all(q); }
  @Get('refund-requests') @Auth('ADMIN') refundRequests() { return this.orders.refundRequests(); }
  @Get(':id') @Auth() get(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.orders.get(id, user); }
  @Post() @Auth() create(@Body(new ZodPipe(createOrderInput)) b: z.infer<typeof createOrderInput>, @User() user: Me) { return this.orders.create(b, user); }
  @Post(':id/refund-request') @HttpCode(204) @Auth() requestRefund(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(refundRequestInput)) b: z.infer<typeof refundRequestInput>, @User() user: Me) { return this.orders.requestRefund(id, b, user); }
  @Put(':id/shipment') @HttpCode(204) @Auth('SHOP') ship(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(shipmentInput)) b: z.infer<typeof shipmentInput>, @User() user: Me) { return this.orders.ship(id, b, user); }
  @Post(':id/refund-reject') @HttpCode(204) @Auth('ADMIN') rejectRefund(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(rejectRefundInput)) b: z.infer<typeof rejectRefundInput>) { return this.orders.rejectRefund(id, b.reason); }
  @Post(':id/refund') @HttpCode(204) @Auth('ADMIN') refund(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(approveRefundInput)) b: z.infer<typeof approveRefundInput>) { return this.orders.approveRefund(id, b.deductFee); }
}
