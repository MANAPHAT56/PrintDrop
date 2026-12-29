import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { type AdminOrders, createOrderInput, listOrdersQuery, type Me, needsSize, ORDER_STATUSES, orderAmount, type OrderView, refundRequestInput, type Shipment, shipmentInput } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { DesignsService, variantList } from '../designs/designs.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { lockCampaign, PaymentsService } from '../payments/payments.js';

const include = { payment: true, review: { select: { id: true } }, campaign: { include: { design: { include: { variants: variantList } } } } } satisfies Prisma.OrderInclude;

const ADMIN_PAGE_SIZE = 20;
export const shipmentOf = (o: { carrier: string | null; trackingNumber: string | null; shippedAt: Date | null }): Shipment | null =>
  o.carrier && o.trackingNumber && o.shippedAt ? { carrier: o.carrier, trackingNumber: o.trackingNumber, shippedAt: o.shippedAt.toISOString() } : null;

@Injectable()
export class OrdersService {
  constructor(private readonly db: PrismaService, private readonly payments: PaymentsService, private readonly designs: DesignsService) {}

  private async views(rows: Prisma.OrderGetPayload<{ include: typeof include }>[]): Promise<OrderView[]> {
    const paid = await this.designs.paidUnits(rows.map((r) => r.campaignId));
    return rows.map((o) => ({
      id: o.id, number: o.number, status: o.status, quantity: o.quantity, size: o.size, variant: o.variant, payMode: o.payMode, amountSatang: o.amountSatang, refundReason: o.refundReason, refundRejection: o.refundRejection, reviewed: !!o.review, createdAt: o.createdAt.toISOString(),
      design: { slug: o.campaign.design.slug, name: o.campaign.design.name, imageUrl: o.campaign.design.variants.find((v) => v.name === o.variant)?.imageUrl ?? o.campaign.design.imageUrl, status: o.campaign.design.status },
      campaign: { goal: o.campaign.goal, paid: paid.get(o.campaignId) ?? 0 },
      payment: o.payment && { id: o.payment.id, status: o.payment.status, simulated: o.payment.provider === 'mock' },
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
      const c = await tx.campaign.findUnique({ where: { id: input.campaignId }, include: { design: { include: { variants: true } }, shop: { select: { ownerId: true } } } });
      if (!c) throw new NotFoundException('ไม่พบแคมเปญนี้');
      if (c.design.designerId === user.id) throw new ForbiddenException('จองผลงานของตัวเองไม่ได้');
      if (c.shop.ownerId === user.id) throw new ForbiddenException('จองงานที่ร้านของตัวเองผลิตไม่ได้');
      if (c.closedAt || c.closesAt <= new Date() || c.design.status !== 'PREORDER') throw new ConflictException('แคมเปญนี้ปิดรับจองแล้ว');
      if (needsSize(c.design.category) && !(input.size && c.design.sizes.includes(input.size))) throw new BadRequestException('เลือกไซซ์ที่เปิดขาย');
      const { variants } = c.design;
      if (variants.length && !variants.some((v) => v.name === input.variant)) throw new BadRequestException('เลือกรูปแบบที่เปิดขาย');
      return tx.order.create({ data: { campaignId: c.id, buyerId: user.id, quantity: input.quantity, size: needsSize(c.design.category) ? input.size : null, variant: variants.length ? input.variant : null, payMode: input.payMode, address: input.address, amountSatang: orderAmount(c.priceSatang, input.quantity, input.payMode) } });
    });
    try { return { id: order.id, paymentId: (await this.payments.start({ orderId: order.id, amountSatang: order.amountSatang, method: input.method })).id }; }
    catch (e) { await this.db.order.update({ where: { id: order.id }, data: { status: 'PAYMENT_FAILED' } }); throw e; }
  }

  async requestRefund(id: string, reason: string, user: Me) {
    const { count } = await this.db.order.updateMany({ where: { id, buyerId: user.id, status: 'PAID' }, data: { status: 'REFUND_REQUESTED', refundReason: reason, refundRejection: null } });
    if (!count) throw new ConflictException('คำสั่งซื้อนี้ขอคืนเงินไม่ได้');
  }
  /** ไม่อนุมัติ: คำสั่งซื้อกลับเป็นชำระแล้ว ร้านจึงส่งของต่อได้ */
  async rejectRefund(id: string, reason: string) {
    const { count } = await this.db.order.updateMany({ where: { id, status: 'REFUND_REQUESTED' }, data: { status: 'PAID', refundRejection: reason } });
    if (!count) throw new ConflictException('คำขอนี้พิจารณาไปแล้ว');
  }
  /** ร้านใส่หรือแก้เลขพัสดุได้ระหว่างจัดส่ง เฉพาะงานของร้านตัวเอง */
  async ship(id: string, input: z.infer<typeof shipmentInput>, user: Me) {
    const o = await this.db.order.findFirst({ where: { id, campaign: { shop: { ownerId: user.id } } }, select: { campaignId: true } });
    if (!o) throw new NotFoundException('ไม่พบคำสั่งซื้อนี้ในงานของร้านคุณ');
    await this.db.$transaction(async (tx) => {
      await lockCampaign(tx, o.campaignId);
      const { count } = await tx.order.updateMany({ where: { id, status: 'PAID', campaign: { design: { status: 'SHIPPING' } } }, data: { ...input, shippedAt: new Date() } });
      if (!count) throw new ConflictException('ใส่เลขพัสดุได้เฉพาะคำสั่งซื้อที่ชำระแล้วและงานอยู่ในขั้นจัดส่ง');
    });
  }
  async all({ status, page: requested }: z.infer<typeof listOrdersQuery>): Promise<AdminOrders> {
    const groups = await this.db.order.groupBy({ by: ['status'], _count: true }), count = (s: string) => groups.find((g) => g.status === s)?._count ?? 0;
    const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, count(s)])) as AdminOrders['counts'], total = status ? counts[status] : groups.reduce((n, g) => n + g._count, 0);
    const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)), page = Math.min(requested, pages);
    const rows = await this.db.order.findMany({ where: { status }, orderBy: [{ createdAt: 'desc' }, { number: 'desc' }], skip: (page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE,
      include: { buyer: { select: { name: true } }, campaign: { select: { shop: { select: { name: true } }, design: { select: { slug: true, name: true } } } } } });
    return { page, pages, total, counts, items: rows.map((o) => ({ id: o.id, number: o.number, status: o.status, quantity: o.quantity, size: o.size, variant: o.variant, payMode: o.payMode, amountSatang: o.amountSatang, createdAt: o.createdAt.toISOString(),
      buyer: o.buyer.name, shop: o.campaign.shop.name, design: o.campaign.design, refundReason: o.refundReason, refundRejection: o.refundRejection, shipment: shipmentOf(o) })) };
  }
  refundRequests() { return this.db.order.findMany({ where: { status: 'REFUND_REQUESTED' }, select: { id: true, number: true, quantity: true, size: true, amountSatang: true, refundReason: true, buyer: { select: { name: true } } }, orderBy: { createdAt: 'asc' } }); }
}

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService, private readonly payments: PaymentsService) {}
  @Get() @Auth() list(@User() user: Me) { return this.orders.list(user); }
  @Get('all') @Auth('ADMIN') all(@Query(new ZodPipe(listOrdersQuery)) q: z.infer<typeof listOrdersQuery>) { return this.orders.all(q); }
  @Get('refund-requests') @Auth('ADMIN') refundRequests() { return this.orders.refundRequests(); }
  @Get(':id') @Auth() get(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.orders.get(id, user); }
  @Post() @Auth() create(@Body(new ZodPipe(createOrderInput)) b: z.infer<typeof createOrderInput>, @User() user: Me) { return this.orders.create(b, user); }
  @Post(':id/refund-request') @HttpCode(204) @Auth() requestRefund(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(refundRequestInput)) b: z.infer<typeof refundRequestInput>, @User() user: Me) { return this.orders.requestRefund(id, b.reason, user); }
  @Put(':id/shipment') @HttpCode(204) @Auth('SHOP') ship(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(shipmentInput)) b: z.infer<typeof shipmentInput>, @User() user: Me) { return this.orders.ship(id, b, user); }
  @Post(':id/refund-reject') @HttpCode(204) @Auth('ADMIN') rejectRefund(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(refundRequestInput)) b: z.infer<typeof refundRequestInput>) { return this.orders.rejectRefund(id, b.reason); }
  @Post(':id/refund') @HttpCode(204) @Auth('ADMIN') refund(@Param('id', ParseUUIDPipe) id: string) { return this.payments.refund(id); }
}
