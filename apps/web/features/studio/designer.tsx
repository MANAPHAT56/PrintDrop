import { CATEGORIES, DESIGN_STATUS_LABEL, DESIGNER_NEXT, type DesignStatus } from '@printdrop/shared';
import Link from 'next/link';
import { Badge, DesignBadge, Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { advanceDesign, createDesign, openCampaign } from '@/lib/actions';
import { api } from '@/lib/api';
import { baht } from '@/lib/format';

interface Mine { id: string; slug: string; name: string; status: DesignStatus; moderation: 'PENDING' | 'APPROVED' | 'REJECTED'; quotes: { id: string; unitCostSatang: number; moq: number; leadDays: number; terms: string; shop: { id: string; name: string } }[] }
export async function DesignerStudio() {
  const mine = await api<Mine[]>('/designs/mine');
  return (
    <>
      <Panel title="ผลงานของฉัน"><ul className="divide-y divide-line">{mine.map((d) => { const next = DESIGNER_NEXT[d.status]; return (
        <li key={d.id} className="py-4"><div className="flex flex-wrap items-center gap-3"><Link className="link flex-1 font-semibold" href={`/designs/${d.slug}`}>{d.name}</Link>{d.moderation === 'APPROVED' ? <DesignBadge status={d.status} /> : <Badge tone={d.moderation === 'PENDING' ? 'warn' : 'bad'}>{d.moderation === 'PENDING' ? 'รอตรวจ' : 'ไม่ผ่านการตรวจ'}</Badge>}
          {d.moderation === 'APPROVED' && next && <ActionForm action={advanceDesign} className="" fields={{ id: d.id }} tone="btn-alt" submit={`ไปขั้น${DESIGN_STATUS_LABEL[next]}`} />}</div>
          {d.moderation === 'APPROVED' && d.status === 'PLANNING' && (d.quotes.length ? <div className="mt-4 rounded-s bg-bg p-4"><h3 className="mb-3">เลือกร้านและเปิดจอง</h3><ActionForm action={openCampaign} submit="เปิดพรีออเดอร์">
            <fieldset className="grid gap-2"><legend className="sr-only">ใบเสนอราคา</legend>{d.quotes.map((q) => <label key={q.id} className="flex gap-3 rounded-s border border-line bg-white p-3"><input type="radio" name="quoteId" value={q.id} required /><span><b>{q.shop.name}</b> ต้นทุน {baht(q.unitCostSatang)} · ขั้นต่ำ {q.moq} ชิ้น · {q.leadDays} วัน<br /><small className="text-gray">{q.terms}</small><br /><Link className="link text-sm" href={`/shops/${q.shop.id}`} target="_blank">ดูร้าน {q.shop.name}</Link></span></label>)}</fieldset>
            <label>ราคาขาย (บาท)<input name="price" type="number" min="1" step="0.01" required /></label><label>เป้าหมาย (ชิ้น)<input name="goal" type="number" min="1" required /></label><label>วันปิดจอง<input name="closes" type="date" required /></label>
            <label className="flex items-baseline gap-3"><input type="checkbox" name="sample" required />พิมพ์ตัวอย่างจริงและยืนยันต้นทุนกับร้านแล้ว</label></ActionForm></div> : <p className="mt-2 text-sm text-gray">รอร้านเสนอราคา</p>)}</li>); })}</ul>{!mine.length && <p className="text-gray">ยังไม่มีผลงาน</p>}</Panel>
      <Panel title="โพสต์ผลงานใหม่"><ActionForm action={createDesign} submit="ส่งตรวจสอบ">
        <label>ชื่อผลงาน<input name="name" required maxLength={60} /></label><label>หมวดหมู่<select name="category" required defaultValue=""><option value="" disabled>เลือกหมวดหมู่</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>รายละเอียด วัสดุ และขนาด<textarea name="description" required maxLength={500} rows={3} /></label><label>ภาพดีไซน์ (PNG, JPG, WebP ไม่เกิน 5 MB)<input name="image" type="file" accept="image/png,image/jpeg,image/webp" required /></label>
        <label className="flex items-baseline gap-3"><input type="checkbox" name="ownsRights" required />ฉันเป็นเจ้าของสิทธิ์ในผลงานนี้</label><p className="text-sm text-gray">โพสต์แล้วแบบจะเปิดเผยต่อสาธารณะ ถ้าจะยื่นสิทธิบัตรการออกแบบ ควรปรึกษาผู้เชี่ยวชาญก่อน</p></ActionForm></Panel>
    </>
  );
}
