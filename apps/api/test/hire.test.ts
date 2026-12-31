import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { PRODUCTION_TERMS } from '@printdrop/shared';
import { DEMO } from '../src/seed.js';
import { start } from './harness.js';

let t: Awaited<ReturnType<typeof start>>;
before(async () => { t = await start(5445, { ENABLE_HIRE: 'true' }); });
after(() => t?.stop());

const png = Buffer.from('89504e470d0a1a0a00', 'hex'), stl = () => { const b = Buffer.alloc(184); b.writeUInt32LE(2, 80); return b; };
const send = (as: string | null, path: string, data: Buffer, name: string) => { const f = new FormData(); f.set('file', new Blob([new Uint8Array(data)]), name); return t.call(as, 'POST', path, f); };
const image = async (as: string, data = png, name = 'a.png') => (await send(as, '/attachments', data, name)).body.id as string;
const raw = async (as: string | null, path: string) => {
  const token = as && (await t.call(null, 'POST', '/auth/dev-login', { userId: as })).body.token;
  const r = await fetch(t.base + path, { headers: token ? { authorization: `Bearer ${token}` } : {} }); return { status: r.status, type: r.headers.get('content-type'), cache: r.headers.get('cache-control'), data: Buffer.from(await r.arrayBuffer()) };
};
const body = async (as: string, extra = {}) => ({ title: 'ขาตั้งกล้อง', description: 'พิมพ์สีดำ', category: 'ของตั้งโต๊ะ', quantity: 20, neededBy: '2099-01-31', budgetSatang: 500_000, contact: 'LINE: ploy-test', images: [await image(as)], ownsRights: true, ...extra });
const job = (id: string) => `/hire/jobs/${id}`;
const view = (as: string | null, id: string) => t.call(as, 'GET', job(id));
const moderate = (id: string, input: object) => t.call(DEMO.admin, 'POST', `${job(id)}/moderate`, input);
const offer = (as: string, id: string, extra = {}) => t.call(as, 'PUT', `${job(id)}/offer`, { totalSatang: 400_000, leadDays: 10, message: 'รวมค่าส่ง', revision: 0, ...extra });
const reset = () => t.db.hireJob.updateMany({ data: { status: 'CLOSED' } });
/** งานของ Ploy ที่ทีมงานอนุมัติแล้ว */
async function opened(as = DEMO.ploy, extra = {}) {
  await reset();
  const r = await t.call(as, 'POST', '/hire/jobs', await body(as, extra)); assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal((await moderate(r.body.id, { approve: true, revision: 0 })).status, 204);
  return r.body.id as string;
}
const listed = async (as: string) => (await t.call(as, 'GET', '/hire/jobs')).body.items.map((j: { id: string }) => j.id) as string[];

test('ร้านเห็นงานหลังทีมงานอนุมัติเท่านั้น คนอื่นไม่เห็น และแก้แล้วต้องตรวจใหม่', async () => {
  await reset();
  const { status, body: { id } } = await t.call(DEMO.ploy, 'POST', '/hire/jobs', await body(DEMO.ploy)); assert.equal(status, 201);
  const [img] = (await view(DEMO.ploy, id)).body.images as string[], picture = `/hire/images/${img}`;
  assert.equal((await view(DEMO.ploy, id)).body.state, 'PENDING'); assert.deepEqual(await listed(DEMO.layerlab), []); assert.equal((await view(DEMO.layerlab, id)).status, 404); assert.equal((await raw(DEMO.layerlab, picture)).status, 404);
  assert.equal((await t.call(DEMO.admin, 'GET', '/hire/jobs/pending')).body.length, 1); assert.equal((await raw(DEMO.admin, picture)).status, 200);
  assert.equal((await t.call(DEMO.layerlab, 'POST', `${job(id)}/moderate`, { approve: true, revision: 0 })).status, 403);
  assert.equal((await moderate(id, { approve: false, revision: 0, reason: 'ภาพไม่ชัด' })).status, 204); assert.equal((await view(DEMO.ploy, id)).body.rejection, 'ภาพไม่ชัด');
  assert.equal((await t.call(DEMO.mali, 'PUT', job(id), await body(DEMO.mali))).status, 404);
  assert.equal((await t.call(DEMO.ploy, 'PUT', job(id), await body(DEMO.ploy, { images: [img] }))).status, 204);
  assert.equal((await moderate(id, { approve: true, revision: 0 })).status, 409, 'ต้องอนุมัติฉบับล่าสุด'); assert.equal((await moderate(id, { approve: true, revision: 1 })).status, 204);
  assert.deepEqual(await listed(DEMO.layerlab), [id]); assert.deepEqual(await listed(DEMO.admin), [id]);
  const seen = await raw(DEMO.layerlab, picture); assert.deepEqual([seen.status, seen.type, seen.cache], [200, 'image/png', 'private, no-store']);
  for (const [as, code] of [[null, 401], [DEMO.mali, 404], [DEMO.ton, 404]] as const) { assert.equal((await view(as, id)).status, code); assert.equal((await raw(as, picture)).status, code); }
  for (const as of [null, DEMO.ploy, DEMO.mali]) assert.equal((await t.call(as, 'GET', '/hire/jobs')).status, as ? 403 : 401);
  assert.equal((await t.call(DEMO.layerlab, 'GET', `/attachments/${img}`)).status, 404, 'เส้นทางไฟล์แนบต้องไม่เปิดภาพงาน');
  assert.equal((await moderate(id, { approve: false, revision: 1, reason: 'มีคนแจ้งลิขสิทธิ์' })).status, 204); assert.equal((await view(DEMO.layerlab, id)).status, 404);
});

