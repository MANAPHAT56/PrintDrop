import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { DEMO, demoId } from '../src/seed.js';
import { start } from './harness.js';

let t: Awaited<ReturnType<typeof start>>;
before(async () => { t = await start(5443); });
after(() => t?.stop());

const box = (type: string, ...parts: Buffer[]) => { const body = Buffer.concat(parts), head = Buffer.alloc(8); head.writeUInt32BE(body.length + 8); head.write(type, 4, 'latin1'); return Buffer.concat([head, body]); };
/** MP4 ที่มีเฉพาะหัวไฟล์ พอสำหรับการตรวจของ API */
function mp4({ seconds = 5, brand = 'isom', codec = 'avc1' } = {}) {
  const mvhd = Buffer.alloc(100); mvhd.writeUInt32BE(1000, 12); mvhd.writeUInt32BE(seconds * 1000, 16);
  return Buffer.concat([box('ftyp', Buffer.from(`${brand}\0\0\0\0`, 'latin1')), box('mdat', Buffer.alloc(3000, 7)), box('moov', box('mvhd', mvhd), box('trak', Buffer.from(`vide${codec}`, 'latin1')))]);
}
const post = (as: string | null, extra: Record<string, string> = {}, video: Buffer | null = mp4()) => {
  const f = new FormData(); for (const [k, v] of Object.entries({ caption: 'คลิปทดสอบ', designId: '', ownsRights: 'true', ...extra })) f.set(k, v);
  if (video) f.set('video', new Blob([new Uint8Array(video)]), 'a.mp4');
  return t.call(as, 'POST', '/clips', f);
};
const product = async (slug: string) => t.db.design.findUniqueOrThrow({ where: { slug } });
const feed = async (as: string | null, q = '') => (await t.call(as, 'GET', `/clips${q}`)).body as { items: { id: string; likes: number; liked: boolean; following: boolean; mine: boolean; comments: number; shares: number; product: { slug: string; campaign: { open: boolean } | null } | null }[]; hasMore: boolean };
const published = async (extra: Record<string, string> = {}) => { const r = await post(DEMO.mali, extra); assert.equal(r.status, 201); assert.equal((await t.call(DEMO.admin, 'POST', `/clips/${r.body.id}/moderate`, { approve: true, revision: 0 })).status, 204); return r.body.id as string; };

test('ลงวิดีโอ: ตรวจสิทธิ์ เนื้อไฟล์ ความยาว และสินค้าที่ผูก', async () => {
  assert.equal((await post(null)).status, 401); assert.equal((await post(DEMO.ploy)).status, 403);
  const before = await t.db.clip.count(), other = await product('drop-knight');
  for (const [name, extra, video] of [['ไม่มีไฟล์', {}, null], ['ไม่ใช่วิดีโอ', {}, Buffer.from('<html>')], ['MOV', {}, mp4({ brand: 'qt  ' })], ['HEVC', {}, mp4({ codec: 'hvc1' })], ['ยาวเกิน', {}, mp4({ seconds: 61 })], ['ไม่รู้ความยาว', {}, mp4({ seconds: 0 })], ['ไม่ยืนยันสิทธิ์', { ownsRights: 'false' }, mp4()], ['ไม่มีคำบรรยาย', { caption: ' ' }, mp4()], ['สินค้าคนอื่น', { designId: other.id }, mp4()]] as const)
    assert.equal((await post(DEMO.mali, extra, video)).status, 400, name);
  assert.equal(await t.db.clip.count(), before);
});

