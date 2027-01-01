import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { PRODUCTION_TERMS } from '@printdrop/shared';
import { DEMO } from '../src/seed.js';
import { start } from './harness.js';

let t: Awaited<ReturnType<typeof start>>;
before(async () => { t = await start(5444); });
after(() => t?.stop());

const stl = (n = 2) => { const b = Buffer.alloc(84 + n * 50); b.writeUInt32LE(n, 80); return b; };
const upload = (as: string | null, designId: string, data: Buffer | string = stl(), name = 'cat.stl') => { const f = new FormData(); f.set('file', new Blob([typeof data === 'string' ? data : new Uint8Array(data)]), name); return t.call(as, 'POST', `/production/${designId}/files`, f); };
const view = (as: string | null, id: string) => t.call(as, 'GET', `/production/${id}`);
const accept = (as: string, id: string, terms: string = PRODUCTION_TERMS) => t.call(as, 'POST', `/production/${id}/accept`, { terms });
/** โหลดไฟล์จริง เพราะ call อ่านคำตอบเป็น JSON */
async function download(as: string | null, id: string) {
  const token = as && (await (await fetch(t.base + '/auth/dev-login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: as }) })).json()).token;
  const r = await fetch(`${t.base}/production/files/${id}`, { headers: token ? { authorization: `Bearer ${token}` } : {} }); return { status: r.status, headers: r.headers, data: Buffer.from(await r.arrayBuffer()) };
}
/** ผลงานของ Mali ขั้นหาร้านผลิต มีใบเสนอราคาจาก LayerLab และ PrintHouse */
async function planning() {
  const d = await t.db.design.create({ data: { slug: `p-${Math.random().toString(36).slice(2)}`, designerId: DEMO.mali, name: 'งานทดสอบ', description: 'x', category: 'ฟิกเกอร์', imageUrl: '/art/rabbit-pilot.jpg', status: 'PLANNING', moderation: 'APPROVED' } });
  const quote = async (as: string) => { const r = await t.call(as, 'POST', `/designs/${d.id}/quotes`, { unitCostSatang: 1000, moq: 1, maxQty: 1000, leadDays: 5, terms: 'x' }); assert.equal(r.status, 201); return r.body.id as string; };
  return { id: d.id, slug: d.slug, a: await quote(DEMO.layerlab), b: await quote(DEMO.printhouse) };
}

test('ใส่ไฟล์ผลิตได้เฉพาะเจ้าของ และเนื้อไฟล์ต้องตรงกับนามสกุล', async () => {
  const d = await planning();
  for (const [as, status] of [[null, 401], [DEMO.ploy, 403], [DEMO.layerlab, 403], [DEMO.ton, 404]] as const) assert.equal((await upload(as, d.id)).status, status);
  for (const [data, name] of [['<html>', 'a.stl'], [stl().subarray(0, 100), 'a.stl'], [stl(), 'a.exe'], [stl(), 'a'], [stl(), 'a.png'], ['v x', 'a.obj'], ['', 'a.pdf']] as const) assert.equal((await upload(DEMO.mali, d.id, data as Buffer, name)).status, 400, name);
  for (const [data, name] of [[stl(), 'แมว.STL'], ['solid x\nfacet normal 0 0 1', 'b.stl'], ['v 1.0 2.0 3.0', 'c.obj'], ['ISO-10303-21;\nHEADER;', 'd.step'], ['PK\x03\x04aaaaaa', 'e.3mf'], ['%PDF-1.7 aaa', 'f.pdf']] as const) assert.equal((await upload(DEMO.mali, d.id, data as Buffer, name)).status, 201, name);
  assert.equal((await view(DEMO.mali, d.id)).body.files[0].name, 'แมว.stl');
  const more = await Promise.all(Array.from({ length: 6 }, () => upload(DEMO.mali, d.id))); assert.equal(more.filter((r) => r.status === 201).length, 4, 'ไม่เกิน 10 ไฟล์แม้ส่งพร้อมกัน');
});

test('ก่อนเปิดจอง เฉพาะร้านที่ดีไซเนอร์เปิดให้และยอมรับข้อตกลงแล้วจึงโหลดได้ พร้อมจดประวัติ', async () => {
  const d = await planning(), { id } = (await upload(DEMO.mali, d.id)).body;
  const files = async (as: string) => (await t.call(as, 'GET', `/designs/${d.slug}`)).body.viewerShop.files;
  assert.equal((await view(DEMO.layerlab, d.id)).status, 404); assert.equal(await files(DEMO.layerlab), false);
  assert.equal((await t.call(DEMO.ton, 'PUT', `/production/quotes/${d.a}`)).status, 404); assert.equal((await t.call(DEMO.mali, 'PUT', `/production/quotes/${d.a}`)).status, 204);
  assert.equal(await files(DEMO.layerlab), true); assert.equal(await files(DEMO.printhouse), false);
  assert.equal((await download(DEMO.layerlab, id)).status, 403, 'ยังไม่ยอมรับข้อตกลง');
  assert.equal((await accept(DEMO.layerlab, d.id, 'อย่างอื่น')).status, 400); assert.equal((await accept(DEMO.printhouse, d.id)).status, 404);
  for (let i = 0; i < 2; i++) assert.equal((await accept(DEMO.layerlab, d.id)).status, 204);
  const got = await download(DEMO.layerlab, id); assert.equal(got.status, 200); assert.deepEqual(got.data, stl()); assert.match(got.headers.get('content-disposition')!, /^attachment/); assert.match(got.headers.get('cache-control')!, /no-store/);
  for (const [as, status] of [[null, 401], [DEMO.ploy, 403], [DEMO.admin, 403], [DEMO.printhouse, 404], [DEMO.ton, 404]] as const) assert.equal((await download(as, id)).status, status);
  assert.equal((await download(DEMO.mali, id)).status, 200);
  const own = (await view(DEMO.mali, d.id)).body; assert.deepEqual(own.downloads.map((x: { shop: string; file: string }) => [x.shop, x.file]), [['LayerLab', 'cat.stl']], 'จดเฉพาะการโหลดของร้านที่สำเร็จ'); assert.ok(own.shops.find((s: { quoteId: string }) => s.quoteId === d.a).acceptedAt);
  const seen = (await view(DEMO.layerlab, d.id)).body; assert.deepEqual([seen.shops, seen.downloads], [[], []], 'ร้านไม่เห็นร้านอื่น');
  assert.equal((await t.call(DEMO.mali, 'DELETE', `/production/quotes/${d.a}`)).status, 204); assert.equal((await download(DEMO.layerlab, id)).status, 404, 'ปิดสิทธิ์มีผลทันที');
});

test('เปิดจองแล้วเฉพาะร้านที่ได้งานโหลดได้ และหมดสิทธิ์เมื่อส่งมอบครบ', async () => {
  const d = await planning(), { id } = (await upload(DEMO.mali, d.id)).body;
  await t.call(DEMO.mali, 'PUT', `/production/quotes/${d.b}`); await accept(DEMO.printhouse, d.id); assert.equal((await download(DEMO.printhouse, id)).status, 200);
  assert.equal((await t.call(DEMO.mali, 'POST', '/campaigns', { quoteId: d.a, priceSatang: 2000, goal: 1, closesAt: new Date(Date.now() + 86_400_000).toISOString(), sampleConfirmed: true })).status, 201);
  assert.equal((await download(DEMO.printhouse, id)).status, 404, 'ร้านที่ไม่ได้งานหมดสิทธิ์'); assert.equal((await t.call(DEMO.mali, 'PUT', `/production/quotes/${d.b}`)).status, 409);
  await accept(DEMO.layerlab, d.id);
  for (const status of ['PREORDER', 'PRODUCTION', 'SHIPPING'] as const) { await t.db.design.update({ where: { id: d.id }, data: { status } }); assert.equal((await download(DEMO.layerlab, id)).status, 200, status); }
  for (const status of ['COMPLETED', 'REFUNDED', 'CANCELLED'] as const) { await t.db.design.update({ where: { id: d.id }, data: { status } }); assert.equal((await download(DEMO.layerlab, id)).status, 404, status); assert.equal((await upload(DEMO.mali, d.id)).status, 409); assert.equal((await t.call(DEMO.mali, 'DELETE', `/production/files/${id}`)).status, 409); }
});

test('ลบไฟล์แล้วโหลดไม่ได้ แต่ประวัติยังอยู่ และโพสต์ที่ถูกซ่อนเปิดไฟล์ไม่ได้', async () => {
  const d = await planning(), { id } = (await upload(DEMO.mali, d.id)).body, { id: keep } = (await upload(DEMO.mali, d.id)).body;
  await t.call(DEMO.mali, 'PUT', `/production/quotes/${d.a}`); await accept(DEMO.layerlab, d.id); await download(DEMO.layerlab, id);
  assert.equal((await t.call(DEMO.ton, 'DELETE', `/production/files/${id}`)).status, 404); assert.equal((await t.call(DEMO.mali, 'DELETE', `/production/files/${id}`)).status, 204);
  assert.equal((await download(DEMO.layerlab, id)).status, 404); const v = (await view(DEMO.mali, d.id)).body; assert.deepEqual([v.files.length, v.downloads.length], [1, 1]);
  await t.db.design.update({ where: { id: d.id }, data: { moderation: 'REJECTED' } }); assert.equal((await download(DEMO.layerlab, keep)).status, 404); assert.equal((await download(DEMO.mali, keep)).status, 200);
});
