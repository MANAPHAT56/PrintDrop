import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { loadConfig } from '../src/config.js';
import { designerShare, earnedTrophies, paymentFee, platformFee } from '@printdrop/shared';
import { DEMO, demoId } from '../src/seed.js';
import { start } from './harness.js';

let t: Awaited<ReturnType<typeof start>>;
before(async () => { t = await start(5441); });
after(() => t?.stop());
const detail = async (slug: string, as: string | null = null) => (await t.call(as, 'GET', `/designs/${slug}`)).body;
const order = async (as: string, campaignId: string, extra = {}) => (await t.call(as, 'POST', '/orders', { campaignId, quantity: 1, payMode: 'FULL', method: 'CARD', address: 'กรุงเทพ', ...extra }));
const pay = (as: string, paymentId: string, outcome = 'SUCCEEDED') => t.call(as, 'POST', `/payments/${paymentId}/simulate`, { outcome });

/** พาผลงานใหม่ของ Mali ไปถึงขั้นเปิดจอง */
async function openCampaign(goal: number, maxQty = 1000) {
  const form = new FormData();
  form.set('image', new Blob([Buffer.from('89504e470d0a1a0a00', 'hex')]), 'a.png');
  const { imageKey } = (await t.call(DEMO.mali, 'POST', '/files/images', form)).body;
  const d = (await t.call(DEMO.mali, 'POST', '/designs', { name: 'กบทดสอบ', description: 'PLA', category: 'ฟิกเกอร์', images: [imageKey], ownsRights: true })).body;
  assert.equal((await t.call(null, 'GET', `/designs/${d.slug}`)).status, 404, 'ก่อนอนุมัติคนทั่วไปต้องไม่เห็น');
  assert.equal((await t.call(DEMO.admin, 'POST', `/designs/${d.id}/moderate`, { approve: true, revision: 0 })).status, 204);
  await t.call(DEMO.mali, 'POST', `/designs/${d.id}/advance`);
  assert.equal((await t.call(DEMO.mali, 'POST', `/designs/${d.id}/advance`)).status, 409);
  const q = (await t.call(DEMO.layerlab, 'POST', `/designs/${d.id}/quotes`, { unitCostSatang: 42000, moq: 1, maxQty, leadDays: 30, terms: 'x' })).body;
  const input = { quoteId: q.id, priceSatang: 89001, goal, closesAt: new Date(Date.now() + 86400000).toISOString(), sampleConfirmed: true };
  assert.equal((await t.call(DEMO.ton, 'POST', '/campaigns', input)).status, 404, 'ดีไซเนอร์คนอื่นเปิดจองแทนไม่ได้');
  assert.equal((await t.call(DEMO.mali, 'POST', '/campaigns', { ...input, priceSatang: 41999 })).status, 400, 'ขายต่ำกว่าราคาผลิตไม่ได้');
  const c = await t.call(DEMO.mali, 'POST', '/campaigns', input);
  assert.equal(c.status, 201);
  return { ...d, campaignId: c.body.id as string };
}

test('ส่วนต่างเป็นของดีไซเนอร์: ราคาขาย − ราคาผลิต − ส่วนแบ่งแพลตฟอร์ม', () => {
  assert.deepEqual([platformFee(59000), designerShare(59000, 25000)], [5900, 28100]);
  assert.equal(designerShare(45000, 42000), -1500, 'ขายสูงกว่าราคาผลิตนิดเดียวยังขาดทุน');
  assert.equal(platformFee(89001), 8900, 'ผลลัพธ์เป็นสตางค์จำนวนเต็ม');
});

test('production ไม่ยอมใช้ login หรือการจ่ายเงินจำลอง', () => {
  const env = { DATABASE_URL: 'x', NODE_ENV: 'production', SUPABASE_URL: 'https://a.supabase.co' };
  assert.throws(() => loadConfig({ ...env, ENABLE_MOCK_PAYMENTS: 'true' }));
  assert.throws(() => loadConfig({ ...env, ENABLE_DEV_AUTH: 'true', DEV_JWT_SECRET: 'x'.repeat(32) }));
  assert.equal(loadConfig(env).mockPayments, false);
});

test('สิทธิ์: ต้อง login, token ปลอมใช้ไม่ได้, บทบาทต้องตรง', async () => {
  const { id } = await detail('twist-vase');
  assert.equal((await t.call(null, 'PUT', `/designs/${id}/like`)).status, 401);
  assert.equal((await fetch(t.base + '/me', { headers: { authorization: 'Bearer a.b.c' } })).status, 401);
  assert.equal((await t.call(DEMO.ploy, 'GET', '/designs/pending')).status, 403);
  assert.equal((await t.call(DEMO.ploy, 'POST', `/designs/${id}/moderate`, { approve: true, revision: 0 })).status, 403);
});

test('like กับสนใจซื้อแยกกัน และนับหนึ่งครั้งต่อบัญชี', async () => {
  const d = await detail('twist-vase');
  for (let i = 0; i < 3; i++) assert.equal((await t.call(DEMO.ploy, 'PUT', `/designs/${d.id}/like`)).status, 204);
  const a = await detail('twist-vase', DEMO.ploy);
  assert.deepEqual([a.likes, a.interests, a.liked, a.interested], [d.likes + 1, d.interests, true, false]);
  await t.call(DEMO.ploy, 'PUT', `/designs/${d.id}/interest`);
  assert.equal((await detail('twist-vase')).interests, d.interests + 1);
  assert.equal((await t.call(DEMO.ploy, 'PUT', `/designs/${(await detail('rabbit-pilot')).id}/interest`)).status, 409, 'เปิดจองแล้วใช้สนใจซื้อไม่ได้');
});

test('ฟีดกรองและเรียงได้ ค่าผิดถูกปฏิเสธ', async () => {
  const likes = (await t.call(null, 'GET', '/designs?sort=likes')).body.items.map((d: { likes: number }) => d.likes);
  assert.deepEqual(likes, [...likes].sort((a, b) => b - a));
  const open = (await t.call(null, 'GET', '/designs?status=PREORDER')).body.items;
  assert.ok(open.length && open.every((d: { status: string }) => d.status === 'PREORDER'));
  assert.equal((await t.call(null, 'GET', "/designs?sort=x'--")).status, 400);
});

test('ความคิดเห็น: ลบได้เฉพาะของตัวเอง รายงานซ้ำไม่ได้', async () => {
  const d = await detail('rabbit-pilot'), c = d.commentList[0];
  assert.equal((await t.call(DEMO.ploy, 'DELETE', `/comments/${c.id}`)).status, 404);
  assert.equal((await t.call(DEMO.ploy, 'POST', '/reports', { reason: 'SPAM', commentId: c.id })).status, 204);
  assert.equal((await t.call(DEMO.ploy, 'POST', '/reports', { reason: 'SPAM', commentId: c.id })).status, 409);
  assert.equal((await t.call(DEMO.ploy, 'POST', `/designs/${d.id}/comments`, { text: '   ' })).status, 400);
});

test('อัปโหลดรับเฉพาะภาพจริง และเปิดไฟล์นอกโฟลเดอร์ไม่ได้', async () => {
  const form = new FormData(); form.set('image', new Blob(['<svg onload=alert(1)>'], { type: 'image/png' }), 'a.png');
  assert.equal((await t.call(DEMO.mali, 'POST', '/files/images', form)).status, 400);
  assert.equal((await t.call(null, 'GET', '/files/images/..%2f..%2fpackage.json')).status, 404);
});

test('จ่ายไม่สำเร็จไม่นับยอด จ่ายสำเร็จนับครั้งเดียวแม้ผลมาซ้ำ', async () => {
  const d = await openCampaign(2), paid = async () => (await detail(d.slug)).campaign.paid;
  const bad = (await order(DEMO.ploy, d.campaignId)).body;
  assert.equal(await paid(), 0, 'รอชำระเงินยังไม่นับ');
  await pay(DEMO.ploy, bad.paymentId, 'FAILED'); await pay(DEMO.ploy, bad.paymentId);
  assert.equal(await paid(), 0, 'รายการที่ไม่สำเร็จแล้วเปลี่ยนกลับไม่ได้');
  assert.equal((await order(DEMO.ploy, d.campaignId, { payMode: 'DEPOSIT' })).status, 400, 'รอบทดลองยังไม่รับมัดจำ');
  const good = (await order(DEMO.ploy, d.campaignId, { quantity: 2, amountSatang: 1 })).body;
  assert.equal((await t.call(demoId(101), 'GET', `/orders/${good.id}`)).status, 404, 'คนอื่นดูคำสั่งซื้อไม่ได้');
  assert.equal((await pay(demoId(101), good.paymentId)).status, 404);
  await Promise.all([pay(DEMO.ploy, good.paymentId), pay(DEMO.ploy, good.paymentId)]);
  assert.equal(await paid(), 2);
  assert.equal((await t.call(DEMO.ploy, 'GET', `/orders/${good.id}`)).body.amountSatang, 178002, 'ยอดเงินคำนวณที่ API');
  // ครบเป้า → ผลิต → ส่ง → รีวิวได้ครั้งเดียว
  const review = { designScore: 5, shopScore: 4, text: 'ดี' };
  assert.equal((await t.call(DEMO.ploy, 'POST', `/orders/${good.id}/review`, review)).status, 409, 'ยังไม่ส่งมอบรีวิวไม่ได้');
  assert.deepEqual((await t.call(DEMO.admin, 'POST', `/campaigns/${d.campaignId}/close`)).body, { status: 'PRODUCTION' });
  assert.equal((await t.call(DEMO.printhouse, 'POST', `/campaigns/${d.campaignId}/advance`)).status, 403);
  await t.call(DEMO.layerlab, 'POST', `/campaigns/${d.campaignId}/advance`);
  assert.equal((await t.call(DEMO.layerlab, 'PUT', `/orders/${good.id}/shipment`, { carrier: 'ไปรษณีย์ไทย', trackingNumber: 'TH12345' })).status, 204);
  assert.equal((await t.call(DEMO.layerlab, 'POST', `/campaigns/${d.campaignId}/advance`)).body.status, 'COMPLETED');
  assert.equal((await t.call(DEMO.ploy, 'POST', `/orders/${good.id}/review`, review)).status, 204);
  assert.equal((await t.call(DEMO.ploy, 'POST', `/orders/${good.id}/review`, review)).status, 409);
});