test('วิดีโอขึ้นฟีดหลังอนุมัติ แสดงสินค้าที่จองได้ และเล่นทีละช่วงได้', async () => {
  const cat = await product('rabbit-pilot'), { id } = (await post(DEMO.mali, { designId: cat.id })).body;
  const has = async () => (await feed(null, `?designId=${cat.id}`)).items.find((c) => c.id === id);
  assert.equal(await has(), undefined); assert.equal((await t.call(DEMO.mali, 'GET', `/clips/${id}`)).status, 404); assert.equal((await t.call(DEMO.ploy, 'GET', '/clips/pending')).status, 403);
  const waiting = (await t.call(DEMO.admin, 'GET', '/clips/pending')).body.find((c: { id: string }) => c.id === id); assert.equal(waiting.product.slug, 'rabbit-pilot');
  assert.equal((await t.call(DEMO.admin, 'POST', `/clips/${id}/moderate`, { approve: false, revision: 0 })).status, 400, 'ไม่อนุมัติต้องมีเหตุผล');
  assert.equal((await t.call(DEMO.admin, 'POST', `/clips/${id}/moderate`, { approve: true, revision: 0 })).status, 204);
  const shown = await has(); assert.equal(shown?.product?.slug, 'rabbit-pilot'); assert.equal(shown?.product?.campaign?.open, true);
  const url = t.base + waiting.videoUrl, part = await fetch(url, { headers: { range: 'bytes=0-7' } });
  assert.equal(part.status, 206); assert.equal(part.headers.get('content-type'), 'video/mp4'); assert.equal(Buffer.from(await part.arrayBuffer()).toString('latin1', 4, 8), 'ftyp');
  for (const bad of ['..%2F..%2Fpackage.json', `${id}.mp4`, 'x.mp4']) assert.equal((await fetch(`${t.base}/files/videos/${bad}`)).status, 404, bad);
  await t.db.design.update({ where: { id: cat.id }, data: { moderation: 'REJECTED' } }); assert.equal((await has())?.product, null, 'สินค้าที่ถูกซ่อนไม่แสดง'); await t.db.design.update({ where: { id: cat.id }, data: { moderation: 'APPROVED' } });
});

test('ฟีดที่ติดตาม ถูกใจ แชร์ และความคิดเห็น แยกจากยอดของสินค้า', async () => {
  const cat = await product('rabbit-pilot'), id = await published({ designId: cat.id }), as = demoId(130), one = async () => (await t.call(as, 'GET', `/clips/${id}`)).body;
  const card = async () => { const { likes, shares, comments } = (await t.call(null, 'GET', '/designs/rabbit-pilot')).body; return { likes, shares, comments }; }, start = await card();
  assert.equal((await t.call(null, 'GET', '/clips?following=1')).status, 401); assert.deepEqual((await feed(as, '?following=1')).items, []);
  await t.call(as, 'PUT', `/designers/${DEMO.mali}/follow`); const mine = (await feed(as, '?following=1')).items; assert.ok(mine.some((c) => c.id === id)); assert.ok(mine.every((c) => c.following));
  assert.equal((await t.call(null, 'PUT', `/clips/${id}/like`)).status, 401);
  for (let i = 0; i < 2; i++) assert.equal((await t.call(as, 'PUT', `/clips/${id}/like`)).status, 204);
  assert.equal((await t.call(null, 'POST', `/clips/${id}/shares`, { channel: 'copy' })).status, 204);
  const c = (await t.call(as, 'POST', `/clips/${id}/comments`, { text: 'สวยมาก' })).body;
  const now = await one(); assert.deepEqual([now.likes, now.liked, now.shares, now.comments], [1, true, 1, 1]); assert.deepEqual(await card(), start);
  assert.equal((await t.call(null, 'GET', `/clips/${id}/comments`)).body[0].text, 'สวยมาก');
  assert.equal((await t.call(DEMO.ton, 'DELETE', `/comments/${c.id}`)).status, 404); assert.equal((await t.call(as, 'DELETE', `/comments/${c.id}`)).status, 204); await t.call(as, 'DELETE', `/clips/${id}/like`);
  const end = await one(); assert.deepEqual([end.likes, end.liked, end.comments], [0, false, 0]);
});

