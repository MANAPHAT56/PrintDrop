import type { OrderView } from '@printdrop/shared';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Meter, OrderBadge, Panel, Stepper } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { requestRefund, review, simulatePayment } from '@/lib/actions';
import { api, orNull, requireMe } from '@/lib/api';
import { baht, pieces, thaiDate } from '@/lib/format';

const Score = ({ name, label }: { name: string; label: string }) => <label>{label}<select name={name} required defaultValue=""><option value="" disabled>เลือกคะแนน</option>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select></label>;
export default async function OrderPage({ params }: PageProps<'/orders/[id]'>) {
  const { id } = await params; await requireMe(`/orders/${id}`);
  const o = await orNull(api<OrderView>(`/orders/${encodeURIComponent(id)}`)); if (!o) notFound();
  return (
    <>
      <h1 className="py-4">คำสั่งซื้อ PD-{o.number}</h1>
      <section className="panel flex flex-wrap items-center gap-5"><img src={o.design.imageUrl} alt="" className="w-24 rounded-field bg-line sm:w-32" /><div className="min-w-40 flex-1"><h2><Link href={`/designs/${o.design.slug}`}>{o.design.name}</Link></h2><p>{pieces(o)} · {o.payMode === 'FULL' ? 'เต็มจำนวน' : 'มัดจำ'} <b>{baht(o.amountSatang)}</b></p></div><OrderBadge status={o.status} /></section>
      {o.status === 'PENDING_PAYMENT' && <Panel title="ชำระเงิน">{o.payment?.simulated ? <><p className="mb-4">ระบบจำลอง ไม่มีการตัดเงินจริง เลือกผลลัพธ์ที่ต้องการทดสอบ</p><div className="flex flex-wrap gap-3"><ActionForm action={simulatePayment} className="" fields={{ id: o.payment.id, outcome: 'SUCCEEDED' }} submit="จำลองจ่ายสำเร็จ" /><ActionForm action={simulatePayment} className="" fields={{ id: o.payment.id, outcome: 'FAILED' }} tone="btn-bad" submit="จำลองจ่ายไม่สำเร็จ" /></div></> : <p>กำลังรอผลจากผู้ให้บริการชำระเงิน</p>}</Panel>}
      {o.status === 'PAYMENT_FAILED' && <Panel title="ชำระเงินไม่สำเร็จ"><p className="mb-4">ไม่มีการตัดเงิน และยอดจองยังไม่ถูกนับ</p><Link className="btn" href={`/checkout/${o.design.slug}`}>จองใหม่</Link></Panel>}
      {o.status !== 'PAYMENT_FAILED' && <Panel title="ติดตามแคมเปญ"><p>ชำระแล้ว {o.campaign.paid} จาก {o.campaign.goal} ชิ้น</p><Meter {...o.campaign} /><Stepper status={o.design.status} /></Panel>}
      {o.shipment && <Panel title="การจัดส่ง"><p className="wrap-anywhere">{o.shipment.carrier} · เลขพัสดุ <b>{o.shipment.trackingNumber}</b></p><p className="text-sm text-gray">ร้านแจ้งส่งเมื่อ {thaiDate(o.shipment.shippedAt)}</p></Panel>}
      {o.status === 'PAID' && o.design.status === 'COMPLETED' && !o.reviewed && <Panel title="รีวิวงานนี้"><ActionForm action={review} fields={{ id: o.id }} submit="ส่งรีวิว"><Score name="designScore" label="คะแนนผลงาน" /><Score name="shopScore" label="คะแนนร้านผลิต" /><label>ความเห็น<input name="text" required maxLength={300} /></label></ActionForm></Panel>}
      {o.reviewed && <p className="mt-6 text-ok">✓ คุณรีวิวงานนี้แล้ว</p>}
      {o.refundReason && <p className="mt-6 wrap-anywhere">เหตุผลที่ขอคืนเงิน: {o.refundReason}</p>}
      {o.status === 'PAID' && o.refundRejection && <p className="mt-2 wrap-anywhere"><b>ทีมงานไม่อนุมัติคืนเงิน:</b> {o.refundRejection}</p>}
      {o.status === 'PAID' && <details className="mt-6"><summary className="cursor-pointer text-bad">ขอคืนเงิน</summary><div className="panel mt-3"><ActionForm action={requestRefund} fields={{ id: o.id }} tone="btn-bad" submit="ส่งคำขอคืนเงิน"><label>เหตุผล<input name="reason" required maxLength={300} /></label></ActionForm></div></details>}
    </>
  );
}
