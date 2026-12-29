import { type AdminOrders, ORDER_STATUS_LABEL, ORDER_STATUSES } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OrderRows } from '@/features/studio/order-rows';
import { api, requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'คำสั่งซื้อทั้งหมด' };
export default async function AllOrders({ searchParams }: PageProps<'/studio/orders'>) {
  if ((await requireMe('/studio/orders')).role !== 'ADMIN') notFound();
  const q = await searchParams, n = Number(q.page), status = ORDER_STATUSES.find((s) => s === q.status);
  const href = (s: string | undefined, page = 1) => `/studio/orders?${new URLSearchParams({ ...(s ? { status: s } : {}), ...(page > 1 ? { page: String(page) } : {}) })}`;
  const { items, page, pages, counts } = await api<AdminOrders>(`/orders/all?page=${Number.isInteger(n) && n > 0 && n <= 1000 ? n : 1}${status ? `&status=${status}` : ''}`);
  const all = Object.values(counts).reduce((a, b) => a + b, 0);
  return (
    <>
      <Link className="link" href="/studio">กลับหลังบ้าน</Link>
      <h1 className="py-4">คำสั่งซื้อทั้งหมด</h1>
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="กรองตามสถานะ">{[undefined, ...ORDER_STATUSES].map((s) => <Link key={s ?? 'all'} href={href(s)} aria-current={s === status ? 'page' : undefined} className={s === status ? 'btn' : 'btn-alt'}>{s ? ORDER_STATUS_LABEL[s] : 'ทั้งหมด'} ({s ? counts[s] : all})</Link>)}</nav>
      <section className="panel"><OrderRows items={items} />
        {pages > 1 && <nav className="mt-5 flex flex-wrap items-center justify-center gap-4" aria-label="เปลี่ยนหน้าคำสั่งซื้อ">{page > 1 && <Link className="btn-alt" href={href(status, page - 1)}>ก่อนหน้า</Link>}<span>หน้า {page} จาก {pages}</span>{page < pages && <Link className="btn-alt" href={href(status, page + 1)}>ถัดไป</Link>}</nav>}</section>
    </>
  );
}