test('ไม่ถึงเป้าคืนเงินทุกคน และเงินที่เข้าหลังปิดถูกคืนอัตโนมัติ', async () => {
  const d = await openCampaign(5), a = (await order(DEMO.ploy, d.campaignId)).body, late = (await order(demoId(101), d.campaignId)).body;
  await pay(DEMO.ploy, a.paymentId);
  assert.deepEqual((await t.call(DEMO.admin, 'POST', `/campaigns/${d.campaignId}/close`)).body, { status: 'REFUNDED' });
  await pay(demoId(101), late.paymentId);
  for (const [who, o] of [[DEMO.ploy, a], [demoId(101), late]] as const) {
    const v = (await t.call(who, 'GET', `/orders/${o.id}`)).body;
    assert.deepEqual([v.status, v.payment.status], ['REFUNDED', 'REFUNDED']);
  }
  assert.equal((await order(DEMO.ploy, d.campaignId)).status, 409);
  assert.equal((await t.call(DEMO.admin, 'POST', `/campaigns/${d.campaignId}/close`)).status, 200, 'เรียกซ้ำได้');
});

test('กติกาคืนเงิน: หักค่ารับชำระเงินเฉพาะเมื่อเปลี่ยนใจ นอกนั้นคืนเต็ม', async () => {
  assert.deepEqual([paymentFee(59000, 'PROMPTPAY'), paymentFee(59000, 'CARD')], [1042, 2304]);
  const full = 89001, fee = paymentFee(full, 'CARD');
  const buy = async (who: string, campaignId: string) => { const o = (await order(who, campaignId)).body; await pay(who, o.paymentId); return o.id as string; };
  const ask = (who: string, id: string, cause?: string) => t.call(who, 'POST', `/orders/${id}/refund-request`, { cause, reason: 'ทดสอบ' });
  const approve = async (id: string, body = {}) => (await t.call(DEMO.admin, 'POST', `/orders/${id}/refund`, body)).status;
  const view = async (who: string, id: string) => { const v = (await t.call(who, 'GET', `/orders/${id}`)).body; return [v.status, v.refundKind, v.payment.feeSatang, v.payment.refundSatang]; };
  const d = await openCampaign(3), [b1, b2, b3, b4, b5, b6] = [101, 102, 103, 104, 105, 106].map(demoId) as [string, string, string, string, string, string];
  const early = await buy(b1, d.campaignId), broken = await buy(b2, d.campaignId), pending = await buy(b3, d.campaignId), lateFull = await buy(b4, d.campaignId), lateFee = await buy(b5, d.campaignId), old = await buy(b6, d.campaignId);
  assert.equal((await ask(b1, early)).status, 400, 'ต้องบอกว่าเปลี่ยนใจหรือมีปัญหา');
  assert.equal((await ask(b2, early, 'PROBLEM')).status, 409, 'ขอแทนคนอื่นไม่ได้');
  await ask(b1, early, 'CHANGED_MIND');
  assert.deepEqual(await view(b1, early), ['REFUND_REQUESTED', 'BEFORE_PRODUCTION', fee, null]);
  assert.equal(await approve(early, { deductFee: false }), 204);
  assert.deepEqual(await view(b1, early), ['REFUNDED', 'BEFORE_PRODUCTION', fee, full - fee], 'ก่อนผลิตใช้กติกาที่แจ้งไว้เสมอ');
  assert.equal(await approve(pending), 409, 'ไม่มีคำขอ อนุมัติไม่ได้');
  await ask(b3, pending, 'CHANGED_MIND');
  await t.db.payment.update({ where: { orderId: old }, data: { feeSatang: null } }); await ask(b6, old, 'CHANGED_MIND');
  assert.equal(await approve(old), 204); assert.equal((await view(b6, old))[3], full, 'รายการเก่าที่ไม่เคยแจ้งกติกาคืนเต็ม');
  assert.deepEqual((await t.call(DEMO.admin, 'POST', `/campaigns/${d.campaignId}/close`)).body, { status: 'PRODUCTION' });
  await ask(b2, broken, 'PROBLEM'); assert.equal(await approve(broken, { deductFee: true }), 204);
  assert.deepEqual(await view(b2, broken), ['REFUNDED', 'PROBLEM', fee, full], 'ของมีปัญหาคืนเต็มเสมอ');
  assert.equal(await approve(pending), 204); assert.equal((await view(b3, pending))[3], full - fee, 'ยึดขั้นของงานตอนยื่นคำขอ');
  await ask(b4, lateFull, 'CHANGED_MIND'); await ask(b5, lateFee, 'CHANGED_MIND');
  assert.equal(await approve(lateFull), 400, 'หลังเริ่มผลิตทีมงานต้องเลือกยอด');
  assert.equal(await approve(lateFull, { deductFee: false }), 204); assert.equal(await approve(lateFee, { deductFee: true }), 204);
  assert.deepEqual([(await view(b4, lateFull))[3], (await view(b5, lateFee))[3]], [full, full - fee]);
});

test('ไม่ถึงเป้าคืนเต็ม แม้ผู้ซื้อยื่นเปลี่ยนใจค้างไว้', async () => {
  const d = await openCampaign(5), o = (await order(DEMO.ploy, d.campaignId)).body;
  await pay(DEMO.ploy, o.paymentId); await t.call(DEMO.ploy, 'POST', `/orders/${o.id}/refund-request`, { cause: 'CHANGED_MIND', reason: 'เปลี่ยนใจ' });
  await t.call(DEMO.admin, 'POST', `/campaigns/${d.campaignId}/close`);
  const v = (await t.call(DEMO.ploy, 'GET', `/orders/${o.id}`)).body; assert.deepEqual([v.status, v.payment.refundSatang], ['REFUNDED', 89001]);
});

test('จองเกินเป้าได้จนครบจำนวนที่ร้านรับ แล้วปิดจองและเริ่มผลิตทันที', async () => {
  const c = await openCampaign(1, 3), book = async (as: string, quantity = 1) => (await order(as, c.campaignId, { quantity })).body;
  const first = await book(DEMO.ploy);
  await pay(DEMO.ploy, first.paymentId);
  let d = await detail(c.slug);
  assert.deepEqual([d.status, d.campaign.open, d.campaign.paid, d.campaign.remaining], ['PREORDER', true, 1, 2], 'ถึงเป้าแล้วยังจองต่อได้');
  const over = await order(DEMO.ton, c.campaignId, { quantity: 3 });
  assert.equal(over.status, 409); assert.match(over.body.message, /จองได้อีก 2 ชิ้น/);
  // สองคนค้างจ่ายพร้อมกัน รวมแล้วเกินจำนวนที่เหลือ
  const a = await book(DEMO.ploy, 2), b = await book(DEMO.ton, 2);
  await Promise.all([pay(DEMO.ploy, a.paymentId), pay(DEMO.ton, b.paymentId)]);
  const rows = await t.db.order.findMany({ where: { id: { in: [a.id, b.id] } }, include: { payment: true } });
  assert.deepEqual(rows.map((r) => r.status).sort(), ['PAID', 'REFUNDED'], 'ได้ของคนเดียว อีกคนได้เงินคืน');
  const back = rows.find((r) => r.status === 'REFUNDED')!;
  assert.equal(back.payment!.refundSatang, back.amountSatang, 'คืนเต็ม ไม่หักค่ารับชำระเงิน');
  d = await detail(c.slug);
  assert.deepEqual([d.status, d.campaign.open, d.campaign.paid, d.campaign.remaining], ['PRODUCTION', false, 3, 0]);
  assert.equal((await order(DEMO.ton, c.campaignId)).status, 409, 'ปิดแล้วจองไม่ได้');
});

test('จำนวนสูงสุดของร้าน: ไม่ต่ำกว่าขั้นต่ำ เป้าไม่เกิน และเงินเกินที่คืนไม่สำเร็จถูกคืนรอบถัดไป', async () => {
  await assert.rejects(openCampaign(4, 3), 'เป้าเกินจำนวนที่ร้านรับได้');
  const planning = await t.db.design.findFirstOrThrow({ where: { status: 'PLANNING' } });
  assert.equal((await t.call(DEMO.printhouse, 'POST', `/designs/${planning.id}/quotes`, { unitCostSatang: 100, moq: 5, maxQty: 4, leadDays: 5, terms: 'x' })).status, 400);
  const c = await openCampaign(1), o = (await order(DEMO.ploy, c.campaignId)).body;
  await pay(DEMO.ploy, o.paymentId);
  await t.db.payment.update({ where: { id: o.paymentId }, data: { refundSatang: 89001 } });
  await t.campaigns.closeDue();
  assert.equal((await t.db.order.findUniqueOrThrow({ where: { id: o.id } })).status, 'REFUNDED');
});

test('ปิดรับจองพร้อมกับจ่ายเงิน ผลต้องไม่ขัดกัน', async () => {
  const d = await openCampaign(1), o = (await order(DEMO.ploy, d.campaignId)).body;
  const [closed] = await Promise.all([t.call(DEMO.admin, 'POST', `/campaigns/${d.campaignId}/close`), pay(DEMO.ploy, o.paymentId)]);
  assert.equal((await t.call(DEMO.ploy, 'GET', `/orders/${o.id}`)).body.status, closed.body.status === 'PRODUCTION' ? 'PAID' : 'REFUNDED');
});

test('ขอคืนเงิน: ทีมงานอนุมัติ แล้วยอดจองลดลง คืนซ้ำไม่ได้', async () => {
  const d = await openCampaign(5), o = (await order(DEMO.ploy, d.campaignId)).body;
  await pay(DEMO.ploy, o.paymentId);
  assert.equal((await t.call(DEMO.ploy, 'POST', `/orders/${o.id}/refund-request`, { cause: 'CHANGED_MIND', reason: 'เปลี่ยนใจ' })).status, 204);
  assert.equal((await t.call(DEMO.ploy, 'POST', `/orders/${o.id}/refund`)).status, 403);
  assert.equal((await t.call(DEMO.admin, 'POST', `/orders/${o.id}/refund`)).status, 204);
  assert.equal((await t.call(DEMO.admin, 'POST', `/orders/${o.id}/refund`)).status, 409);
  assert.equal((await detail(d.slug)).campaign.paid, 0);
});

