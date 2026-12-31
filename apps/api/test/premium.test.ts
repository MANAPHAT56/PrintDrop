import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { DEMO } from '../src/seed.js';
import { start } from './harness.js';

let t: Awaited<ReturnType<typeof start>>, ink = '', house = '';
before(async () => { t = await start(5442, { ENABLE_PREMIUM: 'true' }); const shops = await t.db.shop.findMany(); ink = shops.find((s) => s.ownerId === DEMO.inkgift)!.id; house = shops.find((s) => s.ownerId === DEMO.printhouse)!.id; });
after(() => t?.stop());
const png = Buffer.from('89504e470d0a1a0a00', 'hex'), field = (id: string, type = 'TEXT', extra = {}) => ({ id, label: `ช่อง ${id}`, type, required: true, options: [], ...extra });
const upload = async (as: string | null, data: Buffer = png, name = 'โลโก้.exe') => { const f = new FormData(); f.set('file', new Blob([new Uint8Array(data)]), name); return t.call(as, 'POST', '/attachments', f); };
const image = async (as: string) => { const f = new FormData(); f.set('image', new Blob([png]), 'a.png'); return (await t.call(as, 'POST', '/files/images', f)).body.imageKey as string; };
const answers = { item: 'แก้วน้ำ', colors: '2', date: '2027-02-14' };
const ask = async (as: string | null, extra = {}) => t.call(as, 'POST', '/premium/requests', { shopId: ink, templateRevision: (await t.db.premiumTemplate.findUniqueOrThrow({ where: { shopId: ink } })).revision, quantity: 100, contact: '', answers, ...extra });
const download = async (as: string, id: string) => { const { token } = (await t.call(null, 'POST', '/auth/dev-login', { userId: as })).body; return fetch(`${t.base}/attachments/${id}`, { headers: { authorization: `Bearer ${token}` } }); };

test('ผลงานของร้าน: ต้องตรวจก่อนขึ้น แก้แล้วตรวจใหม่ ทีมงานซ่อนได้ และแก้ของร้านอื่นไม่ได้', async () => {
  const body = { title: 'แก้วสกรีน', description: 'งานแต่ง', category: 'เสื้อผ้า', technique: 'สกรีน', images: [await image(DEMO.inkgift)], ownsRights: true }, seen = async () => (await t.call(null, 'GET', '/premium/posts?technique=' + encodeURIComponent('สกรีน'))).body.items.length;
  assert.equal((await t.call(DEMO.mali, 'POST', '/premium/posts', body)).status, 403);
  const { status, body: p } = await t.call(DEMO.inkgift, 'POST', '/premium/posts', body), url = `/premium/posts/${p.id}`; assert.equal(status, 201);
  assert.equal(await seen(), 0); assert.equal((await t.call(null, 'GET', url)).status, 404); assert.equal((await t.call(DEMO.inkgift, 'GET', url)).status, 200);
  assert.equal((await t.call(DEMO.inkgift, 'POST', `${url}/moderate`, { approve: true, revision: 0 })).status, 403);
  assert.equal((await t.call(DEMO.admin, 'POST', `${url}/moderate`, { approve: true, revision: 0 })).status, 204); assert.equal(await seen(), 1);
  assert.equal((await t.call(DEMO.printhouse, 'PUT', url, body)).status, 404); assert.equal((await t.call(DEMO.printhouse, 'DELETE', url)).status, 404);
  assert.equal((await t.call(DEMO.inkgift, 'PUT', url, { ...body, images: [`/files/images/${body.images[0]}`] })).status, 204); assert.equal(await seen(), 0);
  assert.equal((await t.call(DEMO.admin, 'POST', `${url}/moderate`, { approve: true, revision: 0 })).status, 409);
  assert.equal((await t.call(DEMO.admin, 'POST', `${url}/moderate`, { approve: true, revision: 1 })).status, 204);
  assert.equal((await t.call(DEMO.admin, 'POST', `${url}/moderate`, { approve: false, revision: 1, reason: 'โลโก้คนอื่น' })).status, 204); assert.equal(await seen(), 0);
  assert.equal((await t.call(DEMO.inkgift, 'GET', url)).body.rejection, 'โลโก้คนอื่น');
  assert.equal((await t.call(DEMO.inkgift, 'DELETE', url)).status, 204); assert.equal((await t.call(DEMO.inkgift, 'GET', url)).status, 404);
});