test('ร้านเห็นเฉพาะหมวดที่ผลิตได้ และร้านที่ยังไม่ยืนยันไม่เห็นอะไร', async () => {
  const id = await opened(DEMO.mali, { category: 'เสื้อผ้า' });
  assert.deepEqual(await listed(DEMO.inkgift), [id]); assert.deepEqual(await listed(DEMO.layerlab), []); assert.equal((await view(DEMO.layerlab, id)).status, 404); assert.equal((await offer(DEMO.layerlab, id)).status, 404);
  await t.db.shop.update({ where: { ownerId: DEMO.inkgift }, data: { verified: false } });
  try { for (const path of ['/hire/jobs', job(id)]) assert.equal((await t.call(DEMO.inkgift, 'GET', path)).status, 403); assert.equal((await offer(DEMO.inkgift, id)).status, 403); }
  finally { await t.db.shop.update({ where: { ownerId: DEMO.inkgift }, data: { verified: true } }); }
});

test('ข้อมูลที่ร้านเห็น: ไม่มีราคาของร้านอื่น และไม่มีชื่อกับช่องทางติดต่อจนกว่าจะถูกเลือก', async () => {
  const id = await opened(); assert.equal((await send(DEMO.ploy, `${job(id)}/files`, stl(), 'ขา.STL')).status, 201);
  assert.equal((await offer(DEMO.layerlab, id)).status, 204); assert.equal((await offer(DEMO.printhouse, id, { totalSatang: 300_000, message: 'ราคาลับ' })).status, 204);
  const lab = (await view(DEMO.layerlab, id)).body;
  assert.deepEqual([lab.as, lab.owner, lab.contact, lab.offers, lab.offered, lab.offerList.length, lab.offerList[0].totalSatang, lab.fileCount, lab.files], ['SHOP', null, null, null, true, 1, 400_000, 1, []]);
  for (const path of [job(id), '/hire/jobs', '/hire/offers/mine']) { const text = JSON.stringify((await t.call(DEMO.layerlab, 'GET', path)).body); assert.ok(!/ราคาลับ|300000|ploy-test|Ploy/.test(text), path); }
  assert.equal((await t.call(DEMO.ploy, 'PUT', job(id), await body(DEMO.ploy))).status, 409, 'มีราคาแล้วแก้ไม่ได้');
  const owner = (await view(DEMO.ploy, id)).body; assert.deepEqual(owner.offerList.map((o: { totalSatang: number }) => o.totalSatang), [300_000, 400_000]); assert.ok(owner.offerList.every((o: { shop: { contacts: unknown } }) => o.shop.contacts === null));
  const admin = (await view(DEMO.admin, id)).body; assert.deepEqual([admin.offers, admin.offerList, admin.contact, admin.files], [2, [], null, []]);

  const pick = owner.offerList[1], file = owner.files[0].id, choose = (as: string, revision = pick.revision) => t.call(as, 'POST', `${job(id)}/choose`, { offerId: pick.id, revision });
  assert.equal((await raw(DEMO.layerlab, `/hire/files/${file}`)).status, 404); assert.equal((await choose(DEMO.mali)).status, 404);
  assert.equal((await offer(DEMO.layerlab, id, { totalSatang: 450_000 })).status, 204); assert.equal((await choose(DEMO.ploy)).status, 409, 'ราคาเปลี่ยนหลังลูกค้าเห็น');
  assert.equal((await choose(DEMO.ploy, 1)).status, 204); assert.equal((await choose(DEMO.ploy, 1)).status, 409);

  const won = (await view(DEMO.layerlab, id)).body; assert.deepEqual([won.state, won.contact, won.files, won.termsAcceptedAt], ['CHOSEN', 'LINE: ploy-test', [], null]); assert.ok(won.owner);
  assert.ok((await view(DEMO.ploy, id)).body.offerList.find((o: { chosen: boolean }) => o.chosen).shop.contacts);
  assert.equal((await raw(DEMO.layerlab, `/hire/files/${file}`)).status, 403, 'ต้องยอมรับข้อตกลงก่อน');
  assert.equal((await t.call(DEMO.printhouse, 'POST', `${job(id)}/terms`, { terms: PRODUCTION_TERMS })).status, 404); assert.equal((await t.call(DEMO.layerlab, 'POST', `${job(id)}/terms`, { terms: 'x' })).status, 400);
  assert.equal((await t.call(DEMO.layerlab, 'POST', `${job(id)}/terms`, { terms: PRODUCTION_TERMS })).status, 204); assert.equal((await view(DEMO.layerlab, id)).body.files[0].name, 'ขา.stl');
  assert.equal((await view(DEMO.ploy, id)).body.files[0].downloadedAt, null); assert.deepEqual((await raw(DEMO.layerlab, `/hire/files/${file}`)).data, stl()); assert.ok((await view(DEMO.ploy, id)).body.files[0].downloadedAt);

  assert.equal((await view(DEMO.printhouse, id)).status, 404, 'ร้านที่ไม่ถูกเลือกต้องเปิดงานไม่ได้อีก'); assert.equal((await raw(DEMO.printhouse, `/hire/images/${owner.images[0]}`)).status, 404); assert.equal((await raw(DEMO.printhouse, `/hire/files/${file}`)).status, 404); assert.equal((await raw(DEMO.admin, `/hire/files/${file}`)).status, 403);
  const outcome = async (as: string) => { const o = (await t.call(as, 'GET', '/hire/offers/mine')).body.items[0]; return [o.outcome, o.open]; };
  assert.deepEqual(await outcome(DEMO.printhouse), ['LOST', false]); assert.deepEqual(await outcome(DEMO.layerlab), ['CHOSEN', true]);
  assert.equal((await offer(DEMO.layerlab, id)).status, 409); assert.equal((await t.call(DEMO.layerlab, 'DELETE', `${job(id)}/offer`)).status, 409);
  assert.equal((await t.call(DEMO.ploy, 'POST', `${job(id)}/close`)).status, 204); assert.equal((await t.call(DEMO.ploy, 'POST', `${job(id)}/close`)).status, 409);
  assert.equal((await view(DEMO.layerlab, id)).status, 404); assert.equal((await raw(DEMO.layerlab, `/hire/files/${file}`)).status, 404); assert.equal((await send(DEMO.ploy, `${job(id)}/files`, stl(), 'a.stl')).status, 409);
});

