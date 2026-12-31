import 'server-only';
import type { Me } from '@printdrop/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { googleOn, REFRESH, refreshSession, saveSession, SESSION } from './auth';

const base = process.env.API_URL ?? 'http://127.0.0.1:4000';
export class ApiError extends Error { constructor(readonly status: number, message: string) { super(message); } }

/** เรียก API จากฝั่ง server เท่านั้น token อยู่ใน cookie แบบ httpOnly ไม่ส่งถึง JavaScript ของเบราว์เซอร์ */
export async function api<T = void>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = (await cookies()).get(SESSION)?.value, form = init.body instanceof FormData;
  const send = (token?: string) => fetch(base + path, {
    method: init.method ?? 'GET', cache: 'no-store',
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(init.body && !form ? { 'content-type': 'application/json' } : {}) },
    body: form ? (init.body as FormData) : init.body ? JSON.stringify(init.body) : undefined,
  });
  let r = await send(token);
  // session ใช้ไม่ได้แล้ว: ให้ดูหน้าสาธารณะแบบผู้เยี่ยมชม ส่วนที่ต้องเข้าสู่ระบบยังได้ 401 เหมือนเดิม
  if (r.status === 401 && token && !init.method) r = await send();
  const text = await r.text(), data = text ? JSON.parse(text) : undefined;
  if (!r.ok) throw new ApiError(r.status, r.status < 500 || r.status === 503 ? (data?.message ?? 'ทำรายการไม่สำเร็จ') : 'ระบบขัดข้อง ลองใหม่อีกครั้ง');
  return data as T;
}
/** ไฟล์ส่วนตัว ส่งต่อจาก API โดยไม่ผ่านเส้นทางภาพสาธารณะ */
export async function apiFile(path: string) {
  const token = (await cookies()).get(SESSION)?.value;
  return fetch(base + path, { cache: 'no-store', headers: token ? { authorization: `Bearer ${token}` } : {} });
}
/** ส่งไฟล์ใหญ่ต่อให้ API โดยไม่อ่านทั้งไฟล์ก่อน */
export async function apiUpload(path: string, body: ReadableStream, type: string) {
  const token = (await cookies()).get(SESSION)?.value;
  return fetch(base + path, { method: 'POST', cache: 'no-store', body, duplex: 'half', headers: { 'content-type': type, ...(token ? { authorization: `Bearer ${token}` } : {}) } } as RequestInit);
}
/** สำหรับ route ที่ไม่ผ่าน proxy.ts ใช้ได้เฉพาะใน Route Handler เพราะต้องตั้ง cookie */
export async function renewSession() {
  const jar = await cookies(), refresh = jar.get(REFRESH)?.value;
  if (!googleOn || !refresh || jar.has(SESSION)) return;
  const s = await refreshSession(refresh);
  if (s === 'invalid') jar.delete(REFRESH); else if (s) saveSession(jar, s);
}
/** token หมดอายุถือว่ายังไม่เข้าสู่ระบบ */
export const getMe = cache(async (): Promise<Me | null> => {
  if (!(await cookies()).has(SESSION)) return null;
  try { return await api<Me>('/me'); } catch (e) { if (e instanceof ApiError && e.status === 401) return null; throw e; }
});
export async function requireMe(next: string) { return (await getMe()) ?? redirect(`/login?next=${encodeURIComponent(next)}`); }
export const orNull = async <T,>(p: Promise<T>) => { try { return await p; } catch (e) { if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null; throw e; } };
