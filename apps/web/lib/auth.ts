/** login ด้วย Google ผ่าน Supabase Auth เบราว์เซอร์คุยกับเว็บเราเท่านั้น token ทั้งหมดอยู่ใน cookie แบบ httpOnly */
const trim = (v = '') => v.trim().replace(/\/+$/, '');
const supabase = trim(process.env.SUPABASE_URL), key = (process.env.SUPABASE_PUBLISHABLE_KEY ?? '').trim();
/** ที่อยู่ที่คนเปิดเว็บ ไม่อ่านจาก Host เพราะหลัง reverse proxy อาจไม่ตรง */
export const SITE_URL = trim(process.env.SITE_URL);
export const googleOn = Boolean(supabase && key && SITE_URL);

/** ชื่อ cookie สองตัวแรกเขียนซ้ำใน matcher ของ proxy.ts ซึ่งต้องเป็นค่าคงที่ */
export const SESSION = 'pd_session', REFRESH = 'pd_refresh', OAUTH = 'pd_oauth';
export const cookieOptions = (maxAge: number, path = '/') => ({ httpOnly: true, sameSite: 'lax', secure: SITE_URL ? SITE_URL.startsWith('https:') : process.env.NODE_ENV === 'production', path, maxAge }) as const;
/** รับเฉพาะเส้นทางภายในเว็บ กันการพาไปเว็บอื่น */
export const localPath = (v: string) => (/^\/(?![/\\])[^\x00-\x1f\\]*$/.test(v) ? v : '/');

export interface Session { access_token: string; refresh_token: string; expires_in: number }
interface Jar { set(name: string, value: string, options: ReturnType<typeof cookieOptions>): unknown }
/** cookie ของ access token หมดก่อนตัว token หนึ่งนาที จึงรู้ว่าต้องต่ออายุเมื่อเหลือแค่ refresh token */
export function saveSession(jar: Jar, s: Session) {
  jar.set(SESSION, s.access_token, cookieOptions(Math.max(s.expires_in - 60, 1)));
  jar.set(REFRESH, s.refresh_token, cookieOptions(30 * 86400));
}

const post = (path: string, body: unknown, token?: string) => fetch(`${supabase}/auth/v1/${path}`, {
  method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(8000),
  headers: { apikey: key, 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body),
});
/** 'invalid' คือ Supabase ไม่รับแล้ว ต้องเข้าสู่ระบบใหม่ ส่วน null คือติดต่อไม่ได้ชั่วคราว ให้ลองใหม่ครั้งหน้า */
async function token(grant: string, body: unknown): Promise<Session | 'invalid' | null> {
  try {
    const r = await post(`token?grant_type=${grant}`, body);
    if (!r.ok) return r.status < 500 && r.status !== 429 ? 'invalid' : null;
    const s = await r.json() as Session;
    return s.access_token && s.refresh_token && s.expires_in > 0 ? s : null;
  } catch { return null; }
}
export const exchangeCode = (code: string, verifier: string) => token('pkce', { auth_code: code, code_verifier: verifier });
export const refreshSession = (refresh: string) => token('refresh_token', { refresh_token: refresh });
/** ยกเลิก session นี้ที่ Supabase ถ้าติดต่อไม่ได้ก็ยังออกจากเว็บเราได้ */
export async function revokeSession(access: string) { if (googleOn) await post('logout?scope=local', {}, access).catch(() => null); }

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** PKCE: verifier อยู่ใน cookie ของเบราว์เซอร์ที่เริ่ม login จึงเอา code ไปใช้ที่อื่นไม่ได้ */
export async function startGoogle() {
  const verifier = b64(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  const q = new URLSearchParams({ provider: 'google', redirect_to: `${SITE_URL}/auth/callback`, code_challenge: challenge, code_challenge_method: 's256', prompt: 'select_account' });
  return { verifier, url: `${supabase}/auth/v1/authorize?${q}` };
}
