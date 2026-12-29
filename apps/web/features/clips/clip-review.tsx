import type { PendingClip } from '@printdrop/shared';
import Link from 'next/link';
import { Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { moderateClip } from '@/lib/clip-actions';

export const ClipReview = ({ items }: { items: PendingClip[] }) => <Panel title={`วิดีโอรอตรวจ (${items.length})`}>{items.length ? <ul className="divide-y divide-line">{items.map((c) => { const fields = { id: c.id, revision: String(c.revision) }; return <li key={c.id} className="flex flex-wrap gap-5 py-4">
  <video src={`${c.videoUrl}#t=0.1`} controls preload="metadata" playsInline aria-label={`วิดีโอของ ${c.designer}`} className="aspect-9/16 w-44 rounded-field bg-ink object-contain" />
  <div className="grid min-w-60 flex-1 content-start gap-3 wrap-anywhere"><p><b>{c.designer}</b><br />{c.caption}</p><p className="text-sm text-gray">{c.product ? <>ผูกกับ <Link className="link" href={`/designs/${c.product.slug}`}>{c.product.name}</Link></> : 'ไม่ได้ผูกสินค้า'}</p>
    <ActionForm action={moderateClip} className="" fields={{ ...fields, approve: '1' }} submit="อนุมัติวิดีโอ" label={`อนุมัติวิดีโอของ ${c.designer}`} />
    <details><summary className="cursor-pointer">ไม่อนุมัติ</summary><div className="mt-3"><ActionForm action={moderateClip} fields={{ ...fields, approve: '0' }} tone="btn-alt" submit="ส่งผลไม่อนุมัติ" label={`ส่งผลไม่อนุมัติวิดีโอของ ${c.designer}`}><label>เหตุผล (ดีไซเนอร์จะเห็นข้อความนี้)<input name="reason" required maxLength={300} /></label></ActionForm></div></details></div></li>; })}</ul> : <p className="text-gray">ไม่มีวิดีโอรอตรวจ</p>}</Panel>;
