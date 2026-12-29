import type { OrderView, Role } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { OrderBadge } from '@/components/ui';
import { Drip } from '@/components/ui/drip';
import { api, requireMe } from '@/lib/api';
import { baht, pieces, thaiDate } from '@/lib/format';
import { STUDIO_LABEL } from '@/lib/studio-label';

export const metadata: Metadata = { title: 'คำสั่งซื้อของฉัน' };
/** บอกว่างานที่ขายหรือผลิตอยู่ที่ไหน เพราะหน้านี้มีเฉพาะของที่ตัวเองซื้อ */
const elsewhere: Partial<Record<Role, string>> = { DESIGNER: 'ยอดจองผลงานของคุณดูได้จากผลงานในหน้า', SHOP: 'งานที่ร้านต้องผลิตและจัดส่งอยู่ในหน้า' };
/** ความคืบหน้าหลังจ่ายเงิน ฟีดไม่แสดงขั้นผลิตและจัดส่ง ผู้ซื้อจึงดูจากที่นี่ */
function progress(o: OrderView) {
  if (o.status !== 'PAID' && o.status !== 'REFUND_REQUESTED') return null;
  switch (o.design.status) {
    case 'PREORDER': return `รอปิดจอง จองแล้ว ${o.campaign.paid}/${o.campaign.goal} ชิ้น`;
    case 'PRODUCTION': return 'ร้านกำลังผลิต';
    case 'SHIPPING': return o.shipment ? `ส่งแล้ว ${o.shipment.carrier} ${o.shipment.trackingNumber}` : 'ร้านกำลังทยอยส่ง รอเลขพัสดุ';
    case 'COMPLETED': return o.reviewed || o.status !== 'PAID' ? 'ส่งสำเร็จ' : 'ส่งสำเร็จ รีวิวได้แล้ว';
    default: return null;
  }
}
export default async function Orders() {
  const me = await requireMe('/orders'); if (me.role === 'ADMIN') redirect('/studio/orders');
  const orders = await api<OrderView[]>('/orders');
  return <><h1 className="pt-4">คำสั่งซื้อของฉัน</h1><p className="mb-5 mt-1 text-gray">ของที่คุณซื้อ{elsewhere[me.role] && <> · {elsewhere[me.role]} <Link className="link" href="/studio">{STUDIO_LABEL[me.role]}</Link></>}</p>{orders.length ? <ul className="grid gap-3">{orders.map((o) => <li key={o.id}><Link href={`/orders/${o.id}`} className="panel flex flex-wrap items-center gap-4"><img src={o.design.imageUrl} alt="" className="size-16 rounded-field bg-line object-cover" /><span className="min-w-40 flex-1"><b>{o.design.name}</b><br /><small className="text-gray">PD-{o.number} · {pieces(o)} · {thaiDate(o.createdAt)}</small>{progress(o) && <><br /><span className="text-sm font-semibold wrap-anywhere">{progress(o)}</span></>}</span><b>{baht(o.amountSatang)}</b><OrderBadge status={o.status} /></Link></li>)}</ul> : <div className="panel flex flex-wrap items-center gap-4"><Drip mood="sleepy" className="w-12 shrink-0 text-accent" /><p className="flex-1">ยังไม่มีคำสั่งซื้อ</p><Link className="btn" href="/?status=PREORDER">ดูแคมเปญที่เปิดจอง</Link></div>}</>;
}
