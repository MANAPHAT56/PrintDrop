import { type OrderView, REFUND_KIND_LABEL } from '@printdrop/shared';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Meter, OrderBadge, Panel, Stepper } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { AutoRefresh } from '@/features/orders/auto-refresh';
import { requestRefund, resumePayment, review, simulatePayment } from '@/lib/actions';
import { api, orNull, requireMe } from '@/lib/api';
import { baht, pieces, thaiDate } from '@/lib/format';

const Score = ({ name, label }: { name: string; label: string }) => <label>{label}<select name={name} required defaultValue=""><option value="" disabled>เลือกคะแนน</option>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select></label>;
export default async function OrderPage({ params, searchParams }: PageProps<'/orders/[id]'>) {
  const { id } = await params, paid = (await searchParams).paid === '1'; await requireMe(`/orders/${id}`);
  const o = await orNull(api<OrderView>(`/orders/${encodeURIComponent(id)}`)); if (!o) notFound();
  const fee = o.payment?.feeSatang ?? 0, early = o.design.status === 'PREORDER', back = o.payment?.refundSatang, refund = o.payment?.refundStatus;
  return (
    <>
      <h1 className="py-4">คำสั่งซื้อ PD-{o.number}</h1>
      <section className="panel flex flex-wrap items-center gap-5"><img src={o.design.imageUrl} alt="" className="w-24 rounded-field bg-line sm:w-32" /><div className="min-w-40 flex-1"><h2><Link href={`/designs/${o.design.slug}`}>{o.design.name}</Link></h2><p>{pieces(o)} · {o.payMode === 'FULL' ? 'เต็มจำนวน' : 'มัดจำ'} <b>{baht(o.amountSatang)}</b></p></div><OrderBadge status={o.status} /></section>
      {o.status === 'PENDING_PAYMENT' && <Panel title="ชำระเงิน">{o.payment?.simulated ? <><p className="mb-4">ระบบจำลอง ไม่มีการตัดเงินจริง เลือกผลลัพธ์ที่ต้องการทดสอบ</p><div className="flex flex-wrap gap-3"><ActionForm action={simulatePayment} className="" fields={{ id: o.payment.id, outcome: 'SUCCEEDED' }} submit="จำลองจ่ายสำเร็จ" /><ActionForm action={simulatePayment} className="" fields={{ id: o.payment.id, outcome: 'FAILED' }} tone="btn-bad" submit="จำลองจ่ายไม่สำเร็จ" /></div></> : o.payment && <>{paid && <AutoRefresh />}<p className="mb-4">{paid ? 'กำลังยืนยันการชำระเงิน ปกติใช้เวลาไม่กี่วินาที ถ้าจ่ายแล้วไม่ต้องจ่ายซ้ำ' : 'จ่ายผ่านหน้าของ Stripe ลิงก์ใช้ได้ประมาณ 30 นาทีหลังจอง'}</p><ActionForm action={resumePayment} className="" fields={{ id: o.payment.id }} tone={paid ? 'btn-alt' : 'btn'} submit={paid ? 'ยังไม่ได้จ่าย เปิดหน้าจ่ายเงิน' : `ไปชำระเงิน ${baht(o.amountSatang)}`} /></>}</Panel>}
      {o.status === 'PAYMENT_FAILED' && <Panel title="ชำระเงินไม่สำเร็จ"><p className="mb-4">ไม่มีการตัดเงิน และยอดจองยังไม่ถูกนับ</p><Link className="btn" href={`/checkout/${o.design.slug}`}>จองใหม่</Link></Panel>}
      {o.status !== 'PAYMENT_FAILED' && <Panel title="ติดตามแคมเปญ"><p>ชำระแล้ว {o.campaign.paid} จาก {o.campaign.goal} ชิ้น</p><Meter {...o.campaign} /><Stepper status={o.design.status} /></Panel>}
      {o.shipment && <Panel title="การจัดส่ง"><p className="wrap-anywhere">{o.shipment.carrier} · เลขพัสดุ <b>{o.shipment.trackingNumber}</b></p><p className="text-sm text-gray">ร้านแจ้งส่งเมื่อ {thaiDate(o.shipment.shippedAt)}</p></Panel>}
      {o.status === 'PAID' && o.design.status === 'COMPLETED' && !o.reviewed && <Panel title="รีวิวงานนี้"><ActionForm action={review} fields={{ id: o.id }} submit="ส่งรีวิว"><Score name="designScore" label="คะแนนผลงาน" /><Score name="shopScore" label="คะแนนร้านผลิต" /><label>ความเห็น<input name="text" required maxLength={300} /></label></ActionForm></Panel>}
      {o.reviewed && <p className="mt-6 text-ok">✓ คุณรีวิวงานนี้แล้ว</p>}
      {back != null && <p className="mt-6"><b>{refund === 'FAILED' ? 'คืนเงินยังไม่สำเร็จ' : refund ? 'กำลังคืนเงิน' : 'คืนเงินแล้ว'} {baht(back)}</b>{back < o.amountSatang && ` หักค่ารับชำระเงิน ${baht(o.amountSatang - back)}`}{refund === 'FAILED' ? <><br />ทีมงานกำลังจัดการ คุณไม่ต้องส่งคำขอใหม่</> : refund && <><br />ถ้าจ่ายด้วย PromptPay ให้ดูอีเมลจาก Stripe อาจต้องแจ้งบัญชีรับเงินคืน</>}</p>}
      {o.refundReason && <p className="mt-6 wrap-anywhere">เหตุผลที่ขอคืนเงิน: {o.refundKind && `${REFUND_KIND_LABEL[o.refundKind]} · `}{o.refundReason}</p>}
      {o.status === 'REFUND_REQUESTED' && back == null && o.refundKind && <p className="mt-2">{o.refundKind === 'AFTER_PRODUCTION' ? 'ถ้าอนุมัติ ทีมงานจะแจ้งยอดคืน' : `ถ้าอนุมัติ ได้คืน ${baht(o.amountSatang - (o.refundKind === 'BEFORE_PRODUCTION' ? fee : 0))}`}</p>}
      {o.status === 'PAID' && o.refundRejection && <p className="mt-2 wrap-anywhere"><b>ทีมงานไม่อนุมัติคืนเงิน:</b> {o.refundRejection}</p>}
      {o.status === 'PAID' && back == null && <details className="mt-6"><summary className="cursor-pointer text-bad">ขอคืนเงิน</summary><div className="panel mt-3"><ActionForm action={requestRefund} fields={{ id: o.id }} tone="btn-bad" submit="ส่งคำขอคืนเงิน"><fieldset className="grid gap-2"><legend className="mb-1 font-semibold">ขอคืนเพราะอะไร</legend>
        {([['CHANGED_MIND', 'เปลี่ยนใจ', !early ? 'เริ่มผลิตแล้ว ทีมงานพิจารณาเป็นรายกรณี' : fee ? `ได้คืน ${baht(o.amountSatang - fee)} หักค่ารับชำระเงิน ${baht(fee)}` : `ได้คืนเต็ม ${baht(o.amountSatang)}`], ['PROBLEM', 'ของผิด ชำรุด หรือร้านไม่ส่ง', `ถ้าทีมงานตรวจแล้วพบปัญหาจริง ได้คืนเต็ม ${baht(o.amountSatang)}`]] as const).map(([v, t, note]) => <label key={v} className="flex items-start gap-3 rounded-field border border-line p-3"><input type="radio" name="cause" value={v} required className="mt-1" /><span>{t}<br /><small className="text-gray">{note}</small></span></label>)}</fieldset><label>เหตุผล<input name="reason" required maxLength={300} /></label></ActionForm></div></details>}
    </>
  );
}
