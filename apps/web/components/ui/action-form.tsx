'use client';
import { type ReactNode, startTransition, useActionState, useEffect, useRef } from 'react';

export type ActionState = { error?: string; ok?: string } | null;
export type FormAction = (prev: ActionState, data: FormData) => Promise<ActionState>;

/** ฟอร์มที่แสดงผลสำเร็จหรือผิดพลาดใต้ปุ่ม และกันกดซ้ำระหว่างส่ง */
export function ActionForm({ action, submit, tone = 'btn', fields = {}, className = 'grid max-w-lg gap-4', confirm: question, pressed, label, children }: {
  action: FormAction; submit: ReactNode; tone?: string; fields?: Record<string, string>; className?: string; confirm?: string; pressed?: boolean; label?: string; children?: ReactNode;
}) {
  const [state, run, pending] = useActionState(action, null), form = useRef<HTMLFormElement>(null);
  // ล้างฟอร์มเฉพาะเมื่อสำเร็จ ถ้าผิดพลาดต้องเหลือสิ่งที่พิมพ์ไว้
  useEffect(() => { if (state && !state.error) form.current?.reset(); }, [state]);
  return (
    <form ref={form} action={run} className={className} onSubmit={(e) => { e.preventDefault(); if (question && !confirm(question)) return; const data = new FormData(e.currentTarget); startTransition(() => run(data)); }}>
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <button className={tone} disabled={pending} aria-pressed={pressed} aria-label={label}>{submit}</button>
      <span role="status" className={state?.error ? 'text-bad' : 'text-ok'}>{state?.error ?? state?.ok}</span>
    </form>
  );
}
