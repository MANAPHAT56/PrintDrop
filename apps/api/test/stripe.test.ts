import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

import { loadConfig } from '../src/config.js';
import { verifySignature } from '../src/payments/stripe.js';
import { DEMO, demoId } from '../src/seed.js';
import { start } from './harness.js';

// ค่าปลอมสำหรับ test ไม่ใช่ key ของใคร
const SECRET = 'whsec_unit', KEY = 'sk_test_unit', env = { ENABLE_MOCK_PAYMENTS: 'false', STRIPE_SECRET_KEY: KEY, STRIPE_WEBHOOK_SECRET: SECRET, SITE_URL: 'http://localhost:3100/' };
interface FakeRefund { id: string; amount: number; status: string; payment_intent: string }
interface FakeSession { id: string; form: URLSearchParams; status: string; payment_status: string }

/** Stripe จำลองในเครื่อง ไม่เรียกอินเทอร์เน็ต */
const sessions = new Map<string, FakeSession>(), refunds: FakeRefund[] = [], seen: { path: string; key?: string; auth?: string; version?: string }[] = [];
let nextRefund = 'succeeded', failNext = 0;
const FEE = 2304;
const view = (s: FakeSession, full = false) => ({ id: s.id, url: s.status === 'open' ? `https://checkout.stripe.test/${s.id}` : null, mode: 'payment', status: s.status, payment_status: s.payment_status, currency: 'thb', amount_total: Number(s.form.get('line_items[0][price_data][unit_amount]')),
  payment_intent: s.payment_status !== 'paid' ? null : full ? { id: `pi_${s.id}`, latest_charge: { balance_transaction: { currency: 'thb', fee: FEE } } } : `pi_${s.id}` });
const fake = createServer(async (req, res) => {
  const url = new URL(req.url!, 'http://x'), chunks: Buffer[] = []; for await (const c of req) chunks.push(c as Buffer);
  const form = new URLSearchParams(Buffer.concat(chunks).toString()), send = (status: number, body: unknown) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  seen.push({ path: `${req.method} ${url.pathname}`, key: req.headers['idempotency-key'] as string, auth: req.headers.authorization, version: req.headers['stripe-version'] as string });
  if (failNext > 0) { failNext--; return send(500, { error: { type: 'api_error', message: 'boom' } }); }
  const intent = url.searchParams.get('payment_intent'), one = /^\/v1\/checkout\/sessions\/(.+)$/.exec(url.pathname)?.[1];
  if (req.method === 'POST' && url.pathname === '/v1/checkout/sessions') { const s = { id: `cs_test_${sessions.size + 1}`, form, status: 'open', payment_status: 'unpaid' }; sessions.set(s.id, s); return send(200, view(s)); }
  if (req.method === 'POST' && url.pathname === '/v1/refunds') { const r = { id: `re_${refunds.length + 1}`, amount: Number(form.get('amount')), status: nextRefund, payment_intent: form.get('payment_intent')! }; refunds.push(r); return send(200, r); }
  if (url.pathname === '/v1/refunds') return send(200, { data: refunds.filter((r) => r.payment_intent === intent) });
  if (url.pathname === '/v1/checkout/sessions') return send(200, { data: [...sessions.values()].filter((s) => `pi_${s.id}` === intent).map((s) => view(s)) });
  if (one && sessions.has(one)) return send(200, view(sessions.get(one)!, url.searchParams.has('expand[]')));
  return send(404, { error: { type: 'invalid_request_error', message: 'no such' } });
});

let t: Awaited<ReturnType<typeof start>>;
before(async () => { await new Promise<void>((ok) => fake.listen(0, '127.0.0.1', ok)); t = await start(5447, env, `http://127.0.0.1:${(fake.address() as AddressInfo).port}`); });
after(async () => { await t?.stop(); fake.close(); });