test('แก้คำบรรยายต้องตรวจใหม่ เปลี่ยนสินค้าไม่ต้อง และแก้ได้เฉพาะเจ้าของ', async () => {
  const cat = await product('rabbit-pilot'), id = await published(), put = (as: string, caption: string, designId: string | null) => t.call(as, 'PUT', `/clips/${id}`, { caption, designId });
  assert.equal((await put(DEMO.ton, 'คลิปทดสอบ', null)).status, 404);
  assert.equal((await put(DEMO.mali, 'คลิปทดสอบ', cat.id)).status, 204); assert.equal((await t.call(null, 'GET', `/clips/${id}`)).body.product.slug, 'rabbit-pilot');
  assert.equal((await put(DEMO.mali, 'คำใหม่', cat.id)).status, 204); assert.equal((await t.call(null, 'GET', `/clips/${id}`)).status, 404);
  assert.equal((await t.call(DEMO.admin, 'POST', `/clips/${id}/moderate`, { approve: true, revision: 0 })).status, 409, 'ฉบับเก่า');
  assert.equal((await t.call(DEMO.admin, 'POST', `/clips/${id}/moderate`, { approve: false, revision: 1, reason: 'ภาพไม่ชัด' })).status, 204);
  assert.equal((await t.call(DEMO.mali, 'GET', '/clips/mine')).body.items.find((c: { id: string }) => c.id === id).rejection, 'ภาพไม่ชัด');
  assert.equal((await t.call(DEMO.ton, 'DELETE', `/clips/${id}`)).status, 404); assert.equal((await t.call(DEMO.mali, 'DELETE', `/clips/${id}`)).status, 204);
  assert.ok(!(await t.call(DEMO.mali, 'GET', '/clips/mine')).body.items.some((c: { id: string }) => c.id === id));
});

test('รายงานวิดีโอและความคิดเห็นในวิดีโอเข้าคิวเดียวกับโพสต์', async () => {
  const id = await published(), c = (await t.call(DEMO.nim, 'POST', `/clips/${id}/comments`, { text: 'สแปม' })).body, send = (body: object) => t.call(DEMO.ploy, 'POST', '/reports', { reason: 'SPAM', ...body });
  assert.equal((await send({ clipId: id, commentId: c.id })).status, 400); assert.equal((await send({ clipId: id })).status, 204); assert.equal((await send({ clipId: id })).status, 409); assert.equal((await send({ commentId: c.id })).status, 204);
  const open = (await t.call(DEMO.admin, 'GET', '/reports')).body as { id: string; design: unknown; clip: { id: string } | null; comment: unknown }[];
  const clip = open.find((x) => x.id === id), comment = open.find((x) => x.id === c.id); assert.equal(clip?.clip?.id, id); assert.equal(clip?.design, null); assert.equal(comment?.clip?.id, id); assert.ok(comment?.comment);
  assert.equal((await t.call(DEMO.admin, 'POST', `/reports/comments/${c.id}/hide`)).status, 204); assert.equal((await t.call(null, 'GET', `/clips/${id}/comments`)).body.length, 0);
  assert.equal((await t.call(DEMO.ploy, 'POST', `/reports/clips/${id}/hide`, { revision: 0, reason: 'x' })).status, 403);
  assert.equal((await t.call(DEMO.admin, 'POST', `/reports/clips/${id}/hide`, { revision: 0, reason: 'สแปม' })).status, 204); assert.equal((await t.call(null, 'GET', `/clips/${id}`)).status, 404);
  assert.equal((await t.call(DEMO.admin, 'POST', `/reports/clips/${id}/dismiss`, { before: new Date().toISOString() })).status, 409);
});

test('ฟีดแบ่งหน้าไม่ซ้ำ และจำกัดจำนวนวิดีโอต่อวัน', async () => {
  const video = { designerId: DEMO.fah, videoUrl: '/art/x.mp4', caption: 'x', moderation: 'APPROVED' as const };
  await t.db.clip.createMany({ data: Array.from({ length: 9 }, () => video) });
  const a = await feed(null), b = await feed(null, '?page=2'); assert.equal(a.items.length, 6); assert.equal(a.hasMore, true); assert.equal(new Set([...a.items, ...b.items].map((c) => c.id)).size, a.items.length + b.items.length);
  assert.equal((await post(DEMO.fah)).status, 201); assert.equal((await post(DEMO.fah)).status, 409);
});