test('ปิดรับราคาเองหลัง 14 วัน แต่ยังเลือกหรือถอนราคาที่เสนอไว้ได้', async () => {
  const id = await opened(), { closesAt } = await t.db.hireJob.findUniqueOrThrow({ where: { id } }); assert.ok(Math.abs(+closesAt! - Date.now() - 14 * 86_400_000) < 60_000);
  assert.equal((await offer(DEMO.layerlab, id)).status, 204); assert.equal((await offer(DEMO.printhouse, id)).status, 204);
  await t.db.hireJob.update({ where: { id }, data: { closesAt: new Date(Date.now() - 1000) } });
  assert.equal((await view(DEMO.ploy, id)).body.state, 'EXPIRED'); assert.deepEqual(await listed(DEMO.layerlab), []); assert.equal((await offer(DEMO.layerlab, id)).status, 409);
  assert.equal((await t.call(DEMO.printhouse, 'DELETE', `${job(id)}/offer`)).status, 204); assert.equal((await view(DEMO.printhouse, id)).status, 404);
  const [o] = (await view(DEMO.ploy, id)).body.offerList; assert.equal((await t.call(DEMO.ploy, 'POST', `${job(id)}/choose`, { offerId: o.id, revision: 0 })).status, 204);
});

test('เปิดพร้อมกันได้ 3 งานแม้กดส่งพร้อมกัน และงานที่ปิดแล้วไม่นับ', async () => {
  await reset();
  const bodies = await Promise.all(Array.from({ length: 5 }, () => body(DEMO.ploy))), sent = await Promise.all(bodies.map((b) => t.call(DEMO.ploy, 'POST', '/hire/jobs', b)));
  assert.deepEqual(sent.map((r) => r.status).sort(), [201, 201, 201, 409, 409]);
  const id = sent.find((r) => r.status === 201)!.body.id;
  assert.equal((await t.call(DEMO.ploy, 'PUT', job(id), await body(DEMO.ploy))).status, 204, 'แก้งานเดิมได้แม้ครบจำนวน');
  assert.equal((await t.call(DEMO.ploy, 'POST', `${job(id)}/close`)).status, 204); assert.equal((await t.call(DEMO.ploy, 'POST', '/hire/jobs', await body(DEMO.ploy))).status, 201);
});

