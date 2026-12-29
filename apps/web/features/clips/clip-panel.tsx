'use client';
import { type ClipView, type CommentView, REPORT_REASONS } from '@printdrop/shared';
import { useEffect, useRef, useState, useTransition } from 'react';
import { ActionForm } from '@/components/ui/action-form';
import { report } from '@/lib/actions';
import { addClipComment, clipComments, removeClipComment } from '@/lib/clip-actions';

const ReportForm = ({ target, next }: { target: Record<string, string>; next: string }) => <ActionForm action={report} className="grid gap-3" fields={{ ...target, next }} tone="btn-bad" submit="ส่งรายงาน"><label>เหตุผล<select name="reason" required defaultValue=""><option value="" disabled>เลือกเหตุผล</option>{Object.entries(REPORT_REASONS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label><label>รายละเอียด<input name="detail" maxLength={300} /></label></ActionForm>;

/** แผ่นความคิดเห็นหรือรายงาน มือถือขึ้นจากด้านล่าง */
export function ClipPanel({ clip, kind, onClose, onCount }: { clip: ClipView; kind: 'comments' | 'report'; onClose: () => void; onCount: (n: number) => void }) {
  const dialog = useRef<HTMLDialogElement>(null), [list, setList] = useState<CommentView[] | null>(null), [text, setText] = useState(''), [error, setError] = useState(''), [pending, start] = useTransition(), next = `/videos?v=${clip.id}`;
  useEffect(() => { const el = dialog.current; if (el && !el.open) el.showModal(); }, []);
  useEffect(() => { if (kind !== 'comments') return; let live = true; clipComments(clip.id).then((r) => { if (!live) return; if (r.data) setList(r.data); else setError(r.error ?? ''); }, () => live && setError('โหลดความคิดเห็นไม่สำเร็จ')); return () => { live = false; }; }, [clip.id, kind]);
  const change = (work: () => Promise<{ data?: CommentView[]; error?: string }>, by: number, done?: () => void) => start(async () => { const r = await work(); if (r.data) { setList(r.data); onCount(Math.max(0, clip.comments + by)); setError(''); done?.(); } else setError(r.error ?? ''); });
  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} aria-labelledby="clip-panel" className="mx-auto mb-0 mt-auto w-full max-w-lg rounded-t-card bg-white text-ink backdrop:bg-ink/60 md:my-auto md:rounded-card">
      <div className="flex max-h-[75dvh] flex-col p-5">
        <div className="mb-3 flex items-center justify-between gap-4"><h2 id="clip-panel">{kind === 'report' ? 'รายงานวิดีโอ' : `ความคิดเห็น (${clip.comments})`}</h2><button type="button" className="btn-alt" onClick={() => dialog.current?.close()}>ปิด</button></div>
        {kind === 'report' ? <ReportForm target={{ clipId: clip.id }} next={next} /> : <>
          <ul className="min-h-24 flex-1 divide-y divide-line overflow-y-auto">{list?.map((m) => <li key={m.id} className="flex flex-wrap items-start justify-between gap-3 py-3"><p className="min-w-0 flex-1 wrap-anywhere"><b>{m.author}</b><br />{m.text}</p>{m.mine ? <button type="button" className="btn-alt text-sm" disabled={pending} onClick={() => change(() => removeClipComment(clip.id, m.id), -1)}>ลบ</button> : <details><summary className="cursor-pointer text-sm text-bad">รายงาน</summary><div className="mt-2"><ReportForm target={{ commentId: m.id }} next={next} /></div></details>}</li>)}{!list?.length && <li className="py-3 text-gray">{list ? 'ยังไม่มีความคิดเห็น' : error ? '' : 'กำลังโหลด'}</li>}</ul>
          <form className="mt-3 flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); change(() => addClipComment(clip.id, text), 1, () => setText('')); }}><label className="flex-1">แสดงความคิดเห็น<input value={text} onChange={(e) => setText(e.target.value)} required maxLength={300} /></label><button className="btn" disabled={pending}>โพสต์</button></form>
          <p role="status" className="mt-2 text-bad">{error}</p></>}
      </div>
    </dialog>
  );
}
