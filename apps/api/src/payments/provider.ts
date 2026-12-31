import { randomUUID } from 'node:crypto';
import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';

export interface PaymentRequest { orderId: string; orderNumber: number; amountSatang: number; method: 'PROMPTPAY' | 'CARD' }
/** PENDING คือสั่งคืนแล้วแต่เงินยังไม่ถึงผู้ซื้อ ผลสุดท้ายมาทาง webhook */
export type RefundOutcome = 'SUCCEEDED' | 'PENDING' | 'FAILED';
/** feeSatang คือค่ารับชำระเงินที่หักจริง ค่าว่างคือยังไม่รู้ยอด ต้องคืนเต็มถ้ามีการคืนเงิน */
export interface PaymentEvent { kind: 'PAYMENT'; providerRef: string; outcome: 'SUCCEEDED' | 'FAILED'; amountSatang: number; feeSatang: number | null }
export interface RefundEvent { kind: 'REFUND'; providerRef: string; outcome: RefundOutcome; amountSatang: number }
export interface PaymentProvider {
  readonly name: string;
  /** checkoutUrl คือหน้าจ่ายเงินของผู้ให้บริการ ค่าว่างคือไม่มี */
  createPayment(request: PaymentRequest): Promise<{ providerRef: string; checkoutUrl: string | null }>;
  /** ลิงก์เดิมของรายการที่ยังจ่ายได้ ค่าว่างคือหมดเวลาหรือจ่ายไปแล้ว */
  checkoutUrl(providerRef: string): Promise<string | null>;
  /** ต้องคืนบางส่วนได้ และเรียกซ้ำได้โดยไม่คืนเงินสองรอบ */
  refund(providerRef: string, amountSatang: number): Promise<RefundOutcome>;
  /** ตรวจลายเซ็นของ webhook แล้วแปลงเป็นเหตุการณ์กลาง ค่าว่างคือเหตุการณ์ที่ไม่เกี่ยวกับเรา */
  handleWebhook(rawBody: Buffer, signature: string): Promise<PaymentEvent | RefundEvent | null>;
}
export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock';
  async createPayment() { return { providerRef: `mock_${randomUUID()}`, checkoutUrl: null }; }
  async checkoutUrl() { return null; }
  async refund() { return 'SUCCEEDED' as const; }
  async handleWebhook(): Promise<never> { throw new NotFoundException(); }
}

/** ใช้เมื่อยังไม่ได้เชื่อมผู้ให้บริการจริง เพื่อไม่ให้รับพรีออเดอร์จริงโดยไม่ตั้งใจ */
export class DisabledPaymentProvider implements PaymentProvider {
  readonly name = 'disabled';
  private off(): never { throw new ServiceUnavailableException('ยังไม่เปิดรับชำระเงิน'); }
  async createPayment() { return this.off(); }
  async checkoutUrl() { return this.off(); }
  async refund() { return this.off(); }
  async handleWebhook(): Promise<never> { throw new NotFoundException(); }
}
