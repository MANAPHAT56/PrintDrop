import { BadRequestException, Body, ConflictException, Controller, Get, Headers, HttpCode, Inject, Injectable, Logger, NotFoundException, Param, ParseUUIDPipe, Post, type RawBodyRequest, Req } from '@nestjs/common';
import { COUNTED_ORDER_STATUSES, type Me, mockPaymentInput, paymentFee, type PaymentMode } from '@printdrop/shared';
import type { Request } from 'express';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { PrismaService, type Tx } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { CONFIG, type Config } from '../config.js';
import { PAYMENT_PROVIDER, type PaymentEvent, type PaymentProvider, type PaymentRequest, type RefundEvent, type RefundOutcome } from './provider.js';

/** ล็อกแคมเปญ เพื่อไม่ให้การจ่ายเงินกับการปิดรับจองทำงานแทรกกัน */
export const lockCampaign = (tx: Tx, id: string) => tx.$queryRaw`SELECT id FROM "Campaign" WHERE id = ${id}::uuid FOR UPDATE`;
/** ไม่รวมรายการที่ตัดสินใจคืนเงินแล้ว ซึ่งอาจยังรอเงินถึงผู้ซื้ออยู่ */
export const notRefunding = { NOT: { payment: { refundSatang: { not: null } } } } as const;
/** ยอดที่ชำระแล้ว ไม่นับรายการที่จองยอดคืนไว้และกำลังคืนเงิน */
export const paidUnits = async (tx: Tx, campaignId: string) =>
  (await tx.order.aggregate({ where: { campaignId, status: { in: [...COUNTED_ORDER_STATUSES] }, ...notRefunding }, _sum: { quantity: true } }))._sum.quantity ?? 0;

@Injectable()
export class PaymentsService {
  private readonly log = new Logger(PaymentsService.name);
  constructor(private readonly db: PrismaService, @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider, @Inject(CONFIG) private readonly config: Config) {}

  async start(request: PaymentRequest) {
    const { providerRef, checkoutUrl } = await this.provider.createPayment(request), { orderId, amountSatang, method } = request;
    const { id } = await this.db.payment.create({ data: { orderId, amountSatang, method, provider: this.provider.name, providerRef }, select: { id: true } });
    return { id, checkoutUrl };
  }
  mode(): PaymentMode { return { provider: this.config.stripe ? 'stripe' : this.config.mockPayments ? 'mock' : 'disabled', live: this.config.stripe?.live ?? false }; }

  /** กลับไปจ่ายต่อในหน้าเดิมของผู้ให้บริการ */
  async resume(paymentId: string, user: Me) {
    const p = await this.db.payment.findFirst({ where: { id: paymentId, status: 'PENDING', provider: this.provider.name, order: { buyerId: user.id } } });
    if (!p) throw new NotFoundException('ไม่พบรายการที่รอชำระเงิน');
    const url = await this.provider.checkoutUrl(p.providerRef);
    if (!url) throw new ConflictException('ลิงก์ชำระเงินนี้ใช้ไม่ได้แล้ว ถ้าจ่ายแล้วให้รอผลสักครู่ ถ้ายังไม่จ่ายให้จองใหม่');
    return { url };
  }

  async webhook(rawBody: Buffer | undefined, signature: string | undefined) {
    if (!rawBody || !signature) throw new BadRequestException('webhook ไม่ถูกต้อง');
    const event = await this.provider.handleWebhook(rawBody, signature);
    if (!event) return;
    // บัญชี Stripe เดียวกันอาจมีรายการของระบบอื่น ตอบรับไปเพื่อไม่ให้ส่งซ้ำ
    if (!(await this.db.payment.count({ where: { providerRef: event.providerRef } }))) { this.log.warn(`ไม่พบรายการ ${event.providerRef} ในระบบ`); return; }
    await (event.kind === 'PAYMENT' ? this.apply(event) : this.applyRefund(event));
  }

  /** รับผลได้ซ้ำ: เปลี่ยนสถานะเฉพาะรายการที่ยังรออยู่ */
  async apply(event: PaymentEvent) {
    const refundOrder = await this.db.$transaction(async (tx) => {
      const p = await tx.payment.findUnique({ where: { providerRef: event.providerRef }, include: { order: true } });
      if (!p) throw new NotFoundException('ไม่พบรายการชำระเงิน');
      if (p.amountSatang !== event.amountSatang) throw new ConflictException('ยอดชำระไม่ตรงกับคำสั่งซื้อ');
      await lockCampaign(tx, p.order.campaignId);
      const { count } = await tx.payment.updateMany({ where: { id: p.id, status: 'PENDING' }, data: { status: event.outcome, feeSatang: event.outcome === 'SUCCEEDED' ? event.feeSatang : null } });
      if (!count) return null;
      if (event.outcome !== 'SUCCEEDED') { await tx.order.update({ where: { id: p.orderId }, data: { status: 'PAYMENT_FAILED' } }); return null; }
      const c = await tx.campaign.findUniqueOrThrow({ where: { id: p.order.campaignId }, include: { quote: { select: { maxQty: true } } } });
      const { maxQty } = c.quote, units = (await paidUnits(tx, c.id)) + p.order.quantity;
      await tx.order.update({ where: { id: p.orderId }, data: { status: 'PAID' } });
      if (c.closedAt || (maxQty !== null && units > maxQty)) {
        await tx.payment.update({ where: { id: p.id }, data: { refundSatang: p.amountSatang } });
        return p.orderId;
      }
      // ครบจำนวนที่ร้านรับได้ ปิดจองและเริ่มผลิตทันที เป้าไม่เกินจำนวนนี้เสมอ
      if (units === maxQty) {
        await tx.campaign.update({ where: { id: c.id }, data: { closedAt: new Date() } });
        await tx.design.update({ where: { id: c.designId }, data: { status: 'PRODUCTION' } });
      }
      return null;
    });
    // เงินเข้าหลังปิดรับจองหรือเกินจำนวนที่ร้านรับได้ ต้องคืนเต็มให้ผู้ซื้อ
    if (refundOrder) await this.refund(refundOrder);
  }