test('คะแนนร้านมาจากรีวิว และโปรไฟล์ดีไซเนอร์เปิดได้', async () => {
  const house = (await t.call(null, 'GET', '/shops')).body.find((s: { name: string }) => s.name === 'PrintHouse');
  assert.equal(house.reviews, 3); assert.equal(house.jobs, 1);
  assert.ok(Math.abs(house.rankScore - (14 + 45) / 13) < 1e-9);
  const p = (await t.call(null, 'GET', `/designers/${DEMO.ton}`)).body;
  assert.equal(p.rank, 'Silver'); assert.equal(p.reviews.length, 3);
});

test('หน้าร้าน: ทุกบทบาทเห็นเหมือนกัน และไม่มีข้อมูลเจ้าของร้าน', async () => {
  const { id } = (await t.call(null, 'GET', '/shops')).body.find((s: { name: string }) => s.name === 'PrintHouse');
  const [guest, ...rest] = await Promise.all([null, DEMO.ploy, DEMO.mali, DEMO.layerlab].map((who) => t.call(who, 'GET', `/shops/${id}`)));
  assert.equal(guest!.status, 200); assert.equal(guest!.body.reviewList.length, 3); assert.equal('ownerId' in guest!.body, false);
  for (const r of rest) assert.deepEqual(r.body, guest!.body);
  assert.equal((await t.call(null, 'GET', `/shops/${demoId(999)}`)).status, 404);
  await t.db.shop.update({ where: { id }, data: { verified: false } });
  assert.equal((await t.call(null, 'GET', `/shops/${id}`)).status, 404, 'ร้านที่ยังไม่ยืนยันต้องไม่แสดง');
  await t.db.shop.update({ where: { id }, data: { verified: true } });
});

test('ร้านแก้ได้เฉพาะข้อมูลของตัวเอง และลิงก์ติดต่อต้องเป็นเว็บที่ถูกต้อง', async () => {
  const base = { description: 'ร้านทดสอบ', material: 'เรซิน', leadDays: 20, facebook: '', instagram: '', line: '', website: '', phone: '' };
  const save = (extra = {}, who = DEMO.layerlab) => t.call(who, 'PUT', '/shops/mine', { ...base, ...extra });
  const before = (await t.call(DEMO.layerlab, 'GET', '/shops/mine')).body;
  assert.equal((await save({}, DEMO.ploy)).status, 403);
  assert.equal((await save({}, DEMO.mali)).status, 403);
  assert.equal((await save({ facebook: 'https://www.facebook.com/profile.php?id=123&ref=x', instagram: '@lab.shop', line: '@lab', website: 'example.com', phone: '081-234-5678', name: 'ปลอม', verified: false })).status, 204);
  const after = (await t.call(null, 'GET', `/shops/${before.id}`)).body;
  assert.deepEqual([after.name, after.description, after.leadDays, after.facebook, after.instagram, after.line, after.website, after.phone],
    [before.name, 'ร้านทดสอบ', 20, 'https://facebook.com/profile.php?id=123', 'https://instagram.com/lab.shop', 'https://line.me/R/ti/p/@lab', 'https://example.com/', '081-234-5678']);
  for (const bad of [{ facebook: 'https://facebook.com.evil.com/x' }, { facebook: 'https://facebook.com@evil.com/x' }, { instagram: 'javascript:alert(1)' }, { line: 'https://evil.com/line.me' }, { website: 'javascript:alert(1)' }, { website: 'data:text/html,x' }, { phone: 'โทรมา' }, { leadDays: 0 }])
    assert.equal((await save(bad)).status, 400, JSON.stringify(bad));
  assert.match((await save({ instagram: 'https://evil.com/a' })).body.message, /Instagram/);
  assert.equal((await t.call(null, 'GET', `/shops/${before.id}`)).body.instagram, 'https://instagram.com/lab.shop', 'ค่าที่ผิดต้องไม่ทับของเดิม');
  assert.equal((await save()).status, 204, 'ลบช่องทางติดต่อได้');
});

test('ผู้ซื้อเปิดเป็นดีไซเนอร์ได้เอง และยังซื้อของได้', async () => {
  const who = demoId(110), join = (as: string | null, body: unknown = { bio: 'ปั้นของจิ๋ว' }) => t.call(as, 'POST', '/me/designer', body);
  const { campaign } = await detail('rabbit-pilot'), before = (await order(who, campaign.id, { variant: 'สีน้ำเงิน' })).body;
  assert.equal((await t.call(who, 'GET', '/designs/mine')).status, 403);
  assert.equal((await t.call(null, 'GET', `/designers/${who}`)).status, 404);
  assert.equal((await join(null)).status, 401);
  for (const as of [DEMO.layerlab, DEMO.admin]) assert.equal((await join(as)).status, 403, 'ร้านและทีมงานเปลี่ยนบทบาทไม่ได้');
  assert.equal((await join(who, { bio: 'ก'.repeat(301) })).status, 400);
  assert.equal((await join(who, { bio: 'ปั้นของจิ๋ว', role: 'ADMIN' })).status, 204);
  assert.equal((await t.call(who, 'GET', '/me')).body.role, 'DESIGNER', 'เลือกบทบาทอื่นเองไม่ได้');
  assert.equal((await join(who, { bio: 'ทับ' })).status, 204);
  assert.equal((await t.call(null, 'GET', `/designers/${who}`)).body.bio, 'ปั้นของจิ๋ว');
  assert.deepEqual((await t.call(who, 'GET', '/designs/mine')).body, { items: [], page: 1, pages: 1, total: 0 });
  assert.equal((await t.call(who, 'GET', `/orders/${before.id}`)).status, 200, 'คำสั่งซื้อเดิมยังอยู่');
  assert.equal((await order(who, campaign.id, { variant: 'สีน้ำเงิน' })).status, 201);
});

test('ดีไซเนอร์จองและรีวิวผลงานของตัวเองไม่ได้ แต่ซื้อของคนอื่นได้', async () => {
  const own = await detail('rabbit-pilot', DEMO.mali), other = await detail('drop-knight', DEMO.mali);
  assert.deepEqual([own.mine, other.mine, (await detail('rabbit-pilot')).mine], [true, false, false]);
  const r = await order(DEMO.mali, own.campaign.id);
  assert.equal(r.status, 403); assert.match(r.body.message, /ตัวเอง/);
  assert.equal(await t.db.order.count({ where: { buyerId: DEMO.mali, campaignId: own.campaign.id } }), 0);
  assert.equal((await order(DEMO.mali, other.campaign.id)).status, 201);
  // คำสั่งซื้อที่มีอยู่ก่อนเพิ่มกฎก็รีวิวไม่ได้
  const done = await detail('drop-astronaut'), old = await t.db.order.create({ data: { campaignId: done.campaign.id, buyerId: DEMO.ton, quantity: 1, payMode: 'FULL', amountSatang: 100, address: 'x', status: 'PAID' } });
  assert.equal((await t.call(DEMO.ton, 'POST', `/orders/${old.id}/review`, { designScore: 5, shopScore: 5, text: 'ดีมาก' })).status, 403);
  assert.equal(await t.db.review.count({ where: { orderId: old.id } }), 0);
});

test('ฟีดเฉพาะที่ติดตาม: เห็นเฉพาะดีไซเนอร์ที่ตัวเองติดตาม และใช้ร่วมกับตัวกรองอื่นได้', async () => {
  const who = demoId(120), feed = async (q = '') => (await t.call(who, 'GET', `/designs?following=1${q}`)).body.items as { designer: { id: string }; status: string }[];
  assert.equal((await t.call(null, 'GET', '/designs?following=1')).status, 401);
  assert.equal((await t.call(who, 'GET', '/designs?following=x')).status, 400);
  assert.deepEqual(await feed(), []);
  await t.call(who, 'PUT', `/designers/${DEMO.ton}/follow`); await t.call(demoId(121), 'PUT', `/designers/${DEMO.nim}/follow`);
  const all = await feed(), open = await feed('&status=PREORDER');
  assert.equal(all.length, 3); assert.ok(all.every((d) => d.designer.id === DEMO.ton), 'ต้องไม่ปนกับที่คนอื่นติดตาม');
  assert.equal(open.length, 1); assert.equal(open[0]!.status, 'PREORDER');
  await t.call(who, 'DELETE', `/designers/${DEMO.ton}/follow`);
  assert.deepEqual(await feed(), []);
});

test('ร้านจองและรีวิวงานที่ตัวเองผลิตไม่ได้ แต่ซื้องานที่ร้านอื่นผลิตได้', async () => {
  const own = await detail('rabbit-pilot', DEMO.layerlab), other = await detail('drop-knight', DEMO.layerlab);
  assert.deepEqual([own.campaign.producing, other.campaign.producing, (await detail('rabbit-pilot')).campaign.producing], [true, false, false]);
  assert.deepEqual(Object.keys(own.campaign.shop).sort(), ['id', 'name'], 'ต้องไม่เปิดเผยเจ้าของร้าน');
  const r = await order(DEMO.layerlab, own.campaign.id);
  assert.equal(r.status, 403); assert.match(r.body.message, /ร้านของตัวเอง/);
  assert.equal(await t.db.order.count({ where: { buyerId: DEMO.layerlab, campaignId: own.campaign.id } }), 0);
  assert.equal((await order(DEMO.layerlab, other.campaign.id)).status, 201);
  const done = await detail('drop-astronaut'), old = await t.db.order.create({ data: { campaignId: done.campaign.id, buyerId: DEMO.printhouse, quantity: 1, payMode: 'FULL', amountSatang: 100, address: 'x', status: 'PAID' } });
  assert.equal((await t.call(DEMO.printhouse, 'POST', `/orders/${old.id}/review`, { designScore: 5, shopScore: 5, text: 'ดีมาก' })).status, 403);
  assert.equal(await t.db.review.count({ where: { orderId: old.id } }), 0);
});

const newDesign = (designerId: string, n: number, extra = {}) => t.db.design.create({ data: { slug: `${designerId.slice(-3)}-${n}`, designerId, name: `งาน ${n}`, description: 'PLA', category: 'ของสะสม', imageUrl: '/art/rabbit-pilot.jpg', moderation: 'APPROVED', createdAt: new Date(Date.UTC(2026, 0, n)), ...extra } });
const edited = { name: 'ชื่อใหม่', description: 'เรซิน', category: 'ฟิกเกอร์', ownsRights: true };

