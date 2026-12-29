import { canHide, DESIGN_STATUS_LABEL, REPORT_REASONS, type ReportedItem } from '@printdrop/shared';
import Link from 'next/link';
import { Panel } from '@/components/ui';
import { Gallery } from '@/components/ui/gallery';
import { ActionForm } from '@/components/ui/action-form';
import { dismissReports, hideReported } from '@/lib/actions';
import { thaiDate } from '@/lib/format';

function Report({ item }: { item: ReportedItem }) {
  const { design: d, comment: c } = item, title = c ? `ความคิดเห็นของ ${c.author}` : `โพสต์ ${d.name}`, fields = { id: item.id, kind: c ? 'comment' : 'design' };
  const gone = c ? c.deleted : d.moderation !== 'APPROVED';
  const name = d.moderation === 'REMOVED' ? <b>{d.name}</b> : <Link className="link font-semibold" href={`/designs/${d.slug}`}>{d.name}</Link>;
  return (
    <li className="grid gap-3 py-4 wrap-anywhere">
      {c ? <div><p>ความคิดเห็นของ <b>{c.author}</b> ใน {name}</p><blockquote className="mt-2 rounded-field bg-white p-3">{c.text}</blockquote></div>
        : <div className="flex flex-wrap gap-4"><div className="w-52"><Gallery images={d.images} name={d.name} className="aspect-square rounded-field" /></div><p className="min-w-48 flex-1">{name} โดย {d.designer}<br /><small className="text-gray">{DESIGN_STATUS_LABEL[d.status]} · {d.description}</small></p></div>}
      <ul className="grid gap-1 text-sm" aria-label={`รายงาน${title}`}>{item.reports.map((r) => <li key={r.id}><b className="text-bad">{REPORT_REASONS[r.reason]}</b> โดย {r.reporter} <span className="text-gray">{thaiDate(r.createdAt)}</span>{r.detail && <><br />{r.detail}</>}</li>)}</ul>
      {gone && <p className="text-sm text-gray">{c ? 'ความคิดเห็นนี้ถูกลบแล้ว' : d.moderation === 'PENDING' ? 'โพสต์นี้ถูกแก้ไขและรอตรวจอยู่ คนทั่วไปมองไม่เห็น' : 'โพสต์นี้ไม่แสดงต่อสาธารณะแล้ว'}</p>}
      {!c && !gone && !canHide(d.status) && <p className="text-sm text-gray">{d.status === 'PREORDER' ? 'ซ่อนไม่ได้ขณะเปิดจอง ต้องปิดรับจองก่อน ถ้ายอดถึงเป้างานจะเข้าสู่การผลิต' : 'ซ่อนไม่ได้จนกว่างานจะส่งมอบครบ เพราะมีผู้ซื้อที่จ่ายเงินแล้ว'}</p>}
      <ActionForm action={dismissReports} className="" fields={{ ...fields, before: item.latestAt }} tone="btn-alt" submit={gone ? 'ปิดเรื่อง' : 'ไม่พบปัญหา ปิดเรื่อง'} label={`ปิดเรื่อง ${title}`} />
      {c && !gone && <ActionForm action={hideReported} className="" fields={fields} tone="btn-bad" submit="ลบความคิดเห็น" label={`ลบ${title}`} confirm={`ลบ${title}? คนทั่วไปจะไม่เห็นอีก`} />}
      {!c && !gone && canHide(d.status) && <details><summary className="cursor-pointer text-bad">ซ่อนโพสต์</summary><div className="mt-3"><ActionForm action={hideReported} fields={{ ...fields, revision: String(d.revision) }} tone="btn-bad" submit="ซ่อนโพสต์" label={`ซ่อน${title}`}><label>เหตุผล (ดีไซเนอร์จะเห็นข้อความนี้)<input name="reason" required maxLength={300} /></label></ActionForm></div></details>}
    </li>
  );
}
export const Reports = ({ items }: { items: ReportedItem[] }) => <Panel title={`รายงานรอตรวจ (${items.length})`}>{items.length ? <ul className="divide-y divide-line">{items.map((x) => <Report key={x.id} item={x} />)}</ul> : <p className="text-gray">ไม่มีรายงานรอตรวจ</p>}</Panel>;