const sign = (body: string, secret = SECRET, time = Math.floor(Date.now() / 1000)) => `t=${time},v1=${createHmac('sha256', secret).update(`${time}.${body}`).digest('hex')}`;
async function hook(type: string, object: unknown, signature?: string) {
  const body = JSON.stringify({ id: 'evt_1', object: 'event', type, data: { object } }, null, 2);
  return (await fetch(`${t.base}/payments/webhook`, { method: 'POST', headers: { 'content-type': 'application/json', 'stripe-signature': signature ?? sign(body) }, body })).status;
}
const campaign = () => t.db.campaign.findFirstOrThrow({ where: { closedAt: null, design: { status: 'PREORDER', sizes: { isEmpty: true }, variants: { none: {} } } }, include: { design: true, quote: true } });
async function book(as: string, campaignId: string) {
  const r = await t.call(as, 'POST', '/orders', { campaignId, quantity: 1, payMode: 'FULL', method: 'PROMPTPAY', address: 'ทดสอบ 0800000000' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return { ...r.body, session: [...sessions.values()].at(-1)! } as { id: string; paymentId: string; checkoutUrl: string; session: FakeSession };
}
const settle = async (o: { session: FakeSession }) => { Object.assign(o.session, { status: 'complete', payment_status: 'paid' }); return hook('checkout.session.completed', { id: o.session.id }); };
const see = async (as: string, id: string) => (await t.call(as, 'GET', `/orders/${id}`)).body;

test('ตั้งค่า Stripe ไม่ครบหรือไม่ปลอดภัย ระบบไม่ยอมเปิด', () => {
  const base = { DATABASE_URL: 'x', SUPABASE_URL: 'https://a.supabase.co', ...env }, live = 'sk_live_unit';
  assert.equal(loadConfig(base).stripe?.live, false);
  assert.equal(loadConfig(base).stripe?.apiBase, 'https://api.stripe.com');
  assert.equal(loadConfig({ ...base, STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '' }).stripe, null);
  for (const bad of [{ STRIPE_SECRET_KEY: '' }, { STRIPE_SECRET_KEY: 'pk_test_unit' }, { STRIPE_WEBHOOK_SECRET: '' }, { SITE_URL: '' }, { ENABLE_MOCK_PAYMENTS: 'true' }, { STRIPE_SECRET_KEY: live },
    { STRIPE_SECRET_KEY: live, SITE_URL: 'https://a.test', ENABLE_DEV_AUTH: 'true', DEV_JWT_SECRET: 'x'.repeat(32) }, { NODE_ENV: 'production', SUPABASE_URL: 'https://a.supabase.co', SITE_URL: 'https://a.test' }]) assert.throws(() => loadConfig({ ...base, ...bad }), JSON.stringify(bad));
  assert.equal(loadConfig({ ...base, NODE_ENV: 'production', SUPABASE_URL: 'https://a.supabase.co', SITE_URL: 'https://a.test', STRIPE_SECRET_KEY: live }).stripe?.live, true);
});

test('ลายเซ็น webhook: รับหลายค่า ไม่รับของปลอม ของเก่า หรือเนื้อหาที่ถูกแก้', async () => {
  const raw = Buffer.from('{"a": 1}'), good = sign('{"a": 1}');
  assert.equal(verifySignature(raw, good, SECRET), true);
  assert.equal(verifySignature(raw, good.replace('v1=', `v1=${'0'.repeat(64)},v1=`), SECRET), true, 'ระหว่างเปลี่ยน secret มีสองลายเซ็น');
  for (const bad of ['', 't=1', 'v1=', good.replace('v1', 'v0'), sign('{"a": 1}', 'whsec_other'), sign('{"a": 1}', SECRET, Math.floor(Date.now() / 1000) - 301)]) assert.equal(verifySignature(raw, bad, SECRET), false, bad);
  assert.equal(verifySignature(Buffer.from('{"a":1}'), good, SECRET), false);
  assert.equal(await hook('checkout.session.completed', { id: 'cs_x' }, 't=1,v1=00'), 400);
  assert.equal(await hook('customer.created', { id: 'cus_1' }), 204, 'เหตุการณ์ที่ไม่เกี่ยวตอบรับเฉย ๆ');
  assert.equal((await t.call(null, 'POST', '/payments/webhook', {})).status, 400);
});

test('จองแล้วไปจ่ายที่ Stripe: นับยอดเมื่อ webhook ยืนยันเท่านั้น', async () => {
  assert.deepEqual((await t.call(null, 'GET', '/payments/mode')).body, { provider: 'stripe', live: false });
  const c = await campaign(), o = await book(DEMO.ploy, c.id), f = o.session.form;
  assert.equal(o.checkoutUrl, `https://checkout.stripe.test/${o.session.id}`);
  assert.deepEqual([f.get('payment_method_types[0]'), f.get('line_items[0][price_data][currency]'), Number(f.get('line_items[0][price_data][unit_amount]')), f.get('client_reference_id'), f.get('success_url')], ['promptpay', 'thb', c.priceSatang, o.id, `http://localhost:3100/orders/${o.id}?paid=1`]);
  assert.ok(Number(f.get('expires_at')) - Date.now() / 1000 > 1800, 'Stripe รับต่ำสุด 30 นาที');
  const sent = seen.find((x) => x.path === 'POST /v1/checkout/sessions')!;
  assert.deepEqual([sent.key, sent.auth, !!sent.version], [`order_${o.id}`, `Bearer ${KEY}`, true]);

  assert.equal((await t.call(DEMO.ploy, 'POST', `/payments/${o.paymentId}/checkout`)).body.url, o.checkoutUrl);
  assert.equal((await t.call(DEMO.nim, 'POST', `/payments/${o.paymentId}/checkout`)).status, 404, 'คนอื่นเปิดหน้าจ่ายเงินไม่ได้');
  assert.equal((await t.call(DEMO.ploy, 'POST', `/payments/${o.paymentId}/simulate`, { outcome: 'SUCCEEDED' })).status, 404, 'จำลองจ่ายไม่ได้');

  o.session.status = 'complete';
  assert.equal(await hook('checkout.session.completed', { id: o.session.id }), 204);
  assert.equal((await see(DEMO.ploy, o.id)).status, 'PENDING_PAYMENT', 'จบหน้าจ่ายเงินแต่เงินยังไม่เข้า');
  assert.equal((await t.call(DEMO.ploy, 'POST', `/payments/${o.paymentId}/checkout`)).status, 409);
  assert.equal(await settle(o), 204); assert.equal(await settle(o), 204, 'ได้ผลซ้ำไม่เปลี่ยนอะไร');
  const v = await see(DEMO.ploy, o.id);
  assert.deepEqual([v.status, v.payment.simulated, v.payment.feeSatang], ['PAID', false, FEE], 'ค่ารับชำระเงินใช้ยอดที่ Stripe หักจริง');
});

test('ไม่จ่ายจนหมดเวลา และ Stripe ล่มตอนจอง', async () => {
  const c = await campaign(), o = await book(DEMO.ploy, c.id);
  o.session.status = 'expired';
  assert.equal(await hook('checkout.session.expired', { id: o.session.id }), 204);
  assert.equal((await see(DEMO.ploy, o.id)).status, 'PAYMENT_FAILED');
  failNext = 1; await book(DEMO.ploy, c.id);
  failNext = 2;
  const down = await t.call(DEMO.ploy, 'POST', '/orders', { campaignId: c.id, quantity: 1, payMode: 'FULL', method: 'CARD', address: 'x' });
  assert.equal(down.status, 503); assert.doesNotMatch(down.body.message, /boom/);
  assert.equal(failNext, 0);
});

test('คืนเงิน: รอผลจาก Stripe ไม่คืนซ้ำ และทีมงานสั่งใหม่ได้เมื่อไม่สำเร็จ', async () => {
  const c = await campaign(), who = demoId(101), o = await book(who, c.id); await settle(o);
  const paid = async () => (await t.call(null, 'GET', `/designs/${c.design.slug}`)).body.campaign.paid as number, before = await paid(), back = c.priceSatang - FEE;
  const approve = async () => (await t.call(DEMO.admin, 'POST', `/orders/${o.id}/refund`, {})).status, list = () => refunds.filter((r) => r.payment_intent === `pi_${o.session.id}`);
  const queue = async () => (await t.call(DEMO.admin, 'GET', '/orders/refund-requests')).body.find((x: { id: string }) => x.id === o.id)?.payment.refundStatus;
  await t.call(who, 'POST', `/orders/${o.id}/refund-request`, { cause: 'CHANGED_MIND', reason: 'ทดสอบ' });
  nextRefund = 'requires_action';
  assert.equal(await approve(), 204);
  let v = await see(who, o.id);
  assert.deepEqual([v.status, v.payment.refundStatus, v.payment.refundSatang, await paid()], ['REFUND_REQUESTED', 'PENDING', back, before - 1], 'ยังไม่บอกว่าคืนแล้ว แต่ไม่นับยอดจองทันที');
  assert.equal(await approve(), 409); assert.equal(list().length, 1);

  list()[0]!.status = 'failed';
  assert.equal(await hook('refund.failed', list()[0]), 204);
  assert.equal(await queue(), 'FAILED');
  assert.equal((await t.call(DEMO.admin, 'POST', `/orders/${o.id}/refund-reject`, { reason: 'x' })).status, 409);
  nextRefund = 'pending'; assert.equal(await approve(), 204);
  assert.deepEqual(list().map((r) => r.amount), [back, back], 'สั่งใหม่ด้วยยอดเดิม');
  const fresh = list()[1]!; fresh.status = 'succeeded';
  assert.equal(await hook('refund.updated', fresh), 204); assert.equal(await hook('refund.failed', list()[0]), 204, 'เหตุการณ์เก่ามาช้าไม่ทับผลล่าสุด');
  v = await see(who, o.id);
  assert.deepEqual([v.status, v.payment.refundStatus, v.payment.refundSatang], ['REFUNDED', null, back]);
});

test('คำสั่งคืนเงินล้มหลัง Stripe รับแล้ว ลองใหม่ไม่คืนสองรอบ และไม่ถึงเป้าคืนเต็ม', async () => {
  const c = await campaign(), who = demoId(102), o = await book(who, c.id); await settle(o);
  refunds.push({ id: 're_lost', amount: c.priceSatang, status: 'succeeded', payment_intent: `pi_${o.session.id}` });
  const posts = () => seen.filter((x) => x.path === 'POST /v1/refunds').length, n = posts();
  await t.db.campaign.update({ where: { id: c.id }, data: { goal: 100_000 } }); nextRefund = 'pending';
  assert.equal((await t.call(DEMO.admin, 'POST', `/campaigns/${c.id}/close`)).body.status, 'REFUNDED');
  assert.equal((await see(who, o.id)).status, 'REFUNDED');
  const first = await t.db.order.findFirstOrThrow({ where: { campaignId: c.id, buyerId: DEMO.ploy, status: 'PAID' }, include: { payment: true } });
  assert.deepEqual([first.payment!.refundStatus, first.payment!.refundSatang], ['PENDING', c.priceSatang]);
  assert.equal(posts() - n, 1, 'รายการจำลองเดิมไม่ส่งไป Stripe');
  await t.campaigns.closeDue(); assert.equal(posts() - n, 1, 'ระหว่างรอผลไม่สั่งซ้ำ');
});