test('แบบฟอร์มของร้าน: จำกัดช่อง ห้ามขอข้อมูลอ่อนไหว และปิดรับได้', async () => {
  const base = { open: true, note: '', minQuantity: 5, fields: [field('a')] }, put = (b: unknown, as = DEMO.layerlab) => t.call(as, 'PUT', '/premium/template', b);
  assert.equal((await put(base, DEMO.ploy)).status, 403); assert.equal((await put(base)).status, 403, 'ร้านที่ไม่ได้ลงประเภทของพรีเมียม');
  const lab = await t.db.shop.findUniqueOrThrow({ where: { ownerId: DEMO.layerlab } }); assert.equal((await t.call(DEMO.admin, 'PUT', `/shops/${lab.id}/types`, { types: ['ของพรีเมียม', 'Resin'] })).status, 204);
  for (const fields of [Array.from({ length: 11 }, (_, i) => field(`f${i}`)), [field('a'), field('a')], [field('a', 'CHOICE', { options: ['x'] })], [field('a', 'TEXT', { options: ['x', 'y'] })],
    [field('a', 'TEXT', { label: 'เลขบัตรประชาชน' })], [field('a', 'TEXT', { label: 'Password' })], [field('a', 'CHOICE', { options: ['x', 'รหัส OTP'] })]]) assert.equal((await put({ ...base, fields })).status, 400);
  assert.equal((await put(base)).status, 204);
  const { id } = await t.db.shop.findUniqueOrThrow({ where: { ownerId: DEMO.layerlab } }), form = async (as: string | null = null) => (await t.call(as, 'GET', `/premium/shops/${id}`)).body;
  assert.equal((await form()).template.minQuantity, 5);
  assert.equal((await put({ ...base, open: false })).status, 204);
  assert.equal((await form()).template, null); assert.equal((await form(DEMO.layerlab)).template.open, false);
  assert.equal((await t.call(DEMO.ploy, 'POST', '/premium/requests', { shopId: id, templateRevision: 1, quantity: 5, contact: '', answers: { a: 'x' } })).status, 409);
});

test('คำขอ: ตรวจคำตอบตามแบบฟอร์ม และผู้ที่ไม่เกี่ยวข้องเปิดไม่ได้', async () => {
  for (const [as, code] of [[null, 401], [DEMO.admin, 403], [DEMO.inkgift, 403]] as const) assert.equal((await ask(as)).status, code);
  for (const extra of [{ quantity: 49 }, { answers: {} }, { answers: { ...answers, item: 'รถ' } }, { answers: { ...answers, colors: 'สอง' } }, { answers: { ...answers, date: '2027-02-31' } }, { answers: { ...answers, logo: 'x' } }]) assert.equal((await ask(DEMO.ploy, extra)).status, 400);
  assert.equal((await ask(DEMO.ploy, { templateRevision: 99 })).status, 409);
  const other = await t.db.premiumPost.findFirstOrThrow({ where: { shopId: house } }); assert.equal((await ask(DEMO.ploy, { postId: other.id })).status, 404, 'ผลงานของร้านอื่น');
  const { status, body } = await ask(DEMO.ploy), url = `/premium/requests/${body.id}`; assert.equal(status, 201);
  for (const as of [DEMO.mali, DEMO.printhouse]) assert.equal((await t.call(as, 'GET', url)).status, 404);
  assert.equal((await t.call(DEMO.admin, 'GET', url)).status, 403);
  assert.equal((await t.call(DEMO.inkgift, 'GET', url)).body.asShop, true);
  const quote = { totalSatang: 500000, leadDays: 10, message: 'รวมส่ง' };
  assert.equal((await t.call(DEMO.printhouse, 'POST', `${url}/quote`, quote)).status, 404);
  assert.equal((await t.call(DEMO.inkgift, 'POST', `${url}/quote`, quote)).status, 204);
  assert.equal((await t.call(DEMO.inkgift, 'POST', `${url}/quote`, { ...quote, totalSatang: 450000 })).status, 204);
  const v = (await t.call(DEMO.ploy, 'GET', url)).body; assert.deepEqual([v.status, v.totalSatang, v.reply, v.asShop], ['QUOTED', 450000, 'รวมส่ง', false]);
  assert.equal((await t.call(DEMO.mali, 'POST', `${url}/cancel`)).status, 404);
  assert.equal((await t.call(DEMO.ploy, 'POST', `${url}/cancel`)).status, 204);
  assert.equal((await t.call(DEMO.inkgift, 'POST', `${url}/quote`, quote)).status, 409);
});

test('คำขอค้างได้ไม่เกิน 3 รายการต่อร้าน แม้กดพร้อมกัน', async () => {
  const all = await Promise.all(Array.from({ length: 5 }, () => ask(DEMO.nim)));
  assert.deepEqual(all.map((r) => r.status).sort(), [201, 201, 201, 409, 409]);
  const id = all.find((r) => r.status === 201)!.body.id;
  assert.equal((await t.call(DEMO.inkgift, 'POST', `/premium/requests/${id}/decline`, { reason: 'คิวเต็ม' })).status, 204);
  assert.equal((await ask(DEMO.nim)).status, 201);
});