test('แก้โพสต์: ต้องตรวจใหม่ ทีมงานอนุมัติฉบับเก่าไม่ได้ และแก้ของคนอื่นไม่ได้', async () => {
  const d = await newDesign(DEMO.fah, 1), url = `/designs/${d.id}`, approve = (revision: number) => t.call(DEMO.admin, 'POST', `${url}/moderate`, { approve: true, revision });
  await t.call(DEMO.ploy, 'PUT', `${url}/like`);
  for (const [as, code] of [[null, 401], [DEMO.ploy, 403], [DEMO.mali, 404]] as const) { assert.equal((await t.call(as, 'PUT', url, edited)).status, code); assert.equal((await t.call(as, 'DELETE', url)).status, code); }
  assert.equal((await t.call(DEMO.fah, 'PUT', url, { ...edited, name: ' ' })).status, 400);
  assert.equal((await t.call(DEMO.fah, 'PUT', url, { ...edited, images: [`${demoId(1)}.png`] })).status, 400, 'ภาพต้องมีอยู่จริง');
  assert.equal((await t.call(DEMO.fah, 'PUT', url, edited)).status, 204);
  assert.equal((await t.call(null, 'GET', `/designs/${d.slug}`)).status, 404, 'ระหว่างรอตรวจคนอื่นไม่เห็น');
  assert.equal((await t.call(DEMO.fah, 'POST', `${url}/advance`)).status, 404);
  assert.equal((await approve(0)).status, 409, 'อนุมัติฉบับก่อนแก้ไม่ได้');
  assert.equal((await approve(1)).status, 204);
  const v = await detail(d.slug);
  assert.deepEqual([v.name, v.category, v.imageUrl, v.likes], ['ชื่อใหม่', 'ฟิกเกอร์', '/art/rabbit-pilot.jpg', 1]);
});

test('แก้ไม่ได้หลังมีใบเสนอราคา ลบได้จนกว่าจะเปิดจอง', async () => {
  const d = await newDesign(DEMO.fah, 2, { status: 'PLANNING' }), url = `/designs/${d.id}`;
  assert.equal((await t.call(DEMO.printhouse, 'POST', `${url}/quotes`, { unitCostSatang: 100, moq: 1, maxQty: 1000, leadDays: 5, terms: 'x' })).status, 201);
  assert.equal((await t.call(DEMO.fah, 'PUT', url, edited)).status, 409);
  assert.equal((await t.call(DEMO.fah, 'DELETE', url)).status, 204);
  for (const as of [null, DEMO.fah, DEMO.admin]) assert.equal((await t.call(as, 'GET', `/designs/${d.slug}`)).status, 404);
  assert.equal((await t.call(DEMO.fah, 'DELETE', url)).status, 404);
  assert.equal((await t.call(DEMO.admin, 'POST', `${url}/moderate`, { approve: true, revision: 0 })).status, 409, 'กู้โพสต์ที่ลบด้วยการอนุมัติไม่ได้');
  const open = await detail('rabbit-pilot');
  assert.equal((await t.call(DEMO.mali, 'PUT', `/designs/${open.id}`, edited)).status, 409);
  assert.equal((await t.call(DEMO.mali, 'DELETE', `/designs/${open.id}`)).status, 409, 'เปิดจองแล้วลบไม่ได้');
});

test('ดีไซน์ของฉันแบ่งหน้า ไม่ซ้ำ ไม่ขาด และหน้าที่เกินได้หน้าสุดท้าย', async () => {
  const who = demoId(130); await t.call(who, 'POST', '/me/designer', { bio: '' });
  for (let n = 1; n <= 6; n++) await newDesign(who, n);
  const page = async (n: number) => (await t.call(who, 'GET', `/designs/mine?page=${n}`)).body, [a, b] = [await page(1), await page(2)];
  assert.deepEqual([a.items.length, b.items.length, a.pages, a.total], [5, 1, 2, 6]);
  assert.deepEqual([...a.items, ...b.items].map((d: { name: string }) => d.name), [6, 5, 4, 3, 2, 1].map((n) => `งาน ${n}`));
  await t.call(who, 'DELETE', `/designs/${b.items[0].id}`);
  const last = await page(2); assert.deepEqual([last.page, last.pages, last.total], [1, 1, 5]);
  assert.equal((await t.call(who, 'GET', '/designs/mine?page=0')).status, 400);
});

test('ร้านสนใจผลิต: แยกจากสนใจซื้อ เห็นเฉพาะเจ้าของผลงาน และกดได้ก่อนขั้นหาร้านผลิต', async () => {
  const d = await newDesign(DEMO.fah, 3), url = `/designs/${d.id}`, press = (as: string | null, method = 'PUT') => t.call(as, method, `${url}/production-interest`);
  const mine = async () => (await t.call(DEMO.fah, 'GET', '/designs/mine')).body.items.find((x: { id: string }) => x.id === d.id);
  for (const [as, code] of [[null, 401], [DEMO.ploy, 403], [DEMO.fah, 403]] as const) assert.equal((await press(as)).status, code);
  assert.equal((await t.call(DEMO.layerlab, 'PUT', `${url}/interest`)).status, 403, 'ร้านปนยอดสนใจซื้อไม่ได้');
  for (let i = 0; i < 2; i++) assert.equal((await press(DEMO.printhouse)).status, 204);
  assert.equal((await press(DEMO.layerlab)).status, 204);
  await t.call(DEMO.ploy, 'PUT', `${url}/interest`);
  const m = await mine();
  assert.equal(m.interests, 1); assert.deepEqual(m.interestedShops.map((s: { name: string; quoted: boolean }) => [s.name, s.quoted]), [['PrintHouse', false], ['LayerLab', false]]);
  assert.ok(m.interestedShops[0].reviews > 0 && m.interestedShops[0].average > 0);
  assert.deepEqual((await detail(d.slug, DEMO.layerlab)).viewerShop, { verified: true, makes: true, interested: true, quoted: false, files: false });
  for (const as of [null, DEMO.ploy, DEMO.fah]) { const v = await detail(d.slug, as); assert.equal(v.viewerShop, null); assert.ok(!JSON.stringify(v).includes('LayerLab'), 'คนอื่นต้องไม่เห็นชื่อร้านที่สนใจ'); }
  assert.equal((await press(DEMO.layerlab, 'DELETE')).status, 204);
  assert.deepEqual((await mine()).interestedShops.map((s: { name: string }) => s.name), ['PrintHouse']);

  await t.call(DEMO.fah, 'POST', `${url}/advance`);
  assert.equal((await press(DEMO.layerlab)).status, 409, 'ขั้นหาร้านผลิตต้องเสนอราคา');
  assert.equal((await t.call(DEMO.printhouse, 'POST', `${url}/quotes`, { unitCostSatang: 100, moq: 1, maxQty: 1000, leadDays: 5, terms: 'x' })).status, 201);
  assert.equal((await mine()).interestedShops[0].quoted, true);
  assert.deepEqual((await detail(d.slug, DEMO.printhouse)).viewerShop, { verified: true, makes: true, interested: true, quoted: true, files: false });
});

test('ร้านยื่นหลังเปิดจองไม่ได้ และร้านที่ยังไม่ยืนยันใช้ไม่ได้', async () => {
  const open = await detail('rabbit-pilot'), quote = { unitCostSatang: 100, moq: 1, maxQty: 1000, leadDays: 5, terms: 'x' };
  assert.equal((await t.call(DEMO.printhouse, 'PUT', `/designs/${open.id}/production-interest`)).status, 409);
  assert.equal((await t.call(DEMO.printhouse, 'POST', `/designs/${open.id}/quotes`, quote)).status, 409);
  const hidden = await newDesign(DEMO.fah, 4, { moderation: 'PENDING' });
  assert.equal((await t.call(DEMO.printhouse, 'PUT', `/designs/${hidden.id}/production-interest`)).status, 404);
  const who = demoId(140), d = await newDesign(DEMO.fah, 5);
  await t.db.user.update({ where: { id: who }, data: { role: 'SHOP' } }); await t.db.shop.create({ data: { ownerId: who, name: 'ร้านใหม่', types: ['FDM'], material: 'PLA', leadDays: 7 } });
  assert.equal((await t.call(who, 'PUT', `/designs/${d.id}/production-interest`)).status, 403);
  assert.equal((await detail(d.slug, who)).viewerShop.verified, false);
});

test('ปิดจองอัตโนมัติ: ปิดเฉพาะงานที่ถึงวัน ถึงเป้าผลิต ไม่ถึงเป้าคืนเงิน และเรียกซ้ำได้', async () => {
  const [hit, miss, open] = [await openCampaign(1), await openCampaign(5), await openCampaign(1)], ids: Record<string, string> = {};
  for (const d of [hit, miss, open]) { const o = (await order(DEMO.ploy, d.campaignId)).body; await pay(DEMO.ploy, o.paymentId); ids[d.slug] = o.id; }
  await t.db.campaign.updateMany({ where: { id: { in: [hit.campaignId, miss.campaignId] } }, data: { closesAt: new Date(Date.now() - 1000) } });
  await Promise.all([t.campaigns.closeDue(), t.campaigns.closeDue()]); await t.campaigns.closeDue();
  const state = async (d: { slug: string }) => [(await detail(d.slug)).status, (await t.call(DEMO.ploy, 'GET', `/orders/${ids[d.slug]}`)).body.status];
  assert.deepEqual([await state(hit), await state(miss), await state(open)], [['PRODUCTION', 'PAID'], ['REFUNDED', 'REFUNDED'], ['PREORDER', 'PAID']]);
  // คืนเงินค้างจากรอบก่อน ต้องคืนต่อให้
  await t.db.order.update({ where: { id: ids[miss.slug] }, data: { status: 'PAID', payment: { update: { status: 'SUCCEEDED' } } } });
  await t.campaigns.closeDue();
  assert.deepEqual(await state(miss), ['REFUNDED', 'REFUNDED']);
});