  async simulate(paymentId: string, outcome: 'SUCCEEDED' | 'FAILED', user: Me) {
    if (!this.config.mockPayments) throw new NotFoundException();
    const p = await this.db.payment.findFirst({ where: { id: paymentId, provider: 'mock', order: { buyerId: user.id } } });
    if (!p) throw new NotFoundException('ไม่พบรายการชำระเงิน');
    await this.apply({ kind: 'PAYMENT', providerRef: p.providerRef, outcome, amountSatang: p.amountSatang, feeSatang: paymentFee(p.amountSatang, p.method) });
  }

  /** คืนเต็มเป็นค่าเริ่มต้น หักค่ารับชำระเงินเฉพาะเมื่อผู้ซื้อเปลี่ยนใจ */
  async refund(orderId: string, deductFee = false) {
    const p = await this.db.payment.findUnique({ where: { orderId }, include: { order: true } });
    if (!p || p.status !== 'SUCCEEDED' || !(COUNTED_ORDER_STATUSES as readonly string[]).includes(p.order.status)) throw new ConflictException('คำสั่งซื้อนี้คืนเงินไม่ได้');
    if (p.refundStatus === 'PENDING') throw new ConflictException('กำลังคืนเงินรายการนี้อยู่');
    // จองยอดคืนก่อนสั่งคืนเงิน ครั้งต่อไปต้องใช้ยอดเดิม แม้มีคนสั่งพร้อมกันหรือครั้งก่อนล้มกลางทาง
    await this.db.payment.updateMany({ where: { id: p.id, refundSatang: null }, data: { refundSatang: p.amountSatang - (deductFee ? (p.feeSatang ?? 0) : 0) } });
    const { refundSatang } = await this.db.payment.findUniqueOrThrow({ where: { id: p.id }, select: { refundSatang: true } });
    // รายการจำลองไม่มีเงินจริงให้คืน แม้เปลี่ยนมาใช้ Stripe แล้ว
    await this.settleRefund(p, p.provider === 'mock' ? 'SUCCEEDED' : await this.provider.refund(p.providerRef, refundSatang!));
  }

  /** เปลี่ยนเฉพาะรายการที่ยังคืนไม่เสร็จ webhook อาจมาถึงก่อนคำตอบของคำสั่งคืนเงิน */
  private async settleRefund({ id, orderId }: { id: string; orderId: string }, outcome: RefundOutcome) {
    await this.db.$transaction(async (tx) => {
      const { count } = await tx.payment.updateMany({ where: { id, status: 'SUCCEEDED' }, data: outcome === 'SUCCEEDED' ? { status: 'REFUNDED', refundStatus: null } : { refundStatus: outcome } });
      if (count && outcome === 'SUCCEEDED') await tx.order.update({ where: { id: orderId }, data: { status: 'REFUNDED' } });
    });
    if (outcome === 'FAILED') this.log.error(`คืนเงินคำสั่งซื้อ ${orderId} ไม่สำเร็จ ทีมงานต้องจัดการต่อ`);
  }
  private async applyRefund(event: RefundEvent) {
    const p = await this.db.payment.findUniqueOrThrow({ where: { providerRef: event.providerRef } });
    // คืนเงินใน Stripe Dashboard เองโดยไม่ผ่านระบบ ห้ามเดาว่าคืนเพราะอะไร
    if (p.refundSatang !== event.amountSatang) { this.log.warn(`ยอดคืนใน Stripe ไม่ตรงกับระบบ ${event.providerRef}`); return; }
    await this.settleRefund(p, event.outcome);
  }
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}
  @Get('mode') mode() { return this.payments.mode(); }
  /** ไม่ต้อง login เชื่อจากลายเซ็นของผู้ให้บริการเท่านั้น */
  @Post('webhook') @HttpCode(204) webhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature?: string) { return this.payments.webhook(req.rawBody, signature); }
  @Post(':id/checkout') @HttpCode(200) @Auth() resume(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.payments.resume(id, user); }
  @Post(':id/simulate') @HttpCode(204) @Auth() simulate(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(mockPaymentInput)) b: z.infer<typeof mockPaymentInput>, @User() user: Me) { return this.payments.simulate(id, b.outcome, user); }
}
