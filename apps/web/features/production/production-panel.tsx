import { PRODUCTION_TERMS, type ProductionView } from '@printdrop/shared';
import { Badge, Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { acceptProduction, deleteProductionFile, shareProduction } from '@/lib/actions';
import { fileSize, thaiDateTime } from '@/lib/format';
import { ProductionUpload } from './production-upload';

/** ไฟล์สำหรับผลิตในหน้าผลงาน เห็นเฉพาะเจ้าของกับร้านที่เจ้าของเลือก */
export function ProductionPanel({ designId, v }: { designId: string; v: ProductionView }) {
  const canDownload = v.owner || !!v.acceptedAt;
  return (
    <div id="production"><Panel title={`ไฟล์สำหรับผลิต (${v.files.length})`}>
      <p className="mb-4 text-gray">{v.owner ? 'เห็นเฉพาะคุณและร้านที่คุณเลือก ผู้ซื้อและร้านอื่นโหลดไม่ได้' : 'ดีไซเนอร์เปิดไฟล์นี้ให้ร้านของคุณเท่านั้น'}</p>
      {v.files.length > 0 ? <ul className="mb-5 divide-y divide-line">{v.files.map((f) => <li key={f.id} className="flex flex-wrap items-center gap-3 py-3">
        <span className="min-w-40 flex-1 wrap-anywhere"><b>{f.name}</b><br /><small className="text-gray">{fileSize(f.size)} · ใส่เมื่อ {thaiDateTime(f.createdAt)}</small></span>
        {/* ใช้ a ธรรมดา เพราะ Link อาจโหลดล่วงหน้าแล้วจดประวัติผิด */}
        {canDownload && <a className={v.owner ? 'btn-alt' : 'btn'} href={`/production/${f.id}`} download aria-label={`โหลด ${f.name}`}>{v.owner ? 'โหลด' : 'โหลดไฟล์ผลิต'}</a>}
        {v.editable && <ActionForm action={deleteProductionFile} className="" fields={{ id: f.id }} tone="btn-bad" submit="ลบ" label={`ลบ ${f.name}`} confirm={`ลบ ${f.name}? ร้านจะโหลดไฟล์นี้ไม่ได้อีก`} />}</li>)}</ul>
        : <p className="mb-5">{v.owner ? 'ยังไม่มีไฟล์ ร้านต้องใช้ไฟล์นี้พิมพ์ตัวอย่างและผลิตจริง' : 'ดีไซเนอร์ยังไม่ได้ใส่ไฟล์'}</p>}
      {!v.owner && (v.acceptedAt ? <p className="text-sm text-gray">ยอมรับข้อตกลงเมื่อ {thaiDateTime(v.acceptedAt)}: {PRODUCTION_TERMS} ดีไซเนอร์เห็นประวัติการโหลดของร้าน</p>
        : <ActionForm action={acceptProduction} fields={{ id: designId, terms: PRODUCTION_TERMS }} submit="ยอมรับและเปิดไฟล์"><label className="flex items-baseline gap-3"><input type="checkbox" required />{PRODUCTION_TERMS}</label><p className="text-sm text-gray">ยอมรับครั้งเดียวต่อหนึ่งงาน ดีไซเนอร์จะเห็นว่าร้านโหลดไฟล์ไหนเมื่อไร</p></ActionForm>)}
      {v.editable && <ProductionUpload url={`/production/upload/${designId}`} count={v.files.length} />}
      {v.owner && <>
        <h3 className="mb-2 mt-6">ร้านที่โหลดได้</h3>
        {v.shops.length ? <ul className="divide-y divide-line">{v.shops.map((s) => <li key={s.quoteId} className="flex flex-wrap items-center gap-3 py-3"><span className="min-w-40 flex-1"><b>{s.shop.name}</b><br /><small className="text-gray">{s.acceptedAt ? `ยอมรับข้อตกลงเมื่อ ${thaiDateTime(s.acceptedAt)}` : 'ยังไม่ได้ยอมรับข้อตกลง'}</small></span><Badge tone={s.open ? 'ok' : 'warn'}>{s.open ? 'โหลดได้' : 'โหลดไม่ได้'}</Badge>
          {!s.chosen && v.editable && <ActionForm action={shareProduction} className="" fields={{ id: s.quoteId, on: s.open ? '1' : '0' }} tone="btn-alt" submit={s.open ? 'ปิดสิทธิ์' : 'เปิดให้ทำตัวอย่าง'} label={`${s.open ? 'ปิดสิทธิ์' : 'เปิดไฟล์ให้'} ${s.shop.name}`} />}</li>)}</ul> : <p className="text-gray">ยังไม่มีร้านเสนอราคา</p>}
        <p className="mt-2 text-sm text-gray">เมื่อเลือกร้านและเปิดจองแล้ว เฉพาะร้านนั้นที่โหลดได้จนส่งมอบครบ ไฟล์ที่ร้านโหลดไปแล้วเรียกคืนไม่ได้</p>
        <h3 className="mb-2 mt-6">ประวัติการโหลด</h3>
        {v.downloads.length ? <ul className="grid gap-2">{v.downloads.map((x) => <li key={x.id} className="wrap-anywhere">{x.shop} โหลด {x.file} <span className="text-gray">{thaiDateTime(x.at)}</span></li>)}</ul> : <p className="text-gray">ยังไม่มีร้านโหลดไฟล์</p>}</>}
    </Panel></div>
  );
}