test('ไฟล์แนบเป็นส่วนตัว: เปิดได้เฉพาะลูกค้ากับร้านที่ได้รับคำขอ', async () => {
  assert.equal((await upload(null)).status, 401); assert.equal((await upload(DEMO.fah, Buffer.from('<svg/>'))).status, 400);
  const file = (await upload(DEMO.fah)).body; assert.equal(file.name, 'โลโก้.png', 'นามสกุลตามเนื้อไฟล์จริง');
  assert.equal((await download(DEMO.inkgift, file.id)).status, 404, 'ยังไม่ส่งคำขอร้านต้องไม่เห็น');
  assert.equal((await ask(DEMO.ton, { answers: { ...answers, logo: file.id } })).status, 400, 'แนบไฟล์ของคนอื่นไม่ได้');
  const { status, body } = await ask(DEMO.fah, { answers: { ...answers, logo: file.id } }); assert.equal(status, 201);
  assert.equal((await ask(DEMO.fah, { answers: { ...answers, logo: file.id } })).status, 400, 'ใช้ไฟล์ซ้ำไม่ได้');
  for (const as of [DEMO.fah, DEMO.inkgift]) { const r = await download(as, file.id); assert.equal(r.status, 200); assert.match(r.headers.get('content-disposition')!, /^attachment/); assert.deepEqual(Buffer.from(await r.arrayBuffer()), png); }
  for (const as of [DEMO.printhouse, DEMO.ploy, DEMO.admin]) assert.equal((await download(as, file.id)).status, 404);
  const { key } = await t.db.privateFile.findUniqueOrThrow({ where: { id: file.id } });
  for (const path of [key, `private/${key}`, `private%2f${key}`]) assert.equal((await fetch(`${t.base}/files/images/${path}`)).status, 404, 'ทางภาพสาธารณะต้องเปิดไม่ได้');
  assert.ok((await t.call(DEMO.inkgift, 'GET', `/premium/requests/${body.id}`)).body.answers.some((a: { fileId?: string }) => a.fileId === file.id));
});

test('ร้านของพรีเมียมรับงานของดีไซเนอร์ไม่ได้ และนับการกดติดต่อ', async () => {
  const d = await t.db.design.findFirstOrThrow({ where: { slug: 'monster-home' } }), v = await t.db.design.findFirstOrThrow({ where: { slug: 'frog-desk' } });
  assert.equal((await t.call(DEMO.inkgift, 'POST', `/designs/${d.id}/quotes`, { unitCostSatang: 100, moq: 1, maxQty: 1000, leadDays: 5, terms: 'x' })).status, 403);
  assert.equal((await t.call(DEMO.inkgift, 'PUT', `/designs/${v.id}/production-interest`)).status, 403);
  assert.equal((await t.call(null, 'POST', `/premium/shops/${ink}/contact`, { channel: 'website' })).status, 204);
  assert.equal((await t.call(null, 'POST', `/premium/shops/${ink}/contact`, { channel: 'x' })).status, 400);
  assert.equal((await t.call(DEMO.ploy, 'GET', '/premium/stats')).status, 403);
  assert.equal((await t.call(DEMO.inkgift, 'GET', '/premium/stats/mine')).body.contacts, 1);
  assert.equal((await t.call(DEMO.admin, 'GET', '/premium/stats')).body.find((s: { id: string }) => s.id === ink).contacts, 1);
});

