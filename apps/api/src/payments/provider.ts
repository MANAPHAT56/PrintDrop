import { randomUUID } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';

export interface PaymentRequest { orderId: string; amountSatang: number; method: 'PROMPTPAY' | 'CARD' }
export interface PaymentEvent { providerRef: string; outcome: 'SUCCEEDED' | 'FAILED'; amountSatang: number }
/** ผู้ให้บริการจริง (Opn หรือ Stripe) ต้องทำ 3 อย่างนี้ refund ต้องเรียกซ้ำได้โดยไม่คืนเงินสองรอบ */
export interface PaymentProvider {
  readonly name: string;
  createPayment(request: PaymentRequest): Promise<{ providerRef: string }>;
  refund(providerRef: string, amountSatang: number): Promise<void>;
  /** ตรวจความถูกต้องของ webhook แล้วแปลงเป็นเหตุการณ์กลาง */
  handleWebhook(payload: unknown): Promise<PaymentEvent>;
}
export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock';
  async createPayment() { return { providerRef: `mock_${randomUUID()}` }; }
  async refund() {}
  async handleWebhook(payload: unknown) { return payload as PaymentEvent; }
}

/** ใช้เมื่อยังไม่ได้เชื่อมผู้ให้บริการจริง เพื่อไม่ให้รับพรีออเดอร์จริงโดยไม่ตั้งใจ */
export class DisabledPaymentProvider implements PaymentProvider {
  readonly name = 'disabled';
  private off(): never { throw new ServiceUnavailableException('ยังไม่เปิดรับชำระเงิน'); }
  async createPayment() { return this.off(); }
  async refund() { return this.off(); }
  async handleWebhook() { return this.off(); }
}