test('ข้อมูลที่ไม่ถูกต้อง ไฟล์ของคนอื่น และบทบาทที่โพสต์ไม่ได้', async () => {
  await reset();
  const pdf = await image(DEMO.ploy, Buffer.from('%PDF-1.4 test'), 'a.pdf'), foreign = await image(DEMO.mali);
  for (const bad of [{ images: [] }, { images: [pdf] }, { images: [foreign] }, { neededBy: '2020-01-01' }, { neededBy: 'x' }, { quantity: 0 }, { budgetSatang: 0 }, { contact: ' ' }, { ownsRights: false }, { category: 'อาวุธ' }]) assert.equal((await t.call(DEMO.ploy, 'POST', '/hire/jobs', await body(DEMO.ploy, bad))).status, 400, JSON.stringify(bad));
  assert.equal(await t.db.hireJob.count({ where: { ownerId: DEMO.ploy, status: 'OPEN' } }), 0, 'ไม่ผ่านแล้วต้องไม่มีงานค้าง');
  for (const as of [DEMO.layerlab, DEMO.admin]) assert.equal((await t.call(as, 'POST', '/hire/jobs', await body(DEMO.ploy))).status, 403);
  const id = await opened(DEMO.ploy, { budgetSatang: null });
  assert.equal((await send(DEMO.mali, `${job(id)}/files`, stl(), 'a.stl')).status, 404); assert.equal((await send(DEMO.ploy, `${job(id)}/files`, png, 'a.stl')).status, 400);
  assert.equal((await offer(DEMO.layerlab, id, { revision: 5 })).status, 409, 'คิดราคาจากโพสต์ฉบับเก่าไม่ได้');
  // ผู้ซื้อที่โพสต์ไว้แล้วกลายเป็นร้าน ยังเป็นเจ้าของงานเดิม และเสนอราคาให้ตัวเองไม่ได้
  await t.db.hireJob.update({ where: { id }, data: { ownerId: DEMO.layerlab } });
  assert.deepEqual(await listed(DEMO.layerlab), []); assert.equal((await offer(DEMO.layerlab, id)).status, 403); assert.equal((await view(DEMO.layerlab, id)).body.as, 'OWNER');
});

test('ภาพของงานไม่ถูกลบตามไฟล์ที่ยังไม่ได้แนบ และเอาออกแล้วไฟล์หาย', async () => {
  const id = await opened(), [old] = (await view(DEMO.ploy, id)).body.images as string[];
  await t.db.privateFile.update({ where: { id: old! }, data: { createdAt: new Date(Date.now() - 3 * 86_400_000) } });
  const fresh = await image(DEMO.ploy); assert.equal((await raw(DEMO.ploy, `/hire/images/${old}`)).status, 200);
  assert.equal((await t.call(DEMO.ploy, 'PUT', job(id), await body(DEMO.ploy, { images: [fresh] }))).status, 204); assert.equal((await raw(DEMO.ploy, `/hire/images/${old}`)).status, 404); assert.equal(await t.db.privateFile.count({ where: { id: old! } }), 0);
});

test('งานจ้างผลิตไม่แตะยอดจองและไม่ขึ้นฟีด', async () => {
  const before = [await t.db.order.count(), await t.db.design.count(), (await t.call(null, 'GET', '/designs')).body.items.length], id = await opened(); assert.equal((await offer(DEMO.layerlab, id)).status, 204);
  assert.deepEqual([await t.db.order.count(), await t.db.design.count(), (await t.call(null, 'GET', '/designs')).body.items.length], before);
});