test('ประเภทร้าน: ทีมงานแก้ได้หลายประเภท ถอนไม่ได้ถ้ามีงานค้าง และร้านที่ไม่มีประเภทของพรีเมียมไม่มีหน้าของพรีเมียม', async () => {
  const types = (id: string, v: string[], as = DEMO.admin) => t.call(as, 'PUT', `/shops/${id}/types`, { types: v }), shown = async (id: string) => (await t.call(null, 'GET', `/premium/shops/${id}`)).status;
  for (const as of [DEMO.printhouse, DEMO.ploy]) assert.equal((await types(house, ['FDM'], as)).status, 403);
  for (const bad of [[], ['SLS']]) assert.equal((await types(house, bad)).status, 400);
  assert.equal((await types(house, ['ของพรีเมียม'])).status, 409, 'ยังมีแคมเปญพิมพ์ 3D');
  const form = await t.db.premiumTemplate.findUniqueOrThrow({ where: { shopId: house } }), r = await t.call(DEMO.nim, 'POST', '/premium/requests', { shopId: house, templateRevision: form.revision, quantity: 20, contact: '', answers: { event: 'งานเปิดตัว', size: '6-10 ซม.', date: '2027-02-14' } });
  assert.equal(r.status, 201); assert.equal((await types(house, ['FDM'])).status, 409, 'ยังมีคำขอรอตอบ');
  await t.call(DEMO.nim, 'POST', `/premium/requests/${r.body.id}/cancel`);
  const post = await t.db.premiumPost.findFirstOrThrow({ where: { shopId: house, moderation: 'APPROVED' } });
  assert.equal((await types(house, ['Resin', 'FDM'])).status, 204);
  assert.deepEqual((await t.call(null, 'GET', `/shops/${house}`)).body.types, ['Resin', 'FDM']);
  assert.equal(await shown(house), 404); assert.equal((await t.call(null, 'GET', `/premium/posts/${post.id}`)).status, 404); assert.ok(!(await t.call(null, 'GET', '/premium/posts')).body.items.some((p: { shop: { id: string } }) => p.shop.id === house));
  for (const path of ['/premium/template', '/premium/posts/mine', '/premium/requests/received', '/premium/stats/mine']) assert.equal((await t.call(DEMO.printhouse, 'GET', path)).status, 403, path);
  assert.equal((await types(house, ['FDM', 'ของพรีเมียม'])).status, 204); assert.equal(await shown(house), 200, 'เพิ่มคืนแล้วข้อมูลเดิมกลับมา');
});

test('ไฟล์และลิงก์ของโพสต์: เปิดได้หลังผ่านการตรวจ แนบของคนอื่นไม่ได้ และเอาออกแล้วไฟล์หาย', async () => {
  const pdf = Buffer.from('%PDF-1.4 test'), anon = (id: string) => fetch(`${t.base}/attachments/${id}`).then((r) => r.status);
  for (const [as, path, extra] of [[DEMO.inkgift, '/premium/posts', { title: 'เสื้อทีม', category: 'เสื้อผ้า', technique: 'สกรีน' }], [DEMO.mali, '/designs', { name: 'แมว', category: 'ฟิกเกอร์' }]] as const) {
    const body = { ...extra, description: 'x', images: [await image(as)], ownsRights: true }, file = (await upload(as, pdf, 'ตารางไซซ์.pdf')).body, foreign = (await upload(DEMO.ploy, pdf)).body;
    for (const bad of [{ links: ['javascript:alert(1)'] }, { links: ['a.com', 'https://a.com/'] }, { links: ['a.com', 'b.com', 'c.com', 'd.com'] }, { files: [foreign.id] }, { files: [file.id, file.id] }]) assert.equal((await t.call(as, 'POST', path, { ...body, ...bad })).status, 400, JSON.stringify(bad));
    const made = await t.call(as, 'POST', path, { ...body, links: ['example.com/size'], files: [file.id] }); assert.equal(made.status, 201);
    const one = `${path}/${made.body.id}`, view = async () => (await t.call(as, 'GET', made.body.slug ? `${path}/${made.body.slug}` : one)).body, approve = (revision: number) => t.call(DEMO.admin, 'POST', `${one}/moderate`, { approve: true, revision });
    assert.deepEqual([(await view()).links, (await view()).files], [['https://example.com/size'], [{ id: file.id, name: 'ตารางไซซ์.pdf' }]]);
    assert.equal(await anon(file.id), 404, 'ก่อนตรวจคนอื่นต้องเปิดไม่ได้'); assert.equal((await download(DEMO.admin, file.id)).status, 200, 'ทีมงานต้องเปิดตรวจได้'); assert.equal((await download(DEMO.ton, file.id)).status, 404);
    assert.equal((await approve(0)).status, 204); assert.equal(await anon(file.id), 200);
    assert.equal((await t.call(as, 'POST', path, { ...body, files: [file.id] })).status, 400, 'ใช้ไฟล์ของโพสต์อื่นไม่ได้');
    assert.equal((await t.call(as, 'PUT', one, body)).status, 204); assert.equal((await view()).files.length, 1, 'ไม่ส่งมาต้องคงของเดิม'); assert.equal(await anon(file.id), 404, 'แก้แล้วต้องรอตรวจใหม่');
    assert.equal((await t.call(as, 'PUT', one, { ...body, links: [], files: [] })).status, 204);
    assert.deepEqual([(await view()).links, (await view()).files], [[], []]); assert.equal((await download(as, file.id)).status, 404);
  }
  assert.ok((await t.call(null, 'GET', '/premium/posts?category=' + encodeURIComponent('เสื้อผ้า'))).body.items.every((p: { category: string }) => p.category === 'เสื้อผ้า'));
});
