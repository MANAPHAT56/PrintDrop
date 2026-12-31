import 'server-only';
import { apiUpload, renewSession } from './api';

const fail = (message: string, status: number) => Response.json({ message }, { status });
/** ส่งไฟล์ต่อให้ API แบบไหลผ่าน ไม่เก็บทั้งไฟล์ในหน่วยความจำของเว็บ */
export async function forwardUpload(request: Request, path: string, max: number, tooBig: string) {
  const type = request.headers.get('content-type') ?? '';
  if (!type.startsWith('multipart/form-data') || !request.body) return fail('ไม่พบไฟล์', 400);
  if (Number(request.headers.get('content-length')) > max + 100_000) return fail(tooBig, 413);
  try {
    await renewSession();
    const r = await apiUpload(path, request.body, type), data = await r.json().catch(() => null) as { message?: string } | null;
    if (r.ok) return Response.json({ ok: true });
    return fail(r.status === 413 ? tooBig : r.status === 401 ? 'เข้าสู่ระบบใหม่แล้วลองอีกครั้ง' : r.status < 500 && data?.message ? data.message : 'อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง', r.status);
  } catch { return fail('อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง', 502); }
}
