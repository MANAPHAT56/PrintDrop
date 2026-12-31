import { type HireJobView, PRODUCTION_TERMS } from '@printdrop/shared';
import { Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { ProductionUpload } from '@/features/production/production-upload';
import { acceptHireTerms, deleteHireFile } from '@/lib/actions';
import { fileSize, thaiDateTime } from '@/lib/format';

/** ไฟล์พิมพ์ เห็นเฉพาะเจ้าของกับร้านที่ถูกเลือก */
export function HireFiles({ j }: { j: HireJobView }) {
  const owner = j.as === 'OWNER', won = j.as === 'SHOP' && j.state === 'CHOSEN';
  return (
    <Panel title={`ไฟล์สำหรับผลิต (${j.fileCount})`}>
      <p className="mb-4 text-gray">{owner ? 'ไม่บังคับ ร้านโหลดได้หลังคุณเลือกร้านและร้านยอมรับข้อตกลงแล้ว ร้านอื่นและทีมงานเปิดไม่ได้' : won ? 'ลูกค้าเปิดไฟล์นี้ให้ร้านของคุณเท่านั้น' : j.fileCount ? 'ลูกค้าใส่ไฟล์ไว้แล้ว ร้านที่ถูกเลือกเปิดได้' : 'ลูกค้ายังไม่ได้ใส่ไฟล์'}</p>
      {j.files.length > 0 && <ul className="mb-5 divide-y divide-line">{j.files.map((f) => <li key={f.id} className="flex flex-wrap items-center gap-3 py-3">
        <span className="min-w-40 flex-1 wrap-anywhere"><b>{f.name}</b><br /><small className="text-gray">{fileSize(f.size)} · ใส่เมื่อ {thaiDateTime(f.createdAt)}{owner && f.downloadedAt && ` · ร้านโหลดแล้ว ${thaiDateTime(f.downloadedAt)}`}</small></span>
        {/* ใช้ a ธรรมดา เพราะ Link อาจโหลดล่วงหน้าแล้วจดเวลาผิด */}
        <a className={owner ? 'btn-alt' : 'btn'} href={`/hire/files/${f.id}`} download aria-label={`โหลด ${f.name}`}>โหลด</a>
        {owner && <ActionForm action={deleteHireFile} className="" fields={{ id: f.id }} tone="btn-bad" submit="ลบ" label={`ลบ ${f.name}`} confirm={`ลบ ${f.name}? ร้านจะโหลดไฟล์นี้ไม่ได้อีก`} />}</li>)}</ul>}
      {won && j.fileCount > 0 && (j.termsAcceptedAt ? <p className="text-sm text-gray">ยอมรับข้อตกลงเมื่อ {thaiDateTime(j.termsAcceptedAt)}: {PRODUCTION_TERMS}</p>
        : <ActionForm action={acceptHireTerms} fields={{ id: j.id, terms: PRODUCTION_TERMS }} submit="ยอมรับและเปิดไฟล์"><label className="flex items-baseline gap-3"><input type="checkbox" required />{PRODUCTION_TERMS}</label></ActionForm>)}
      {owner && j.state !== 'CLOSED' && <ProductionUpload url={`/hire/upload/${j.id}`} count={j.files.length} />}
    </Panel>
  );
}
