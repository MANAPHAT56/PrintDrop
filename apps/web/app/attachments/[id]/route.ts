import { apiFile } from '@/lib/api';

/** ไฟล์แนบของคำขอและโพสต์ API ตรวจสิทธิ์จาก session ทุกครั้ง */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await apiFile(`/attachments/${encodeURIComponent((await params).id)}`);
  if (!r.ok) return new Response('ไม่พบไฟล์นี้ หรือคุณไม่มีสิทธิ์เปิด', { status: r.status === 401 ? 401 : 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  return new Response(r.body, { headers: { 'content-type': 'application/octet-stream', 'content-disposition': r.headers.get('content-disposition') ?? 'attachment', 'x-content-type-options': 'nosniff', 'cache-control': 'private, no-store' } });
}
