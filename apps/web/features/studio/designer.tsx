import { canEditProductionFiles, DESIGN_STATUS_LABEL, DESIGNER_NEXT, type DesignStatus } from '@printdrop/shared';
import Link from 'next/link';
import { Badge, DesignBadge, Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { DesignFields } from '@/features/studio/design-fields';
import { advanceDesign, createDesign, deleteDesign, openCampaign, setOpenDate } from '@/lib/actions';
import { api } from '@/lib/api';
import { baht, dateInput } from '@/lib/format';

interface Mine { interests: number; productionFiles: number; interestedShops: { id: string; name: string; average: number; reviews: number; quoted: boolean }[]; editable: boolean; removable: boolean; id: string; slug: string; name: string; status: DesignStatus; moderation: 'PENDING' | 'APPROVED' | 'REJECTED'; hiddenReason: string | null; expectedOpenAt: string | null; quotes: { id: string; unitCostSatang: number; moq: number; leadDays: number; terms: string; shop: { id: string; name: string } }[] }
export async function DesignerStudio({ page: requested }: { page: number }) {
  const { items: mine, page, pages, total } = await api<{ items: Mine[]; page: number; pages: number; total: number }>(`/designs/mine?page=${requested}`);
  return (
    <>
      <Link className="btn-alt mt-4" href="/studio/videos">วิดีโอของฉัน</Link>
      <Panel title={`สถานะผลงาน (${total})`}><ul className="divide-y divide-line">{mine.map((d) => { const next = DESIGNER_NEXT[d.status]; return (
        <li key={d.id} className="py-4"><div className="flex flex-wrap items-center gap-3"><Link className="link w-full font-semibold sm:w-auto sm:flex-1" href={`/designs/${d.slug}`}>{d.name}</Link>{d.moderation === 'APPROVED' ? <DesignBadge status={d.status} /> : <Badge tone={d.moderation === 'PENDING' ? 'warn' : 'bad'}>{d.moderation === 'PENDING' ? 'รอตรวจ' : d.hiddenReason ? 'ถูกซ่อน' : 'ไม่ผ่านการตรวจ'}</Badge>}
          {d.moderation === 'APPROVED' && next && <ActionForm action={advanceDesign} className="" fields={{ id: d.id }} tone="btn-alt" submit={`ไปขั้น${DESIGN_STATUS_LABEL[next]}`} />}
          {canEditProductionFiles(d.status) && <Link className="btn-alt" href={`/designs/${d.slug}#production`} aria-label={`ไฟล์สำหรับผลิต ${d.name}`}>ไฟล์ผลิต ({d.productionFiles})</Link>}
          {d.editable && <Link className="btn-alt" href={`/studio/designs/${d.slug}/edit`} aria-label={`แก้ไข ${d.name}`}>แก้ไข</Link>}{d.removable && <ActionForm action={deleteDesign} className="" fields={{ id: d.id }} tone="btn-bad" submit="ลบ" label={`ลบ ${d.name}`} confirm={`ลบ ${d.name}? โพสต์จะหายจากทุกหน้าและกู้คืนเองไม่ได้`} />}</div>
          {d.moderation === 'REJECTED' && d.hiddenReason && <p className="mt-2 wrap-anywhere"><b>เหตุผลที่ทีมงานซ่อนโพสต์:</b> {d.hiddenReason}</p>}
          {d.moderation === 'REJECTED' && d.editable && <p className="mt-2 text-sm text-gray">แก้ไขแล้วส่งตรวจใหม่ได้</p>}
          {d.removable && <div className="mt-3 text-sm"><p>สนใจซื้อ {d.interests} คน · <b>ร้านสนใจผลิต {d.interestedShops.length} ร้าน</b></p>{d.interestedShops.length > 0 && <ul className="mt-2 grid gap-2" aria-label={`ร้านที่สนใจผลิต ${d.name}`}>{d.interestedShops.map((s) => <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1"><b>{s.name}</b><span className="text-gray">{s.reviews ? `★ ${s.average.toFixed(1)} (${s.reviews} รีวิว)` : 'ร้านใหม่'}</span>{d.status === 'PLANNING' && <Badge tone={s.quoted ? 'ok' : 'warn'}>{s.quoted ? 'เสนอราคาแล้ว' : 'รอเสนอราคา'}</Badge>}<Link className="link" href={`/shops/${s.id}`} aria-label={`ดูร้าน ${s.name}`}>ดูร้าน</Link></li>)}</ul>}</div>}
          {d.removable && <ActionForm action={setOpenDate} className="mt-3 flex flex-wrap items-end gap-3 text-sm" fields={{ id: d.id }} tone="btn-alt" submit="บันทึกวัน" label={`บันทึกวันเปิดจอง ${d.name}`}><label>คาดว่าเปิดจอง (เว้นว่างได้ ผู้ซื้อเห็นบนการ์ด)<input name="opens" type="date" defaultValue={d.expectedOpenAt ? dateInput(d.expectedOpenAt) : ''} /></label></ActionForm>}
          {d.removable && d.expectedOpenAt && dateInput(d.expectedOpenAt) < dateInput(new Date().toISOString()) && <p className="mt-1 text-sm text-warn">เลยวันที่ตั้งไว้แล้ว ผู้ซื้อจะเห็นว่ายังไม่กำหนด</p>}
          {d.moderation === 'APPROVED' && d.status === 'PLANNING' && (d.quotes.length ? <div className="mt-4 rounded-field bg-white p-4"><h3 className="mb-3">เลือกร้านและเปิดจอง</h3><p className="mb-3 text-sm text-gray">{d.productionFiles ? 'ให้ร้านทำตัวอย่างก่อนได้ ' : 'ยังไม่มีไฟล์สำหรับผลิต '}<Link className="link" href={`/designs/${d.slug}#production`}>{d.productionFiles ? 'เปิดไฟล์ให้ร้าน' : 'ใส่ไฟล์'}</Link></p><ActionForm action={openCampaign} submit="เปิดพรีออเดอร์">
            <fieldset className="grid gap-2"><legend className="sr-only">ใบเสนอราคา</legend>{d.quotes.map((q) => <label key={q.id} className="flex gap-3 rounded-field border border-line bg-white p-3"><input type="radio" name="quoteId" value={q.id} required /><span><b>{q.shop.name}</b> ต้นทุน {baht(q.unitCostSatang)} · ขั้นต่ำ {q.moq} ชิ้น · {q.leadDays} วัน<br /><small className="text-gray">{q.terms}</small><br /><Link className="link text-sm" href={`/shops/${q.shop.id}`} target="_blank">ดูร้าน {q.shop.name}</Link></span></label>)}</fieldset>
            <label>ราคาขาย (บาท)<input name="price" type="number" min="1" step="0.01" required /></label><label>เป้าหมาย (ชิ้น)<input name="goal" type="number" min="1" required /></label><label>วันปิดจอง<input name="closes" type="date" required /></label>
            <label className="flex items-baseline gap-3"><input type="checkbox" name="sample" required />พิมพ์ตัวอย่างจริงและยืนยันต้นทุนกับร้านแล้ว</label></ActionForm></div> : <p className="mt-2 text-sm text-gray">รอร้านเสนอราคา</p>)}</li>); })}</ul>{!mine.length && <p className="text-gray">ยังไม่มีผลงาน</p>}
        {pages > 1 && <nav className="mt-5 flex flex-wrap items-center justify-center gap-4" aria-label="เปลี่ยนหน้าผลงาน">{page > 1 && <Link className="btn-alt" href={`/studio?page=${page - 1}`}>ก่อนหน้า</Link>}<span>หน้า {page} จาก {pages}</span>{page < pages && <Link className="btn-alt" href={`/studio?page=${page + 1}`}>ถัดไป</Link>}</nav>}</Panel>
      <Panel title="โพสต์ผลงานใหม่"><ActionForm action={createDesign} submit="ส่งตรวจสอบ">
        <DesignFields /><p className="text-sm text-gray">โพสต์แล้วแบบจะเปิดเผยต่อสาธารณะ ถ้าจะยื่นสิทธิบัตรการออกแบบ ควรปรึกษาผู้เชี่ยวชาญก่อน</p></ActionForm></Panel>
    </>
  );
}
