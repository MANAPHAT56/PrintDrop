import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { start } from './harness.js';

/** Supabase จำลองที่มีแค่กุญแจสาธารณะ ใช้ตรวจว่า API รับเฉพาะ token ที่ออกจากโปรเจกต์ของเรา */
let t: Awaited<ReturnType<typeof start>>, jwks: Server, issuer = '';
const real = await generateKeyPair('ES256'), fake = await generateKeyPair('ES256');
before(async () => {
  const keys = [{ ...await exportJWK(real.publicKey), kid: 'k1', alg: 'ES256', use: 'sig' }];
  jwks = createServer((q, r) => { r.statusCode = q.url === '/auth/v1/.well-known/jwks.json' ? 200 : 404; r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ keys })); });
  await new Promise<void>((ok) => jwks.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${(jwks.address() as AddressInfo).port}`; issuer = `${url}/auth/v1`;
  t = await start(5446, { SUPABASE_URL: url });
});
after(async () => { await t?.stop(); jwks?.close(); });
const sign = (sub: string, claims = {}, { key = real.privateKey, iss = issuer, aud = 'authenticated', exp = '1h' } = {}) => new SignJWT(claims).setProtectedHeader({ alg: 'ES256', kid: 'k1' }).setSubject(sub).setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp).sign(key);
const me = async (token: string) => { const r = await fetch(`${t.base}/me`, { headers: { authorization: `Bearer ${token}` } }); return { status: r.status, body: await r.json() }; };

test('login จาก Supabase: ครั้งแรกสร้างผู้ซื้อ ใช้ชื่อจาก Google และไม่เชื่อ role ใน token', async () => {
  const id = randomUUID(), first = await sign(id, { role: 'ADMIN', user_metadata: { name: ' Nok ', role: 'ADMIN' }, app_metadata: { role: 'ADMIN' } });
  const all = await Promise.all([me(first), me(first), me(first)]);
  for (const r of all) assert.deepEqual(r, { status: 200, body: { id, name: 'Nok', role: 'BUYER' } });
  assert.deepEqual((await me(await sign(id, { user_metadata: { name: 'ชื่อใหม่' } }))).body, { id, name: 'Nok', role: 'BUYER' });
  assert.equal((await me(await sign(randomUUID()))).body.name, 'สมาชิกใหม่');
  assert.equal([...(await me(await sign(randomUUID(), { user_metadata: { name: 'ก'.repeat(80) } }))).body.name].length, 60);
});

test('token ปลอม หมดอายุ หรือมาจากที่อื่นต้องได้ 401', async () => {
  const id = randomUUID(), n = await t.db.user.count();
  for (const o of [{ key: fake.privateKey }, { iss: 'https://other.supabase.co/auth/v1' }, { aud: 'anon' }, { exp: '-1m' }]) assert.equal((await me(await sign(id, {}, o))).status, 401);
  assert.equal((await me(await sign('not-a-uuid'))).status, 401); assert.equal((await me('abc')).status, 401);
  assert.equal(await t.db.user.count(), n);
});