test('จัดส่ง: เฉพาะร้านเจ้าของงานเห็นที่อยู่หลังถึงเป้า และต้องใส่เลขพัสดุครบก่อนส่งมอบ', async () => {
  const d = await openCampaign(1), a = (await order(DEMO.ploy, d.campaignId, { address: 'บ้านพลอย' })).body, b = (await order(demoId(101), d.campaignId)).body, c = (await order(demoId(102), d.campaignId)).body;
  for (const [who, o] of [[DEMO.ploy, a], [demoId(101), b], [demoId(102), c]] as const) await pay(who, o.paymentId);
  await order(demoId(103), d.campaignId); // ยังไม่จ่าย ต้องไม่อยู่ในรายการ
  const list = (as: string | null = DEMO.layerlab) => t.call(as, 'GET', `/campaigns/${d.campaignId}/shipments`), advance = () => t.call(DEMO.layerlab, 'POST', `/campaigns/${d.campaignId}/advance`);
  const ship = (id: string, as: string | null = DEMO.layerlab, trackingNumber = 'TH-00001') => t.call(as, 'PUT', `/orders/${id}/shipment`, { carrier: 'Flash Express', trackingNumber });
  assert.equal((await list()).status, 409, 'ก่อนถึงเป้าร้านต้องไม่เห็นที่อยู่');
  await t.call(DEMO.admin, 'POST', `/campaigns/${d.campaignId}/close`);
  for (const [as, code] of [[null, 401], [DEMO.ploy, 403], [DEMO.mali, 403], [DEMO.printhouse, 404]] as const) { assert.equal((await list(as)).status, code); assert.equal((await ship(a.id, as)).status, code); }
  assert.equal((await ship(a.id)).status, 409, 'ยังไม่เริ่มจัดส่งใส่เลขพัสดุไม่ได้');
  await t.call(demoId(102), 'POST', `/orders/${c.id}/refund-request`, { cause: 'CHANGED_MIND', reason: 'เปลี่ยนใจ' });
  await advance();
  const v = (await list()).body;
  assert.deepEqual([v.total, v.shipped, v.items.length, v.items[0].address], [2, 0, 3, 'บ้านพลอย']);
  assert.equal(v.items.find((x: { id: string }) => x.id === c.id).refundRequested, true);
  assert.equal((await ship(c.id)).status, 409, 'รอคืนเงินต้องไม่ส่ง');
  assert.equal((await ship(a.id, DEMO.layerlab, '<b>1</b>')).status, 400);
  assert.equal((await ship(a.id)).status, 204);
  const blocked = await advance(); assert.equal(blocked.status, 409); assert.match(blocked.body.message, /อีก 1 /);
  assert.equal((await list()).body.items[0].id, b.id, 'ที่ยังไม่ส่งต้องขึ้นก่อน');
  assert.equal((await ship(b.id)).status, 204); assert.equal((await ship(a.id, DEMO.layerlab, 'TH-00002')).status, 204, 'แก้เลขที่พิมพ์ผิดได้');
  const seen = (await t.call(DEMO.ploy, 'GET', `/orders/${a.id}`)).body.shipment;
  assert.deepEqual([seen.carrier, seen.trackingNumber], ['Flash Express', 'TH-00002']);
  const waiting = await advance(); assert.equal(waiting.status, 409); assert.match(waiting.body.message, /พิจารณาคืนเงินอีก 1 /);
  const reject = (as: string | null, reason = 'เริ่มผลิตแล้ว') => t.call(as, 'POST', `/orders/${c.id}/refund-reject`, { reason }), buyerView = async () => (await t.call(demoId(102), 'GET', `/orders/${c.id}`)).body;
  for (const [as, code] of [[null, 401], [demoId(102), 403], [DEMO.layerlab, 403]] as const) assert.equal((await reject(as)).status, code);
  assert.equal((await reject(DEMO.admin, ' ')).status, 400, 'ต้องบอกเหตุผล');
  assert.equal((await reject(DEMO.admin)).status, 204); assert.equal((await reject(DEMO.admin)).status, 409);
  let o = await buyerView(); assert.deepEqual([o.status, o.refundRejection, o.payment.status], ['PAID', 'เริ่มผลิตแล้ว', 'SUCCEEDED']);
  assert.equal((await t.call(demoId(102), 'POST', `/orders/${c.id}/refund-request`, { cause: 'CHANGED_MIND', reason: 'ขออีกครั้ง' })).status, 204);
  o = await buyerView(); assert.deepEqual([o.status, o.refundRejection], ['REFUND_REQUESTED', null], 'ขอใหม่ต้องไม่ค้างผลเดิม');
  await reject(DEMO.admin);
  assert.equal((await ship(c.id)).status, 204, 'ไม่อนุมัติแล้วร้านส่งต่อได้');
  assert.equal((await advance()).body.status, 'COMPLETED');
  assert.ok((await list()).body.items.every((x: { address: unknown }) => x.address === null), 'ส่งมอบแล้วต้องไม่เห็นที่อยู่');
  assert.equal((await ship(a.id)).status, 409);
});

test('สมัครเปิดร้าน: เป็นผู้ซื้อจนกว่าจะอนุมัติ ไม่ผ่านแล้วแก้ส่งใหม่ได้ และอนุมัติฉบับเก่าไม่ได้', async () => {
  const who = demoId(150), form = { name: 'ร้านทดสอบสมัคร', types: ['FDM'], description: '', material: 'PLA', leadDays: 14, facebook: '', instagram: '', line: '', website: '', phone: '081-234-5678', agreed: true };
  const apply = (as: string | null, extra = {}) => t.call(as, 'PUT', '/shops/application', { ...form, ...extra }), mine = () => t.call(who, 'GET', '/shops/application'), role = async () => (await t.call(who, 'GET', '/me')).body.role;
  for (const [as, code] of [[null, 401], [DEMO.mali, 403], [DEMO.layerlab, 403], [DEMO.admin, 403]] as const) assert.equal((await apply(as)).status, code);
  assert.equal((await mine()).status, 404);
  for (const bad of [{ agreed: false }, { phone: '' }, { types: ['SLS'] }, { types: [] }, { name: ' ' }, { website: 'javascript:alert(1)' }]) assert.equal((await apply(who, bad)).status, 400, JSON.stringify(bad));
  assert.equal((await apply(who, { name: 'layerlab' })).status, 409, 'ใช้ชื่อซ้ำร้านที่เปิดแล้วไม่ได้');
  assert.equal((await apply(who, { verified: true, revision: 9 })).status, 204);
  const { id, revision } = (await mine()).body, moderate = (body: unknown, as: string | null = DEMO.admin) => t.call(as, 'POST', `/shops/${id}/moderate`, body);
  assert.equal(revision, 0); assert.equal(await role(), 'BUYER');
  assert.equal((await t.call(null, 'GET', `/shops/${id}`)).status, 404, 'ก่อนอนุมัติคนอื่นต้องไม่เห็น');
  assert.equal((await t.call(who, 'GET', '/shops/applications')).status, 403); assert.equal((await moderate({ approve: true, revision: 0 }, who)).status, 403);
  assert.ok((await t.call(DEMO.admin, 'GET', '/shops/applications')).body.some((s: { id: string }) => s.id === id));
  assert.equal((await t.call(who, 'POST', '/me/designer', { bio: '' })).status, 409, 'รอตรวจอยู่เปลี่ยนเป็นดีไซเนอร์ไม่ได้');

  assert.equal((await moderate({ approve: false, revision: 0 })).status, 400, 'ต้องบอกเหตุผล');
  assert.equal((await moderate({ approve: false, revision: 0, reason: 'ติดต่อไม่ได้' })).status, 204);
  assert.equal((await mine()).body.rejection, 'ติดต่อไม่ได้'); assert.equal(await role(), 'BUYER');
  assert.equal((await moderate({ approve: true, revision: 0 })).status, 409, 'ไม่ผ่านแล้วต้องรอส่งใหม่');
  assert.equal((await apply(who, { name: 'ร้านแก้แล้ว' })).status, 204);
  assert.equal((await moderate({ approve: true, revision: 0 })).status, 409, 'อนุมัติฉบับก่อนแก้ไม่ได้');
  assert.equal((await moderate({ approve: true, revision: 1 })).status, 204);
  assert.equal(await role(), 'SHOP'); assert.equal((await t.call(null, 'GET', `/shops/${id}`)).body.name, 'ร้านแก้แล้ว');
  assert.equal((await t.call(who, 'GET', '/shops/mine')).body.verified, true);
  assert.equal((await apply(who)).status, 403); assert.equal((await moderate({ approve: false, revision: 1, reason: 'x' })).status, 409, 'ร้านที่เปิดแล้วต้องไม่ถูกปิดทางนี้');
  // ไม่ผ่านแล้วเลือกเป็นดีไซเนอร์แทนได้ และอนุมัติร้านย้อนหลังไม่ได้
  const other = demoId(151); await apply(other, { name: 'ร้านสอง' }); const second = (await t.call(other, 'GET', '/shops/application')).body.id;
  await t.call(DEMO.admin, 'POST', `/shops/${second}/moderate`, { approve: false, revision: 0, reason: 'x' });
  assert.equal((await t.call(other, 'POST', '/me/designer', { bio: '' })).status, 204);
  await t.db.shop.update({ where: { id: second }, data: { rejection: null } });
  assert.equal((await t.call(DEMO.admin, 'POST', `/shops/${second}/moderate`, { approve: true, revision: 0 })).status, 409);
  assert.equal((await t.db.shop.findUniqueOrThrow({ where: { id: second } })).verified, false, 'ต้องย้อนกลับทั้งรายการ');
});

