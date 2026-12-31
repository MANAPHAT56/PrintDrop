import { createHmac, timingSafeEqual } from 'node:crypto';
import { BadRequestException, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { StripeConfig } from '../config.js';
import type { PaymentEvent, PaymentProvider, PaymentRequest, RefundEvent, RefundOutcome } from './provider.js';

/** ล็อกเวอร์ชันไว้ ผลลัพธ์จึงไม่เปลี่ยนตามค่าในบัญชี Stripe */
const API_VERSION = '2026-12-16.endive';
/** Stripe ให้ตั้งเวลาหมดอายุได้ต่ำสุด 30 นาที เผื่อเวลาส่งคำสั่งอีก 1 นาที */
const EXPIRES_SECONDS = 31 * 60;
const SIGNATURE_AGE_SECONDS = 300, TIMEOUT_MS = 15_000;

/** เฉพาะช่องที่ใช้ */
interface Session { id: string; url: string | null; mode: string; status: string | null; payment_status: string; currency: string | null; amount_total: number | null; payment_intent: string | { id: string; latest_charge: { balance_transaction: { currency: string; fee: number } | null } | null } | null }
interface Refund { amount: number; status: string | null; payment_intent: string | null }
interface List<T> { data: T[] }
type Form = Record<string, string | number | boolean>;

const idOf = (v: Session['payment_intent']) => (typeof v === 'string' ? v : (v?.id ?? null));
const outcomeOf = (status: string | null): RefundOutcome => (status === 'succeeded' ? 'SUCCEEDED' : status === 'failed' || status === 'canceled' ? 'FAILED' : 'PENDING');
/** ผลรวมของการคืนเงินยอดนี้ มีรายการที่สำเร็จหรือยังรออยู่ถือว่าไม่ต้องสั่งใหม่ */
const summary = (refunds: Refund[]): RefundOutcome => {
  const all = refunds.map((r) => outcomeOf(r.status));
  return all.includes('SUCCEEDED') ? 'SUCCEEDED' : all.includes('PENDING') ? 'PENDING' : 'FAILED';
};

/** ตรวจตามคู่มือ https://docs.stripe.com/webhooks ลายเซ็นมีได้หลายค่าระหว่างเปลี่ยน secret */
export function verifySignature(rawBody: Buffer, header: string, secret: string, now = Date.now()) {
  const parts = header.split(',').map((x) => x.trim().split('=', 2)), time = parts.find(([k]) => k === 't')?.[1] ?? '';
  const expected = createHmac('sha256', secret).update(`${time}.`).update(rawBody).digest();
  const match = parts.some(([k, v]) => { const given = Buffer.from(k === 'v1' ? (v ?? '') : '', 'hex'); return given.length === expected.length && timingSafeEqual(given, expected); });
  return match && /^\d+$/.test(time) && Math.abs(now / 1000 - Number(time)) <= SIGNATURE_AGE_SECONDS;
}

/** ผู้ซื้อจ่ายบนหน้าของ Stripe (Checkout) เลขบัตรจึงไม่ผ่านระบบเรา providerRef คือ id ของ Checkout Session */
export class StripePaymentProvider implements PaymentProvider {
  readonly name = 'stripe';
  private readonly log = new Logger('Stripe');
  constructor(private readonly config: StripeConfig) {}

  /** ข้อความจาก Stripe เก็บไว้ใน log ผู้ใช้เห็นข้อความกลางเท่านั้น POST ต้องมี key กันทำซ้ำ จึงลองใหม่ได้ */
  private async call<T>(path: string, post?: { form: Form; key: string }): Promise<T> {
    const send = () => fetch(`${this.config.apiBase}/v1/${path}`, {
      method: post ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { authorization: `Bearer ${this.config.secretKey}`, 'stripe-version': API_VERSION, ...(post && { 'idempotency-key': post.key }) },
      body: post && new URLSearchParams(Object.entries(post.form).map(([k, v]) => [k, String(v)])),
    });
    let problem = '';
    for (let i = 0; i < 2; i++) {
      try {
        const r = await send(), data = await r.json() as T & { error?: { type?: string; code?: string; message?: string } };
        if (r.ok) return data;
        problem = `${r.status} ${data.error?.type ?? ''} ${data.error?.code ?? ''} ${data.error?.message ?? ''} (${r.headers.get('request-id') ?? 'ไม่มี request id'})`;
        if (r.status < 500 && r.status !== 409 && r.status !== 429) break;
      } catch (e) { problem = String(e); }
    }
    this.log.error(`${post ? 'POST' : 'GET'} ${path.split('?')[0]}: ${problem}`);
    throw new ServiceUnavailableException('ระบบชำระเงินขัดข้อง ลองใหม่อีกครั้ง');
  }
  private session(id: string, expand = '') { return this.call<Session>(`checkout/sessions/${encodeURIComponent(id)}${expand}`); }
  private async refunds(intent: string) { return (await this.call<List<Refund>>(`refunds?limit=100&payment_intent=${encodeURIComponent(intent)}`)).data; }

  async createPayment(r: PaymentRequest) {
    const back = `${this.config.siteUrl}/orders/${r.orderId}`;
    const s = await this.call<Session>('checkout/sessions', { key: `order_${r.orderId}`, form: {
      mode: 'payment', locale: 'th', 'payment_method_types[0]': r.method === 'CARD' ? 'card' : 'promptpay',
      'line_items[0][quantity]': 1, 'line_items[0][price_data][currency]': 'thb', 'line_items[0][price_data][unit_amount]': r.amountSatang,
      'line_items[0][price_data][product_data][name]': `PrintDrop คำสั่งซื้อ PD-${r.orderNumber}`,
      // ล็อกเป็นเงินบาท ยอดจึงตรงกับคำสั่งซื้อเสมอ
      'adaptive_pricing[enabled]': false,
      client_reference_id: r.orderId, 'payment_intent_data[metadata][orderId]': r.orderId,
      expires_at: Math.floor(Date.now() / 1000) + EXPIRES_SECONDS, success_url: `${back}?paid=1`, cancel_url: back,
    } });
    return { providerRef: s.id, checkoutUrl: s.url };
  }

  async checkoutUrl(providerRef: string) {
    const s = await this.session(providerRef);
    return s.status === 'open' ? s.url : null;
  }

  /** ดูรายการคืนเงินเดิมก่อนเสมอ เพราะ key กันทำซ้ำของ Stripe มีอายุจำกัด */
  async refund(providerRef: string, amountSatang: number) {
    const intent = idOf((await this.session(providerRef)).payment_intent);
    if (!intent) throw new ServiceUnavailableException('ไม่พบรายการชำระเงินใน Stripe');
    const all = await this.refunds(intent), before = summary(all.filter((x) => x.amount === amountSatang));
    if (before !== 'FAILED') return before;
    // Stripe จำคำตอบที่ผิดพลาดตาม key ด้วย เช่นยอดเงินในบัญชีไม่พอ จึงเปลี่ยน key ทุกชั่วโมงเพื่อให้ลองใหม่ได้
    const key = `refund_${providerRef}_${amountSatang}_${all.length}_${Math.floor(Date.now() / 3_600_000)}`;
    return outcomeOf((await this.call<Refund>('refunds', { key, form: { payment_intent: intent, amount: amountSatang, reason: 'requested_by_customer' } })).status);
  }

  async handleWebhook(rawBody: Buffer, signature: string): Promise<PaymentEvent | RefundEvent | null> {
    if (!verifySignature(rawBody, signature, this.config.webhookSecret)) throw new BadRequestException('ลายเซ็น webhook ไม่ถูกต้อง');
    const { type, data: { object } } = JSON.parse(rawBody.toString('utf8')) as { type: string; data: { object: { id: string } & Refund } };
    // ถามสถานะล่าสุดจาก Stripe ทุกครั้ง เพราะเหตุการณ์อาจมาช้า ซ้ำ หรือสลับลำดับ
    switch (type) {
      case 'checkout.session.completed': case 'checkout.session.async_payment_succeeded': case 'checkout.session.expired': return this.payment(object.id, false);
      case 'checkout.session.async_payment_failed': return this.payment(object.id, true);
      case 'refund.created': case 'refund.updated': case 'refund.failed': return object.payment_intent ? this.refundEvent(object.payment_intent, object.amount) : null;
      default: return null;
    }
  }

  private async payment(id: string, failed: boolean): Promise<PaymentEvent | null> {
    const s = await this.session(id, '?expand[]=payment_intent.latest_charge.balance_transaction');
    if (s.mode !== 'payment' || s.currency !== 'thb' || s.amount_total === null) return null;
    const event = { kind: 'PAYMENT' as const, providerRef: s.id, amountSatang: s.amount_total };
    if (s.payment_status !== 'paid') return failed || s.status === 'expired' ? { ...event, outcome: 'FAILED', feeSatang: null } : null;
    const balance = typeof s.payment_intent === 'string' ? null : s.payment_intent?.latest_charge?.balance_transaction;
    return { ...event, outcome: 'SUCCEEDED', feeSatang: balance?.currency === 'thb' ? balance.fee : null };
  }

  private async refundEvent(intent: string, amountSatang: number): Promise<RefundEvent | null> {
    const [sessions, refunds] = await Promise.all([this.call<List<Session>>(`checkout/sessions?limit=1&payment_intent=${encodeURIComponent(intent)}`), this.refunds(intent)]);
    const s = sessions.data[0];
    return s ? { kind: 'REFUND', providerRef: s.id, amountSatang, outcome: summary(refunds.filter((x) => x.amount === amountSatang)) } : null;
  }
}
