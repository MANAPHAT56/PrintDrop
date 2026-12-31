import { type NextRequest, NextResponse } from 'next/server';
import { googleOn, REFRESH, refreshSession, saveSession, SESSION } from '@/lib/auth';

/** ต่ออายุ login ก่อนเปิดหน้า ทำงานเฉพาะเมื่อ access token หมดอายุแล้วแต่ยังมี refresh token */
export async function proxy(request: NextRequest) {
  const refresh = request.cookies.get(REFRESH)?.value, s = googleOn && refresh ? await refreshSession(refresh) : null;
  if (!s) return NextResponse.next();
  if (s === 'invalid') { const r = NextResponse.next(); r.cookies.delete(REFRESH); return r; }
  // หน้าที่กำลังเปิดต้องเห็น token ใหม่ด้วย ไม่ใช่แค่ครั้งถัดไป
  request.cookies.set(SESSION, s.access_token); request.cookies.set(REFRESH, s.refresh_token);
  const r = NextResponse.next({ request: { headers: request.headers } });
  saveSession(r.cookies, s);
  return r;
}

// เส้นทางอัปโหลดไม่ผ่านที่นี่ เพราะ Next.js เก็บเนื้อหาที่ผ่าน proxy ไว้ในหน่วยความจำและตัดที่ 10 MB ให้ lib/forward-upload.ts ต่ออายุเอง
export const config = {
  matcher: [{
    source: '/((?!_next/|files/|auth/|hire/upload/|production/upload/|videos/upload).*)',
    has: [{ type: 'cookie', key: 'pd_refresh' }], missing: [{ type: 'cookie', key: 'pd_session' }],
  }],
};