test('รายงาน: เฉพาะทีมงานเห็น รวมตามโพสต์ ปิดเรื่องไม่กระทบรายงานใหม่ และซ่อนพร้อมเหตุผลได้', async () => {
  const [a, b, x] = [demoId(145), demoId(146), demoId(147)], admin = DEMO.admin;
  const add = async (name: string, status: 'VALIDATION' | 'PREORDER') => t.db.design.create({ data: { slug: name, name, designerId: DEMO.mali, description: 'x', category: 'ฟิกเกอร์', imageUrl: '/x.png', status, moderation: 'APPROVED' } });
  const d = await add('report-me', 'VALIDATION'), busy = await add('report-busy', 'PREORDER');
  const send = async (as: string, target: object) => assert.equal((await t.call(as, 'POST', '/reports', { reason: 'COPYRIGHT', detail: 'ก๊อปมา', ...target })).status, 204);
  const item = async (id: string) => (await t.call(admin, 'GET', '/reports')).body.find((r: { id: string }) => r.id === id);
  const act = async (path: string, body: object = {}, as: string | null = admin) => (await t.call(as, 'POST', `/reports/${path}`, body)).status;
  await send(a, { designId: d.id }); await send(b, { designId: d.id });
  for (const [as, code] of [[null, 401], [a, 403], [DEMO.mali, 403], [DEMO.layerlab, 403]] as const) {
    assert.equal((await t.call(as, 'GET', '/reports')).status, code);
    assert.equal(await act(`designs/${d.id}/hide`, { revision: 0, reason: 'x' }, as), code); assert.equal(await act(`designs/${d.id}/dismiss`, { before: new Date().toISOString() }, as), code);
  }
  const seen = await item(d.id);
  assert.equal(seen.reports.length, 2); assert.equal(seen.comment, null); assert.equal(seen.reports[0].detail, 'ก๊อปมา');
  // รายงานที่เข้ามาหลังทีมงานเปิดหน้าต้องยังรอตรวจ
  await new Promise((r) => setTimeout(r, 5)); await send(x, { designId: d.id });
  assert.equal(await act(`designs/${d.id}/dismiss`, { before: seen.latestAt }), 204);
  assert.equal(await act(`designs/${d.id}/dismiss`, { before: seen.latestAt }), 409);
  assert.deepEqual((await item(d.id)).reports.length, 1); assert.equal((await t.call(null, 'GET', '/designs/report-me')).status, 200);

  assert.equal(await act(`designs/${d.id}/hide`, { revision: 0 }), 400, 'ต้องบอกเหตุผล');
  assert.equal(await act(`designs/${d.id}/hide`, { revision: 7, reason: 'x' }), 409); assert.ok(await item(d.id), 'ซ่อนไม่สำเร็จ รายงานต้องยังรอตรวจ');
  assert.equal(await act(`designs/${d.id}/hide`, { revision: 0, reason: 'ละเมิดลิขสิทธิ์' }), 204);
  assert.equal(await item(d.id), undefined); assert.equal((await t.call(null, 'GET', '/designs/report-me')).status, 404);
  const own = async () => (await t.call(DEMO.mali, 'GET', '/designs/mine')).body.items.find((m: { id: string }) => m.id === d.id);
  assert.equal((await own()).hiddenReason, 'ละเมิดลิขสิทธิ์');
  assert.equal((await t.db.report.findFirstOrThrow({ where: { reporterId: x, designId: d.id } })).resolvedById, admin);
  assert.equal((await t.call(DEMO.mali, 'PUT', `/designs/${d.id}`, { name: 'แก้แล้ว', description: 'x', category: 'ฟิกเกอร์', ownsRights: true })).status, 204);
  assert.deepEqual([(await own()).moderation, (await own()).hiddenReason], ['PENDING', null]);

  await send(a, { designId: busy.id });
  assert.equal(await act(`designs/${busy.id}/hide`, { revision: 0, reason: 'x' }), 409, 'เปิดจองอยู่ซ่อนไม่ได้'); assert.ok(await item(busy.id));

  const c = await t.db.comment.create({ data: { designId: busy.id, authorId: b, text: 'สแปม' } });
  await send(a, { commentId: c.id }); assert.equal((await item(c.id)).comment.text, 'สแปม');
  assert.equal(await act(`comments/${c.id}/hide`, {}, a), 403); assert.equal(await act(`comments/${c.id}/hide`), 204); assert.equal(await act(`comments/${c.id}/hide`), 409);
  assert.equal((await detail('report-busy')).commentList.length, 0);
  await t.db.design.update({ where: { id: busy.id }, data: { moderation: 'REMOVED' } });
});

test('รายการคำสั่งซื้อของทีมงาน: เฉพาะทีมงาน กรองและแบ่งหน้าได้ ไม่มีที่อยู่ และมีตัวอย่างครบทุกสถานะ', async () => {
  for (const [as, code] of [[null, 401], [DEMO.ploy, 403], [DEMO.mali, 403], [DEMO.layerlab, 403]] as const) assert.equal((await t.call(as, 'GET', '/orders/all')).status, code);
  const get = async (q = '') => (await t.call(DEMO.admin, 'GET', `/orders/all${q}`)).body, first = await get();
  assert.equal(first.total, await t.db.order.count()); assert.equal(first.items.length, 20); assert.ok(!('address' in first.items[0]));
  const ids = new Set<string>(); for (let p = 1; p <= first.pages; p++) for (const o of (await get(`?page=${p}`)).items) ids.add(o.id);
  assert.equal(ids.size, first.total, 'แบ่งหน้าแล้วต้องไม่ซ้ำและไม่ขาด'); assert.equal((await get('?page=999')).page, first.pages);
  for (const [status, n] of Object.entries(first.counts)) {
    assert.ok(Number(n) > 0, `ต้องมีตัวอย่างสถานะ ${status}`);
    const r = await get(`?status=${status}`); assert.equal(r.total, n); assert.ok(r.items.every((o: { status: string }) => o.status === status));
  }
  assert.equal((await t.call(DEMO.admin, 'GET', '/orders/all?status=X')).status, 400);
});

test('คำสั่งซื้อตัวอย่าง: ดีไซเนอร์และร้านมีของที่ซื้อเอง โดยไม่ผิดกฎห้ามซื้องานตัวเอง', async () => {
  for (const id of [DEMO.ploy, DEMO.mali, DEMO.ton, DEMO.nim, DEMO.layerlab, DEMO.printhouse]) assert.ok((await t.call(id, 'GET', '/orders')).body.length, id);
  const orders = await t.db.order.findMany({ where: { payment: { providerRef: { startsWith: 'mock_seed_' } } }, select: { buyerId: true, trackingNumber: true, campaign: { select: { shop: { select: { ownerId: true } }, design: { select: { designerId: true, slug: true } } } } } });
  assert.ok(orders.every((o) => o.buyerId !== o.campaign.design.designerId && o.buyerId !== o.campaign.shop.ownerId));
  const lamp = orders.filter((o) => o.campaign.design.slug === 'twist-lamp');
  assert.deepEqual([lamp.length, lamp.filter((o) => o.trackingNumber).length], [12, 7]);
});

test('บัญชีทีมงานจองสินค้าไม่ได้', async () => {
  const seen = async (as: string | null) => (await t.call(as, 'GET', '/designs/rabbit-pilot')).body.campaign, c = await seen(DEMO.admin);
  assert.deepEqual([c.staff, (await seen(DEMO.ploy)).staff, (await seen(null)).staff], [true, false, false]);
  const r = await order(DEMO.admin, c.id); assert.equal(r.status, 403); assert.match(r.body.message, /ทีมงาน/);
  assert.equal(await t.db.order.count({ where: { buyerId: DEMO.admin } }), 0);
});

test('ฟีดกรองหลายสถานะพร้อมกัน และเรียงใกล้ปิดจองก่อน', async () => {
  const feed = async (q: string) => (await t.call(null, 'GET', `/designs?${q}`)).body.items as { status: string; campaign: { closesAt: string } | null }[];
  const upcoming = await feed('status=VALIDATION,PLANNING');
  assert.deepEqual([...new Set(upcoming.map((d) => d.status))].sort(), ['PLANNING', 'VALIDATION']);
  assert.equal((await t.call(null, 'GET', '/designs?status=PREORDER,X')).status, 400);
  const all = await feed('sort=closing'), open = all.filter((d) => d.status === 'PREORDER');
  assert.ok(open.length > 1 && all.slice(0, open.length).every((d) => d.status === 'PREORDER'), 'งานที่เปิดจองต้องอยู่ก่อน');
  const closes = open.map((d) => d.campaign!.closesAt); assert.deepEqual(closes, [...closes].sort());
});

test('ถ้วยรางวัล: เกณฑ์ตรงขอบ และทีมงานถอนกับคืนได้พร้อมเหตุผล', async () => {
  const none = { topLikes: 2000, followers: 1000, funded: 0, units: 500, completed: 2 };
  assert.deepEqual(earnedTrophies(none), []);
  assert.deepEqual(earnedTrophies({ topLikes: 2001, followers: 1001, funded: 1, units: 501, completed: 3 }), ['LIKED', 'FOLLOWED', 'FUNDED', 'BESTSELLER', 'DELIVERED']);
  const cup = async (as: string | null, key = 'FUNDED') => (await t.call(as, 'GET', `/designers/${DEMO.ton}`)).body.trophies.find((x: { key: string }) => x.key === key);
  const path = (key: string) => `/designers/${DEMO.ton}/trophies/${key}/revocation`, reason = 'พบบัญชีปลอม';
  assert.deepEqual(await cup(null), { key: 'FUNDED', earned: true, revoked: null });
  assert.equal((await cup(null, 'DELIVERED')).earned, false);
  assert.equal((await t.call(DEMO.ton, 'PUT', path('FUNDED'), { reason })).status, 403);
  assert.equal((await t.call(DEMO.admin, 'PUT', path('FUNDED'), { reason: ' ' })).status, 400);
  assert.equal((await t.call(DEMO.admin, 'PUT', path('X'), { reason })).status, 400);
  assert.equal((await t.call(DEMO.admin, 'PUT', path('LIKED'), { reason })).status, 409, 'ถอนถ้วยที่ยังไม่ได้ไม่ได้');
  assert.equal((await t.call(DEMO.admin, 'PUT', path('FUNDED'), { reason })).status, 204);
  assert.equal((await t.call(DEMO.admin, 'PUT', path('FUNDED'), { reason })).status, 409);
  assert.deepEqual(await cup(DEMO.ploy), { key: 'FUNDED', earned: false, revoked: null }, 'คนอื่นต้องไม่เห็นเหตุผล');
  assert.deepEqual(await cup(DEMO.ton), { key: 'FUNDED', earned: false, revoked: reason });
  assert.equal((await t.call(DEMO.admin, 'DELETE', path('FUNDED'))).status, 204);
  assert.equal((await cup(null)).earned, true);
});

