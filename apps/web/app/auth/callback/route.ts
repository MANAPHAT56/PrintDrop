import { type NextRequest, NextResponse } from 'next/server';
import { cookieOptions, exchangeCode, googleOn, localPath, OAUTH, saveSession, SITE_URL } from '@/lib/auth';

/** Supabase พากลับมาที่นี่พร้อม code ใช้ครั้งเดียว หรือ error ถ้าผู้ใช้กดยกเลิก */
export async function GET(request: NextRequest) {
  if (!googleOn) return new NextResponse(null, { status: 404 });
  const q = request.nextUrl.searchParams, code = q.get('code');
  let verifier = '', next = '/';
  try { const [v, n] = JSON.parse(request.cookies.get(OAUTH)?.value ?? '[]'); verifier = String(v ?? ''); next = localPath(String(n ?? '/')); } catch { /* cookie เสีย ให้เริ่มใหม่ */ }
  const session = code && verifier ? await exchangeCode(code, verifier) : null, ok = session && session !== 'invalid';
  const r = NextResponse.redirect(SITE_URL + (ok ? next : `/login?${new URLSearchParams({ error: q.get('error') === 'access_denied' ? 'cancelled' : 'failed', next })}`));
  if (ok) saveSession(r.cookies, session);
  r.cookies.set(OAUTH, '', cookieOptions(0, '/auth'));
  return r;
}
