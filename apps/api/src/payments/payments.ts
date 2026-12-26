import { Body, ConflictException, Controller, HttpCode, Inject, Injectable, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { COUNTED_ORDER_STATUSES, type Me, mockPaymentInput } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { PrismaService, type Tx } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { CONFIG, type Config } from '../config.js';
import { PAYMENT_PROVIDER, type PaymentEvent, type PaymentProvider, type PaymentRequest } from './provider.js';

/** ล็อกแคมเปญ เพื่อไม่ให้การจ่ายเงินกับการปิดรับจองทำงานแทรกกัน */
export const lockCampaign = (tx: Tx, id: string) => tx.$queryRaw`SELECT id FROM "Campaign" WHERE id = ${id}::uuid FOR UPDATE`;

@Injectable()
export class PaymentsService {
  constructor(private readonly db: PrismaService, @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider, @Inject(CONFIG) private readonly config: Config) {}

  async start(request: PaymentRequest) {
    const { providerRef } = await this.provider.createPayment(request);
    return this.db.payment.create({ data: { ...request, provider: this.provider.name, providerRef }, select: { id: true } });
  }

  /** รับผลได้ซ้ำ: เปลี่ยนสถานะเฉพาะรายการที่ยังรออยู่ */
  async apply(event: PaymentEvent) {
    const refundOrder = await this.db.$transaction(async (tx) => {
      const p = await tx.payment.findUnique({ where: { providerRef: event.providerRef }, include: { order: true } });
      if (!p) throw new NotFoundException('ไม่พบรายการชำระเงิน');
      if (p.amountSatang !== event.amountSatang) throw new ConflictException('ยอดชำระไม่ตรงกับคำสั่งซื้อ');
      await lockCampaign(tx, p.order.campaignId);
      const { count } = await tx.payment.updateMany({ where: { id: p.id, status: 'PENDING' }, data: { status: event.outcome } });
      if (!count) return null;
      await tx.order.update({ where: { id: p.orderId }, data: { status: event.outcome === 'SUCCEEDED' ? 'PAID' : 'PAYMENT_FAILED' } });
      const campaign = await tx.campaign.findUniqueOrThrow({ where: { id: p.order.campaignId } });
      return event.outcome === 'SUCCEEDED' && campaign.closedAt ? p.orderId : null;
    });
    // เงินเข้าหลังปิดรับจองแล้ว ต้องคืนให้ผู้ซื้อ
    if (refundOrder) await this.refund(refundOrder);
  }

  async simulate(paymentId: string, outcome: 'SUCCEEDED' | 'FAILED', user: Me) {
    if (!this.config.mockPayments) throw new NotFoundException();
    const p = await this.db.payment.findFirst({ where: { id: paymentId, provider: 'mock', order: { buyerId: user.id } } });
    if (!p) throw new NotFoundException('ไม่พบรายการชำระเงิน');
    await this.apply(await this.provider.handleWebhook({ providerRef: p.providerRef, outcome, amountSatang: p.amountSatang }));
  }

  async refund(orderId: string) {
    const p = await this.db.payment.findUnique({ where: { orderId }, include: { order: true } });
    if (!p || p.status !== 'SUCCEEDED' || !(COUNTED_ORDER_STATUSES as readonly string[]).includes(p.order.status)) throw new ConflictException('คำสั่งซื้อนี้คืนเงินไม่ได้');
    await this.provider.refund(p.providerRef, p.amountSatang);
    await this.db.$transaction([
      this.db.payment.update({ where: { id: p.id }, data: { status: 'REFUNDED' } }),
      this.db.order.update({ where: { id: orderId }, data: { status: 'REFUNDED' } }),
    ]);
  }
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}
  @Post(':id/simulate') @HttpCode(204) @Auth() simulate(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(mockPaymentInput)) b: z.infer<typeof mockPaymentInput>, @User() user: Me) { return this.payments.simulate(id, b.outcome, user); }
}