test('ร้านที่ร่วมงาน: ขึ้นโปรไฟล์หลังร้านยืนยันเท่านั้น ถอนได้ และเก็บประวัติ', async () => {
  const shown = async () => (await t.call(null, 'GET', `/designers/${DEMO.ton}`)).body.partners as { name: string; projects: number }[];
  const mine = async () => (await t.call(DEMO.printhouse, 'GET', '/shops/mine/partners')).body as { id: string; projects: number; confirmed: boolean }[];
  const path = `/shops/mine/partners/${DEMO.ton}`;
  const row = async () => (await mine()).find((p) => p.id === DEMO.ton)!;
  assert.deepEqual(await shown(), []); assert.deepEqual([(await row()).projects, (await row()).confirmed], [1, false]);
  assert.equal((await t.call(DEMO.ton, 'PUT', path)).status, 403, 'ดีไซเนอร์ยืนยันแทนร้านไม่ได้');
  assert.equal((await t.call(DEMO.layerlab, 'PUT', path)).status, 409, 'ร้านที่ไม่เคยส่งมอบงานให้ยืนยันไม่ได้');
  assert.equal((await t.call(DEMO.printhouse, 'PUT', `/shops/mine/partners/${DEMO.fah}`)).status, 409, 'งานที่ยังส่งไม่ครบยืนยันไม่ได้');
  assert.equal((await t.call(DEMO.printhouse, 'PUT', path)).status, 204); assert.equal((await t.call(DEMO.printhouse, 'PUT', path)).status, 204);
  assert.deepEqual((await shown()).map((p) => [p.name, p.projects]), [['PrintHouse', 1]]);
  assert.equal((await t.call(DEMO.printhouse, 'DELETE', path)).status, 204);
  assert.deepEqual(await shown(), []); assert.equal((await row()).confirmed, false);
  assert.deepEqual((await t.db.partnershipEvent.findMany({ orderBy: { id: 'asc' } })).map((e) => e.confirmed), [true, false]);
});

test('วันเปิดจอง: เจ้าของตั้งและล้างได้ก่อนเปิดจอง เลยกำหนดแล้วไม่แสดง', async () => {
  const d = await detail('drop-robot'), path = `/designs/${d.id}/open-date`, at = (days: number) => ({ opensAt: new Date(Date.now() + days * 86_400_000).toISOString() });
  assert.ok(d.opensAt, 'ข้อมูลตัวอย่างต้องมีวันเปิดจอง');
  const soon = at(5);
  assert.equal((await t.call(DEMO.mali, 'PUT', path, soon)).status, 404, 'ตั้งแทนคนอื่นไม่ได้');
  assert.equal((await t.call(DEMO.ploy, 'PUT', path, soon)).status, 403);
  for (const bad of [at(-2), at(400), { opensAt: 'x' }]) assert.equal((await t.call(DEMO.ton, 'PUT', path, bad)).status, 400);
  assert.equal((await t.call(DEMO.ton, 'PUT', path, soon)).status, 204);
  const seen = await detail('drop-robot'); assert.equal(seen.opensAt, soon.opensAt); assert.equal(seen.status, d.status);
  await t.db.design.update({ where: { id: d.id }, data: { expectedOpenAt: new Date(Date.now() - 2 * 86_400_000) } });
  assert.equal((await detail('drop-robot')).opensAt, null);
  assert.equal((await t.call(DEMO.ton, 'PUT', path, { opensAt: null })).status, 204);
  const open = await detail('drop-knight');
  assert.equal((await t.call(DEMO.ton, 'PUT', `/designs/${open.id}/open-date`, soon)).status, 409);
});

test('โพสต์หลายภาพ: ไม่เกิน 10 เรียงตามที่ส่ง แก้ลำดับได้ และใช้ภาพของโพสต์อื่นไม่ได้', async () => {
  const upload = async () => { const f = new FormData(); f.set('image', new Blob([Buffer.from('89504e470d0a1a0a00', 'hex')]), 'a.png'); return (await t.call(DEMO.fah, 'POST', '/files/images', f)).body.imageKey as string; };
  const keys = await Promise.all(Array.from({ length: 11 }, upload)), url = (k: string) => `/files/images/${k}`, body = (images: string[]) => ({ name: 'หลายภาพ', description: 'PLA', category: 'ฟิกเกอร์', ownsRights: true, images });
  for (const bad of [[], keys, [keys[0]!, keys[0]!], ['/art/rabbit-pilot.jpg'], ['../x.png'], [url(keys[0]!)]]) assert.equal((await t.call(DEMO.fah, 'POST', '/designs', body(bad))).status, 400);
  const d = (await t.call(DEMO.fah, 'POST', '/designs', body(keys.slice(0, 10)))).body, seen = async () => (await detail(d.slug, DEMO.fah));
  assert.deepEqual((await seen()).images, keys.slice(0, 10).map(url)); assert.equal((await seen()).imageUrl, url(keys[0]!));
  assert.equal((await t.call(DEMO.fah, 'PUT', `/designs/${d.id}`, body(['/art/rabbit-pilot.jpg']))).status, 400, 'ภาพของโพสต์อื่น');
  assert.equal((await t.call(DEMO.fah, 'PUT', `/designs/${d.id}`, body([url(keys[0]!), keys[0]!]))).status, 400, 'ภาพเดียวกันคนละรูปแบบ');
  assert.equal((await t.call(DEMO.fah, 'PUT', `/designs/${d.id}`, body([url(keys[3]!), keys[10]!, url(keys[0]!)]))).status, 204);
  assert.deepEqual((await seen()).images, [keys[3]!, keys[10]!, keys[0]!].map(url));
  await t.db.report.create({ data: { reporterId: DEMO.ploy, designId: d.id, reason: 'SPAM' } });
  const reported = (await t.call(DEMO.admin, 'GET', '/reports')).body.find((x: { id: string }) => x.id === d.id);
  assert.equal(reported.design.images.length, 3, 'ทีมงานต้องเห็นทุกภาพ');
});

test('แกลเลอรี่งานที่ทำร่วมกัน: เห็นหลังร้านยืนยัน และมีเฉพาะงานที่ส่งมอบแล้ว', async () => {
  const shop = await t.db.shop.findUniqueOrThrow({ where: { ownerId: DEMO.printhouse } }), get = () => t.call(null, 'GET', `/designers/${DEMO.ton}/partners/${shop.id}`), confirm = (m: string) => t.call(DEMO.printhouse, m, `/shops/mine/partners/${DEMO.ton}`);
  assert.equal((await get()).status, 404);
  await confirm('PUT');
  const { status, body } = await get(); assert.equal(status, 200);
  assert.deepEqual([body.designer.name, body.shop.name, body.designs.map((d: { slug: string }) => d.slug)], ['Ton Forge', 'PrintHouse', ['drop-astronaut']]);
  assert.deepEqual((await t.call(null, 'GET', `/shops/${shop.id}`)).body.partners, [{ id: DEMO.ton, name: 'Ton Forge', projects: 1, covers: ['/art/drop-astronaut.jpg'] }]);
  assert.equal((await t.call(null, 'GET', `/designers/${DEMO.fah}/partners/${shop.id}`)).status, 404);
  await confirm('DELETE'); assert.equal((await get()).status, 404);
  assert.deepEqual((await t.call(null, 'GET', `/shops/${shop.id}`)).body.partners, []);
});

test('หมวดเสื้อผ้า: ร้านเสนอราคาได้เฉพาะหมวดที่ผลิตได้ และถอนประเภทที่มีงานค้างไม่ได้', async () => {
  const make = (category: string, slug: string) => t.db.design.create({ data: { slug, name: slug, designerId: DEMO.mali, category, sizes: category === 'เสื้อผ้า' ? ['M'] : [], status: 'PLANNING', moderation: 'APPROVED', description: 'ทดสอบ', imageUrl: '/art/rabbit-pilot.jpg' } });
  const shirt = await make('เสื้อผ้า', 'test-shirt'), figure = await make('ฟิกเกอร์', 'test-figure'), quote = (as: string, id: string) => t.call(as, 'POST', `/designs/${id}/quotes`, { unitCostSatang: 10000, moq: 10, maxQty: 1000, leadDays: 7, terms: 'ทดสอบ' });
  const items = (await t.call(DEMO.inkgift, 'GET', `/designs?category=${encodeURIComponent('เสื้อผ้า')}`)).body.items;
  assert.ok(items.some((d: { slug: string }) => d.slug === 'test-shirt')); assert.ok(items.every((d: { category: string; viewerShop: { makes: boolean } }) => d.category === 'เสื้อผ้า' && d.viewerShop.makes));
  assert.equal((await t.call(DEMO.layerlab, 'GET', '/designs/test-shirt')).body.viewerShop.makes, false);
  assert.equal((await quote(DEMO.layerlab, shirt.id)).status, 403); assert.equal((await quote(DEMO.inkgift, figure.id)).status, 403); assert.equal((await quote(DEMO.inkgift, shirt.id)).status, 201);
  const ink = await t.db.shop.findUniqueOrThrow({ where: { ownerId: DEMO.inkgift } }), types = (v: string[]) => t.call(DEMO.admin, 'PUT', `/shops/${ink.id}/types`, { types: v });
  assert.equal((await types(['Resin'])).status, 409, 'ยังมีใบเสนอราคาเสื้อผ้า'); assert.equal((await types(['Resin', 'เสื้อผ้า'])).status, 204);
  assert.deepEqual((await t.db.shop.findUniqueOrThrow({ where: { id: ink.id } })).types.sort(), ['Resin', 'ของพรีเมียม', 'เสื้อผ้า'].sort(), 'ประเภทที่พักไว้ต้องไม่หาย');
  await t.db.quote.deleteMany({ where: { designId: { in: [shirt.id, figure.id] } } }); await t.db.design.deleteMany({ where: { id: { in: [shirt.id, figure.id] } } });
});

test('เปลี่ยนหมวดแล้วร้านที่ผลิตหมวดใหม่ไม่ได้หลุดจากรายชื่อร้านที่สนใจ', async () => {
  const d = await t.db.design.create({ data: { slug: 'test-switch', name: 'test-switch', designerId: DEMO.mali, category: 'เสื้อผ้า', status: 'VALIDATION', moderation: 'APPROVED', description: 'ทดสอบ', imageUrl: '/art/rabbit-pilot.jpg' } });
  const want = (as: string) => t.call(as, 'PUT', `/designs/${d.id}/production-interest`); assert.equal((await want(DEMO.layerlab)).status, 403); assert.equal((await want(DEMO.printhouse)).status, 403);
  await t.db.shop.update({ where: { ownerId: DEMO.inkgift }, data: { types: ['เสื้อผ้า'] } }); assert.equal((await want(DEMO.inkgift)).status, 204);
  const { status } = await t.call(DEMO.mali, 'PUT', `/designs/${d.id}`, { name: 'x', description: 'x', category: 'ฟิกเกอร์', ownsRights: true }); assert.equal(status, 204);
  assert.equal(await t.db.productionInterest.count({ where: { designId: d.id } }), 0); await t.db.design.delete({ where: { id: d.id } });
});

