import type { AdminOrders, DesignCard, ReportedItem, ShopApplication } from '@printdrop/shared';
import Link from 'next/link';
import { Meter, Panel } from '@/components/ui';
import { Gallery } from '@/components/ui/gallery';
import { ActionForm } from '@/components/ui/action-form';
import { OrderRows } from '@/features/studio/order-rows';
import { Reports } from '@/features/studio/reports';
import { approveRefund, closeCampaign, moderate, moderateShop, rejectRefund } from '@/lib/actions';
import { api } from '@/lib/api';
import { baht, thaiDate } from '@/lib/format';

interface Pending { id: string; revision: number; slug: string; name: string; description: string; imageUrl: string; moreImages: string[]; designer: { name: string } }
interface Refund { id: string; number: number; amountSatang: number; refundReason: string | null; buyer: { name: string } }
type Applicant = ShopApplication & { owner: { name: string } };
const links = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['line', 'LINE'], ['website', 'เว็บไซต์']] as const;
export async function AdminStudio() {
  const [pending, open, refunds, shops, reports, orders] = await Promise.all([api<Pending[]>('/designs/pending'), api<{ items: DesignCard[] }>('/designs?status=PREORDER'), api<Refund[]>('/orders/refund-requests'), api<Applicant[]>('/shops/applications'), api<ReportedItem[]>('/reports'), api<AdminOrders>('/orders/all')]);
  return (
    <>
      <Link className="btn-alt mt-4" href="/studio/orders">คำสั่งซื้อทั้งหมด ({orders.total})</Link>
      <Panel title={`ผลงานรอตรวจ (${pending.length})`}>{pending.map((d) => <div key={d.id} className="flex flex-wrap items-center gap-4 border-b border-line py-3"><div className="w-52"><Gallery images={[d.imageUrl, ...d.moreImages]} name={d.name} className="aspect-square rounded-field" /></div><p className="min-w-48 flex-1 wrap-anywhere"><b>{d.name}</b> โดย {d.designer.name}<br /><small className="text-gray">{d.description}</small></p><ActionForm action={moderate} className="" fields={{ id: d.id, revision: String(d.revision), approve: '1' }} submit="อนุมัติขึ้นฟีด" /><ActionForm action={moderate} className="" fields={{ id: d.id, revision: String(d.revision), approve: '0' }} tone="btn-bad" submit="ไม่อนุมัติ" /></div>)}{!pending.length && <p className="text-gray">ไม่มีผลงานรอตรวจ</p>}</Panel>
      <Reports items={reports} />
      <Panel title={`ร้านรอตรวจ (${shops.length})`}>{shops.map((s) => <div key={s.id} className="grid gap-3 border-b border-line py-4 wrap-anywhere">
        <div><p><b>{s.name}</b> โดย {s.owner.name} <span className="text-sm text-gray">ส่งเมื่อ {thaiDate(s.submittedAt)}</span></p><p className="text-sm text-gray">{s.type} · {s.material} · ผลิตประมาณ {s.leadDays} วัน</p>{s.description && <p className="mt-2 whitespace-pre-line">{s.description}</p>}<p className="mt-2 flex flex-wrap gap-4">{links.map(([k, t]) => s[k] && <a key={k} className="link" href={s[k]} target="_blank" rel="noopener noreferrer nofollow">{t}</a>)}{s.phone && <span>โทร {s.phone}</span>}</p></div>
        <ActionForm action={moderateShop} className="" fields={{ id: s.id, revision: String(s.revision), approve: '1' }} submit="อนุมัติร้าน" label={`อนุมัติร้าน ${s.name}`} confirm={`อนุมัติ ${s.name}? ร้านจะแสดงต่อสาธารณะและเสนอราคาได้ทันที`} />
        <details><summary className="cursor-pointer">ไม่อนุมัติ</summary><div className="mt-3"><ActionForm action={moderateShop} fields={{ id: s.id, revision: String(s.revision), approve: '0' }} tone="btn-alt" submit="ส่งผลไม่อนุมัติ" label={`ส่งผลไม่อนุมัติร้าน ${s.name}`}><label>เหตุผล (ผู้สมัครจะเห็นข้อความนี้)<input name="reason" required maxLength={300} /></label></ActionForm></div></details></div>)}{!shops.length && <p className="text-gray">ไม่มีร้านรอตรวจ</p>}</Panel>
      <Panel title="แคมเปญที่เปิดจอง"><p className="mb-3 text-sm text-gray">ระบบปิดจองให้เองเมื่อถึงวันปิด ปุ่มนี้ใช้ปิดก่อนกำหนด ถ้ายอดจ่ายถึงเป้าจะเริ่มผลิต ถ้าไม่ถึงจะคืนเงินทุกคำสั่งซื้อ</p>{open.items.map((d) => d.campaign && <div key={d.id} className="flex flex-wrap items-center gap-5 border-b border-line py-3"><div className="min-w-60 flex-1"><Link className="link font-semibold" href={`/designs/${d.slug}`}>{d.name}</Link> {d.campaign.paid}/{d.campaign.goal}<Meter paid={d.campaign.paid} goal={d.campaign.goal} /></div><ActionForm action={closeCampaign} className="" fields={{ id: d.campaign.id }} tone="btn-bad" submit="ปิดรับจอง" confirm={d.campaign.paid >= d.campaign.goal ? `ปิดรับจอง ${d.name} และเริ่มผลิต?` : `${d.name} ยังไม่ถึงเป้า ปิดรับจองและคืนเงินทุกคำสั่งซื้อ?`} /></div>)}{!open.items.length && <p className="text-gray">ไม่มีแคมเปญที่เปิดอยู่</p>}</Panel>
      <Panel title={`คำสั่งซื้อล่าสุด (ทั้งหมด ${orders.total})`}><OrderRows items={orders.items.slice(0, 5)} /><Link className="btn-alt mt-4" href="/studio/orders">ดูคำสั่งซื้อทั้งหมด</Link></Panel>
      <Panel title={`คำขอคืนเงิน (${refunds.length})`}>{refunds.map((o) => <div key={o.id} className="flex flex-wrap items-center gap-4 border-b border-line py-3"><p className="min-w-48 flex-1 wrap-anywhere"><b>PD-{o.number}</b> {o.buyer.name} · {baht(o.amountSatang)}<br />{o.refundReason}</p><ActionForm action={approveRefund} className="" fields={{ id: o.id }} tone="btn-bad" submit="อนุมัติคืนเงิน" confirm={`คืนเงิน ${baht(o.amountSatang)} ให้ ${o.buyer.name}?`} /><details className="w-full"><summary className="cursor-pointer">ไม่อนุมัติ</summary><div className="mt-3"><ActionForm action={rejectRefund} fields={{ id: o.id }} tone="btn-alt" submit="ส่งผลไม่อนุมัติ" label={`ส่งผลไม่อนุมัติ PD-${o.number}`}><label>เหตุผล (ผู้ซื้อจะเห็นข้อความนี้)<input name="reason" required maxLength={300} /></label></ActionForm></div></details></div>)}{!refunds.length && <p className="text-gray">ไม่มีคำขอ</p>}</Panel>
    </>
  );
}
