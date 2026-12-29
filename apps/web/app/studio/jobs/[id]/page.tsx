import type { ShipmentList } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, DesignBadge } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { ship } from '@/lib/actions';
import { OptionCounts } from '@/features/studio/option-counts';
import { api, orNull, requireMe } from '@/lib/api';
import { pieces } from '@/lib/format';

export const metadata: Metadata = { title: 'รายการจัดส่ง' };
export default async function JobPage({ params, searchParams }: PageProps<'/studio/jobs/[id]'>) {
  const { id } = await params, n = Number((await searchParams).page), requested = Number.isInteger(n) && n > 0 && n <= 1000 ? n : 1;
  if ((await requireMe(`/studio/jobs/${id}`)).role !== 'SHOP') notFound();
  const list = await orNull(api<ShipmentList>(`/campaigns/${encodeURIComponent(id)}/shipments?page=${requested}`)); if (!list) notFound();
  const { design, page, pages } = list, url = `/studio/jobs/${id}`;
  return (
    <>
      <p className="pt-4"><Link className="link" href="/studio">กลับไปงานของร้าน</Link></p>
      <h1 className="wrap-anywhere">รายการจัดส่ง: {design.name}</h1>
      <p className="my-3 flex flex-wrap items-center gap-3"><DesignBadge status={design.status} />ใส่เลขพัสดุแล้ว {list.shipped} จาก {list.total} คำสั่งซื้อ</p>
      <OptionCounts items={list.options} />
      <p className="mb-5 text-sm text-gray">{design.status === 'PRODUCTION' ? 'ใส่เลขพัสดุได้หลังกดเริ่มจัดส่งในหน้างานของร้าน' : design.status === 'SHIPPING' ? 'คำสั่งซื้อที่ยังไม่ส่งอยู่ด้านบน ใส่เลขพัสดุครบแล้วจึงยืนยันส่งมอบได้' : 'ส่งมอบครบแล้ว ที่อยู่ผู้ซื้อจึงไม่แสดงอีก'} · ใช้ที่อยู่เพื่อจัดส่งงานนี้เท่านั้น</p>
      {list.items.length ? <ul className="grid gap-3">{list.items.map((o) => (
        <li key={o.id} className="panel grid gap-4 md:grid-cols-2">
          <div className="wrap-anywhere"><p className="flex flex-wrap items-center gap-2"><b>PD-{o.number}</b> {o.buyer} · {pieces(o)} {o.payMode === 'DEPOSIT' && <Badge tone="warn">จ่ายมัดจำ</Badge>}</p>{o.address && <p className="mt-2 whitespace-pre-line">{o.address}</p>}</div>
          <div className="wrap-anywhere">{o.refundRequested ? <Badge tone="warn">รอพิจารณาคืนเงิน อย่าเพิ่งส่ง</Badge> : <>
            {o.shipment && <p className="mb-3"><Badge tone="ok">ส่งแล้ว</Badge> {o.shipment.carrier} · {o.shipment.trackingNumber}</p>}
            {design.status === 'SHIPPING' && <ActionForm action={ship} fields={{ id: o.id }} tone={o.shipment ? 'btn-alt' : 'btn'} submit={o.shipment ? 'แก้เลขพัสดุ' : 'บันทึกเลขพัสดุ'} label={`${o.shipment ? 'แก้' : 'บันทึก'}เลขพัสดุ PD-${o.number}`}><label>ขนส่ง<input name="carrier" required maxLength={50} list="carriers" defaultValue={o.shipment?.carrier} /></label><label>เลขพัสดุ<input name="trackingNumber" required minLength={5} maxLength={40} pattern="[A-Za-z0-9\-]+" title="ใช้ได้เฉพาะ A-Z, 0-9 และขีด" autoComplete="off" defaultValue={o.shipment?.trackingNumber} /></label></ActionForm>}
            {design.status === 'PRODUCTION' && <p className="text-gray">รอเริ่มจัดส่ง</p>}</>}</div>
        </li>))}</ul> : <p className="panel text-gray">ไม่มีคำสั่งซื้อที่ต้องส่ง</p>}
      <datalist id="carriers">{['ไปรษณีย์ไทย', 'Flash Express', 'J&T Express', 'KEX Express'].map((c) => <option key={c} value={c} />)}</datalist>
      {pages > 1 && <nav className="mt-5 flex flex-wrap items-center justify-center gap-4" aria-label="เปลี่ยนหน้ารายการจัดส่ง">{page > 1 && <Link className="btn-alt" href={`${url}?page=${page - 1}`}>ก่อนหน้า</Link>}<span>หน้า {page} จาก {pages}</span>{page < pages && <Link className="btn-alt" href={`${url}?page=${page + 1}`}>ถัดไป</Link>}</nav>}
    </>
  );
}
