export interface StripeConfig { secretKey: string; webhookSecret: string; siteUrl: string; live: boolean; /** ไม่มีทางตั้งจาก env เพื่อไม่ให้ key ถูกส่งไปที่อื่น เปลี่ยนได้เฉพาะใน test */ apiBase: string }
export interface Config { databaseUrl: string; port: number; devAuth: boolean; devJwtSecret: string; mockPayments: boolean; /** ค่าว่างคือยังไม่ได้เชื่อม Stripe */ stripe: StripeConfig | null; /** ระบบของพรีเมียม พักไว้จนกว่าจะเปิดใช้ */ premium: boolean; /** แถบจ้างผลิต ปิดไว้จนกว่าจะมีร้านพอ */ hire: boolean; supabaseUrl: string; uploadDir: string }
export const CONFIG = Symbol('CONFIG');

function stripeConfig(env: NodeJS.ProcessEnv, devAuth: boolean, mockPayments: boolean): StripeConfig | null {
  const secretKey = (env.STRIPE_SECRET_KEY ?? '').trim(), webhookSecret = (env.STRIPE_WEBHOOK_SECRET ?? '').trim(), siteUrl = (env.SITE_URL ?? '').trim().replace(/\/+$/, '');
  if (!secretKey && !webhookSecret) return null;
  const mode = /^(?:sk|rk)_(test|live)_/.exec(secretKey)?.[1], live = mode === 'live';
  if (!mode) throw new Error('STRIPE_SECRET_KEY ต้องขึ้นต้นด้วย sk_ หรือ rk_');
  if (!webhookSecret.startsWith('whsec_')) throw new Error('STRIPE_WEBHOOK_SECRET ต้องขึ้นต้นด้วย whsec_');
  if (!/^https?:\/\//.test(siteUrl) || (live && !siteUrl.startsWith('https://'))) throw new Error('ใช้ Stripe ต้องตั้งค่า SITE_URL และ key จริงต้องเป็น https');
  if (mockPayments) throw new Error('เลือกอย่างเดียวระหว่าง Stripe กับ ENABLE_MOCK_PAYMENTS');
  if (env.NODE_ENV === 'production' && !live) throw new Error('production ห้ามใช้ key ทดสอบของ Stripe เพราะบัตรทดสอบจะนับเป็นยอดจองจริง');
  if (live && devAuth) throw new Error('ห้ามใช้ key จริงของ Stripe พร้อม ENABLE_DEV_AUTH');
  return { secretKey, webhookSecret, siteUrl, live, apiBase: 'https://api.stripe.com' };
}

/** หยุดทันทีเมื่อค่าไม่ปลอดภัย: production ห้ามใช้ login จำลองและการจ่ายเงินจำลอง */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const devAuth = env.ENABLE_DEV_AUTH === 'true', mockPayments = env.ENABLE_MOCK_PAYMENTS === 'true', supabaseUrl = (env.SUPABASE_URL ?? '').replace(/\/$/, '');
  if (!env.DATABASE_URL) throw new Error('ต้องตั้งค่า DATABASE_URL');
  if (env.NODE_ENV === 'production' && (devAuth || mockPayments)) throw new Error('production ห้ามเปิด ENABLE_DEV_AUTH หรือ ENABLE_MOCK_PAYMENTS');
  if (!devAuth && !supabaseUrl) throw new Error('ต้องตั้งค่า SUPABASE_URL หรือเปิด ENABLE_DEV_AUTH ในเครื่อง');
  if (devAuth && (env.DEV_JWT_SECRET ?? '').length < 32) throw new Error('DEV_JWT_SECRET ต้องยาวอย่างน้อย 32 ตัวอักษร');
  return { databaseUrl: env.DATABASE_URL, port: Number(env.PORT ?? 4000), devAuth, devJwtSecret: env.DEV_JWT_SECRET ?? '', mockPayments, stripe: stripeConfig(env, devAuth, mockPayments), premium: env.ENABLE_PREMIUM === 'true', hire: env.ENABLE_HIRE === 'true', supabaseUrl, uploadDir: env.UPLOAD_DIR ?? 'uploads' };
}
