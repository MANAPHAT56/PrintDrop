import { apiFile } from '@/lib/api';

const IMAGES = ['image/png', 'image/jpeg', 'image/webp'];
/** ภาพของงานจ้างผลิต API ตรวจสิทธิ์จาก session ทุกครั้ง ห้ามเก็บใน cache สาธารณะ */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await apiFile(`/hire/images/${encodeURIComponent((await params).id)}`), type = r.headers.get('content-type') ?? '';
  if (!r.ok || !IMAGES.includes(type)) return new Response(null, { status: r.status === 401 ? 401 : 404 });
  return new Response(r.body, { headers: { 'content-type': type, 'x-content-type-options': 'nosniff', 'cache-control': 'private, no-store' } });
}
