import 'server-only';
import type { PaymentMode } from '@printdrop/shared';

const base = process.env.API_URL ?? 'http://127.0.0.1:4000', MAX_WEBHOOK = 90_000;

/** ข้อความบอกว่าตัดเงินจริงไหม ต้องมาจาก API เพื่อไม่ให้บอกผิดเมื่อเปลี่ยนการตั้งค่า */
export async function paymentNote() {
  try {
    const r = await fetch(`${base}/payments/mode`, { next: { revalidate: 30 } }); if (!r.ok) return null;
    const m = await r.json() as PaymentMode;
    if (m.provider === 'stripe') return m.live ? 'ชำระเงินผ่าน Stripe' : 'โหมดทดสอบของ Stripe ไม่มีการตัดเงินจริง';
    return m.provider === 'mock' ? 'การชำระเงินเป็นแบบจำลอง ไม่มีการตัดเงินจริง' : 'ยังไม่เปิดรับชำระเงิน';
  } catch { return null; }
}

/** ส่งเนื้อหาดิบต่อโดยไม่แก้ เพราะ API ตรวจลายเซ็นจากทุกตัวอักษร */
export async function forwardStripeWebhook(request: Request) {
  const signature = request.headers.get('stripe-signature');
  if (!signature || Number(request.headers.get('content-length')) > MAX_WEBHOOK) return new Response(null, { status: 400 });
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_WEBHOOK) return new Response(null, { status: 413 });
  try {
    const r = await fetch(`${base}/payments/webhook`, { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json', 'stripe-signature': signature }, body });
    return new Response(null, { status: r.status });
  } catch { return new Response(null, { status: 502 }); }
}