test('ของพรีเมียมพักไว้: ไม่มี endpoint และสมัครประเภทนี้ไม่ได้', async () => {
  for (const path of ['/premium/posts', '/premium/shops', '/hire/jobs']) assert.equal((await t.call(null, 'GET', path)).status, 404);
  const form = { name: 'ร้านพักไว้', types: ['ของพรีเมียม'], description: '', material: 'ผ้า', leadDays: 14, facebook: '', instagram: '', line: '', website: '', phone: '081-234-5678', agreed: true };
  assert.equal((await t.call(demoId(158), 'PUT', '/shops/application', form)).status, 400);
});

test('ไซซ์เสื้อผ้า: ต้องกำหนดตอนโพสต์ เลือกตอนจอง และร้านเห็นยอดแยกตามไซซ์', async () => {
  const image = async () => { const f = new FormData(); f.set('image', new Blob([Buffer.from('89504e470d0a1a0a00', 'hex')]), 'a.png'); return (await t.call(DEMO.mali, 'POST', '/files/images', f)).body.imageKey as string; };
  const post = async (extra: object) => t.call(DEMO.mali, 'POST', '/designs', { name: 'เสื้อทดสอบไซซ์', description: 'ผ้าฝ้าย', category: 'เสื้อผ้า', images: [await image()], ownsRights: true, ...extra });
  for (const bad of [{}, { sizes: [] }, { sizes: ['ใหญ่มาก'] }]) assert.equal((await post(bad)).status, 400);
  const figure = (await post({ category: 'ฟิกเกอร์', sizes: ['M'] })).body; assert.deepEqual((await t.db.design.findUniqueOrThrow({ where: { id: figure.id } })).sizes, []);
  const d = (await post({ sizes: ['L', 'S', 'M', 'M'] })).body; assert.deepEqual((await t.call(DEMO.mali, 'GET', `/designs/${d.slug}`)).body.sizes, ['S', 'M', 'L']);
  await t.db.shop.update({ where: { ownerId: DEMO.inkgift }, data: { types: ['เสื้อผ้า'] } }); await t.db.design.update({ where: { id: d.id }, data: { status: 'PLANNING', moderation: 'APPROVED', sizes: [] } });
  const quote = () => t.call(DEMO.inkgift, 'POST', `/designs/${d.id}/quotes`, { unitCostSatang: 10000, moq: 3, maxQty: 1000, leadDays: 7, terms: 'x' });
  assert.equal((await quote()).status, 409, 'ยังไม่มีไซซ์'); await t.db.design.update({ where: { id: d.id }, data: { sizes: ['S', 'M', 'L'] } });
  const q = (await quote()).body, c = (await t.call(DEMO.mali, 'POST', '/campaigns', { quoteId: q.id, priceSatang: 30000, goal: 3, closesAt: new Date(Date.now() + 86_400_000).toISOString(), sampleConfirmed: true })).body; assert.ok(c.id);
  for (const bad of [{}, { size: 'XL' }, { size: 'x' }]) assert.equal((await order(DEMO.ploy, c.id, bad)).status, 400, JSON.stringify(bad));
  const pay = async (as: string, extra: object) => { const r = await order(as, c.id, extra); assert.equal(r.status, 201); assert.ok((await t.call(as, 'POST', `/payments/${r.body.paymentId}/simulate`, { outcome: 'SUCCEEDED' })).status < 300); return r.body.id as string; };
  const first = await pay(DEMO.ploy, { size: 'M', quantity: 2 }); await pay(DEMO.nim, { size: 'S' }); await pay(DEMO.ploy, { size: 'M' }); await order(DEMO.nim, c.id, { size: 'L' });
  assert.equal((await t.call(DEMO.ploy, 'GET', `/orders/${first}`)).body.size, 'M');
  const want = [{ variant: null, size: 'S', quantity: 1 }, { variant: null, size: 'M', quantity: 3 }]; assert.deepEqual((await t.call(DEMO.inkgift, 'GET', '/campaigns/mine')).body.find((x: { id: string }) => x.id === c.id).options, want);
  assert.equal((await t.call(DEMO.admin, 'POST', `/campaigns/${c.id}/close`)).body.status, 'PRODUCTION');
  const list = (await t.call(DEMO.inkgift, 'GET', `/campaigns/${c.id}/shipments`)).body; assert.deepEqual(list.options, want); assert.deepEqual(list.items.map((o: { size: string }) => o.size).sort(), ['M', 'M', 'S']);
});

test('รูปแบบสินค้า: ใส่ชื่อและภาพปกแยกจากภาพโพสต์ เลือกตอนจอง และร้านเห็นยอดแยกรูปแบบกับไซซ์', async () => {
  const image = async () => { const f = new FormData(); f.set('image', new Blob([Buffer.from('89504e470d0a1a0a00', 'hex')]), 'a.png'); return (await t.call(DEMO.mali, 'POST', '/files/images', f)).body.imageKey as string; };
  const images = await Promise.all(Array.from({ length: 10 }, image)), cover = await image(), base = { name: 'เสื้อหลายสี', description: 'ผ้าฝ้าย', category: 'เสื้อผ้า', sizes: ['S', 'M'], ownsRights: true };
  const post = (variants: unknown) => t.call(DEMO.mali, 'POST', '/designs', { ...base, images, variants }), named = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `สี ${i}` }));
  for (const bad of [named(1), named(11), [{ name: 'ดำ' }, { name: ' ดำ ' }], [{ name: 'Red' }, { name: 'red' }], [{ name: 'ดำ' }, { name: ' ' }], [{ name: 'ดำ' }, { name: 'ก'.repeat(31) }], [{ name: 'ดำ' }, { name: 'ขาว', image: '../x.png' }], [{ name: 'ดำ' }, { name: 'ขาว', image: '/art/rabbit-pilot.jpg' }]])
    assert.equal((await post(bad)).status, 400, JSON.stringify(bad));
  const d = (await post([{ name: 'ขาว', image: cover }, { name: 'ดำ' }])).body, seen = async () => (await t.call(DEMO.mali, 'GET', `/designs/${d.slug}`)).body, url = `/files/images/${cover}`;
  assert.deepEqual((await seen()).variants, [{ name: 'ขาว', imageUrl: url }, { name: 'ดำ', imageUrl: null }]); assert.equal((await seen()).images.length, 10);
  assert.deepEqual((await t.call(DEMO.admin, 'GET', '/designs/pending')).body.find((x: { id: string }) => x.id === d.id).variants.map((v: { name: string }) => v.name), ['ขาว', 'ดำ'], 'ทีมงานต้องเห็นก่อนอนุมัติ');
  const put = (extra: object) => t.call(DEMO.mali, 'PUT', `/designs/${d.id}`, { ...base, ...extra });
  assert.equal((await put({})).status, 204); assert.equal((await seen()).variants.length, 2, 'ไม่ส่งมา = ใช้ของเดิม');
  assert.equal((await put({ variants: [] })).status, 204); assert.deepEqual((await seen()).variants, []);
  assert.equal((await put({ variants: [{ name: 'ขาว', image: url }, { name: 'ดำ' }] })).status, 400, 'ภาพที่ไม่ใช่ของโพสต์นี้แล้วใช้ไม่ได้');
  assert.equal((await put({ variants: [{ name: 'ดำ' }, { name: 'ขาว', image: cover }] })).status, 204);
  assert.equal((await put({ variants: [{ name: 'ดำ' }, { name: 'ขาว', image: url }] })).status, 204); assert.deepEqual((await seen()).variants, [{ name: 'ดำ', imageUrl: null }, { name: 'ขาว', imageUrl: url }]);

  await t.db.shop.update({ where: { ownerId: DEMO.inkgift }, data: { types: ['เสื้อผ้า'] } }); await t.db.design.update({ where: { id: d.id }, data: { status: 'PLANNING', moderation: 'APPROVED' } });
  const q = (await t.call(DEMO.inkgift, 'POST', `/designs/${d.id}/quotes`, { unitCostSatang: 10000, moq: 3, maxQty: 1000, leadDays: 7, terms: 'x' })).body;
  assert.equal((await put({ variants: [] })).status, 409, 'มีใบเสนอราคาแล้วแก้รูปแบบไม่ได้');
  const c = (await t.call(DEMO.mali, 'POST', '/campaigns', { quoteId: q.id, priceSatang: 30000, goal: 3, closesAt: new Date(Date.now() + 86_400_000).toISOString(), sampleConfirmed: true })).body;
  for (const bad of [{}, { variant: 'แดง' }]) assert.equal((await order(DEMO.ploy, c.id, { size: 'M', ...bad })).status, 400, JSON.stringify(bad));
  const buy = async (as: string, extra: object) => { const r = await order(as, c.id, extra); assert.equal(r.status, 201); await pay(as, r.body.paymentId); return (await t.call(as, 'GET', `/orders/${r.body.id}`)).body; };
  const white = await buy(DEMO.ploy, { variant: 'ขาว', size: 'M', quantity: 2 }), black = await buy(DEMO.nim, { variant: 'ดำ', size: 'M' }); await buy(DEMO.ploy, { variant: 'ขาว', size: 'S' });
  assert.deepEqual([white.variant, white.design.imageUrl, black.design.imageUrl], ['ขาว', url, `/files/images/${images[0]}`]);
  const want = [{ variant: 'ดำ', size: 'M', quantity: 1 }, { variant: 'ขาว', size: 'S', quantity: 1 }, { variant: 'ขาว', size: 'M', quantity: 2 }];
  assert.deepEqual((await t.call(DEMO.inkgift, 'GET', '/campaigns/mine')).body.find((x: { id: string }) => x.id === c.id).options, want);
  assert.equal((await t.call(DEMO.admin, 'POST', `/campaigns/${c.id}/close`)).body.status, 'PRODUCTION');
  assert.deepEqual((await t.call(DEMO.inkgift, 'GET', `/campaigns/${c.id}/shipments`)).body.options, want);
});
