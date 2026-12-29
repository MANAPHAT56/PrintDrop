export interface Config { databaseUrl: string; port: number; devAuth: boolean; devJwtSecret: string; mockPayments: boolean; /** ระบบของพรีเมียม พักไว้จนกว่าจะเปิดใช้ */ premium: boolean; supabaseUrl: string; uploadDir: string }
export const CONFIG = Symbol('CONFIG');

/** หยุดทันทีเมื่อค่าไม่ปลอดภัย: production ห้ามใช้ login จำลองและการจ่ายเงินจำลอง */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const devAuth = env.ENABLE_DEV_AUTH === 'true', mockPayments = env.ENABLE_MOCK_PAYMENTS === 'true', supabaseUrl = (env.SUPABASE_URL ?? '').replace(/\/$/, '');
  if (!env.DATABASE_URL) throw new Error('ต้องตั้งค่า DATABASE_URL');
  if (env.NODE_ENV === 'production' && (devAuth || mockPayments)) throw new Error('production ห้ามเปิด ENABLE_DEV_AUTH หรือ ENABLE_MOCK_PAYMENTS');
  if (!devAuth && !supabaseUrl) throw new Error('ต้องตั้งค่า SUPABASE_URL หรือเปิด ENABLE_DEV_AUTH ในเครื่อง');
  if (devAuth && (env.DEV_JWT_SECRET ?? '').length < 32) throw new Error('DEV_JWT_SECRET ต้องยาวอย่างน้อย 32 ตัวอักษร');
  return { databaseUrl: env.DATABASE_URL, port: Number(env.PORT ?? 4000), devAuth, devJwtSecret: env.DEV_JWT_SECRET ?? '', mockPayments, premium: env.ENABLE_PREMIUM === 'true', supabaseUrl, uploadDir: env.UPLOAD_DIR ?? 'uploads' };
}
