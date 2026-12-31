import 'reflect-metadata';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import EmbeddedPostgres from 'embedded-postgres';
import { AppModule } from '../src/app.module.js';
import { CampaignsService } from '../src/campaigns/campaigns.js';
import { PrismaService } from '../src/common/prisma.service.js';
import { loadConfig } from '../src/config.js';
import { seed } from '../src/seed.js';

/** PostgreSQL ชั่วคราวต่อหนึ่งไฟล์ test ไม่แตะฐานข้อมูลที่ใช้พัฒนา */
export async function start(port: number, env: NodeJS.ProcessEnv = {}, stripeBase?: string) {
  const dir = await mkdtemp(join(tmpdir(), 'printdrop-test-'));
  const pg = new EmbeddedPostgres({ databaseDir: join(dir, 'db'), user: 'postgres', password: 'postgres', port, persistent: false, initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {} });
  await pg.initialise(); await pg.start(); await pg.createDatabase('test');
  const client = pg.getPgClient('test'); await client.connect();
  for (const m of (await readdir('prisma/migrations', { withFileTypes: true })).filter((x) => x.isDirectory()).map((x) => x.name).sort())
    await client.query(await readFile(`prisma/migrations/${m}/migration.sql`, 'utf8'));
  await client.end();
  const url = `postgresql://postgres:postgres@127.0.0.1:${port}/test`;
  await seed(url);
  const config = loadConfig({ DATABASE_URL: url, ENABLE_DEV_AUTH: 'true', DEV_JWT_SECRET: 'x'.repeat(32), ENABLE_MOCK_PAYMENTS: 'true', UPLOAD_DIR: join(dir, 'uploads'), ...env });
  if (config.stripe && stripeBase) config.stripe.apiBase = stripeBase;
  const app = await NestFactory.create(AppModule.with(config), { logger: ['error'], rawBody: true });
  await app.listen(0, '127.0.0.1');
  const base = await app.getUrl(), tokens = new Map<string, string>();
  const call = async (as: string | null, method: string, path: string, body?: unknown) => {
    const headers: Record<string, string> = {};
    if (as) {
      if (!tokens.has(as)) tokens.set(as, (await (await fetch(base + '/auth/dev-login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: as }) })).json()).token);
      headers.authorization = 'Bearer ' + tokens.get(as);
    }
    if (body && !(body instanceof FormData)) headers['content-type'] = 'application/json';
    const r = await fetch(base + path, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined }), text = await r.text();
    return { status: r.status, body: text ? JSON.parse(text) : null };
  };
  return { call, base, db: app.get(PrismaService), campaigns: app.get(CampaignsService, { strict: false }), stop: async () => { await app.close(); await pg.stop(); await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } };
}
