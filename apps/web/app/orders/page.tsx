import type { OrderView } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { OrderBadge } from '@/components/ui';
import { api, requireMe } from '@/lib/api';
import { baht, thaiDate } from '@/lib/format';

export const metadata: Metadata = { title: 'คำสั่งซื้อ' };
export default async function Orders() {
  await requireMe('/orders'); const orders = await api<OrderView[]>('/orders');
  return <><h1 className="py-4">คำสั่งซื้อของฉัน</h1>{orders.length ? <ul className="grid gap-3">{orders.map((o) => <li key={o.id}><Link href={`/orders/${o.id}`} className="panel flex flex-wrap items-center gap-4"><img src={o.design.imageUrl} alt="" className="size-16 rounded-s bg-line object-cover" /><span className="min-w-40 flex-1"><b>{o.design.name}</b><br /><small className="text-gray">PD-{o.number} · {thaiDate(o.createdAt)}</small></span><b>{baht(o.amountSatang)}</b><OrderBadge status={o.status} /></Link></li>)}</ul> : <p className="panel">ยังไม่มีคำสั่งซื้อ <Link className="link" href="/?status=PREORDER">ดูแคมเปญที่เปิดจอง</Link></p>}</>;
}
