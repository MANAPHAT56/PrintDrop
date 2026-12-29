'use client';
import { FIELD_TYPES, type FieldType, MAX_FIELDS, MAX_QUANTITY, type PremiumTemplateInput } from '@printdrop/shared';
import { type FormEvent, useState, useTransition } from 'react';
import { savePremiumTemplate } from '@/lib/actions';

type Draft = { id: string; label: string; type: FieldType; required: boolean; options: string };
const mini = 'rounded-full bg-soft px-3 py-1 text-sm font-semibold disabled:opacity-40';

/** ร้านออกแบบแบบฟอร์มขอใบเสนอราคาเอง จำนวนและช่องทางติดต่อกลับมีให้ทุกแบบฟอร์ม */
export function TemplateForm({ value }: { value: PremiumTemplateInput }) {
  const [open, setOpen] = useState(value.open), [note, setNote] = useState(value.note), [min, setMin] = useState(String(value.minQuantity));
  const [fields, setFields] = useState<Draft[]>(() => value.fields.map((f) => ({ ...f, options: f.options.join('\n') })));
  const [result, setResult] = useState<{ error?: string; ok?: string } | null>(null), [pending, start] = useTransition();
  const change = (i: number, patch: Partial<Draft>) => { setResult(null); setFields((v) => v.map((f, at) => (at === i ? { ...f, ...patch } : f))); };
  const move = (i: number, by: number) => setFields((v) => { const next = [...v], [f] = next.splice(i, 1); next.splice(i + by, 0, f!); return next; });
  const add = () => setFields((v) => { let n = v.length + 1; while (v.some((f) => f.id === `f${n}`)) n++; return [...v, { id: `f${n}`, label: '', type: 'TEXT', required: true, options: '' }]; });
  const save = (e: FormEvent) => {
    e.preventDefault();
    start(async () => setResult(await savePremiumTemplate({ open, note, minQuantity: Number(min), fields: fields.map((f) => ({ ...f, options: f.type === 'CHOICE' ? f.options.split('\n').map((x) => x.trim()).filter(Boolean) : [] })) })));
  };
  return (
    <form onSubmit={save} className="grid gap-5">
      <label className="flex items-baseline gap-3"><input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} /><span><b>เปิดรับคำขอใบเสนอราคา</b><br /><span className="text-sm text-gray">ปิดแล้วลูกค้ายังเห็นผลงานและกดติดต่อร้านได้</span></span></label>
      <div className="grid gap-4 md:grid-cols-2"><label>รับขั้นต่ำ (ชิ้น)<input type="number" min={1} max={MAX_QUANTITY} required value={min} onChange={(e) => setMin(e.target.value)} /></label><label>ข้อความถึงลูกค้า (ไม่บังคับ)<input maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="เช่น ส่งโลโก้เป็น PDF จะคมที่สุด" /></label></div>
      <fieldset className="grid gap-3"><legend className="mb-1 font-semibold">ช่องที่ให้ลูกค้ากรอก ({fields.length}/{MAX_FIELDS})</legend>
        <p className="text-sm text-gray">จำนวนชิ้นและช่องทางติดต่อกลับมีให้อยู่แล้ว ห้ามขอรหัสผ่าน เลขบัตร หรือข้อมูลการเงิน</p>
        <ol className="grid gap-3">{fields.map((f, i) => <li key={f.id} className="grid gap-3 rounded-field bg-white p-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_11rem]"><label>คำถาม<input required maxLength={60} value={f.label} onChange={(e) => change(i, { label: e.target.value })} /></label><label>รูปแบบ<select value={f.type} onChange={(e) => change(i, { type: e.target.value as FieldType })}>{Object.entries(FIELD_TYPES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label></div>
          {f.type === 'CHOICE' && <label>ตัวเลือก (บรรทัดละหนึ่งข้อ 2 ถึง 10 ข้อ)<textarea required rows={3} value={f.options} onChange={(e) => change(i, { options: e.target.value })} /></label>}
          <div className="flex flex-wrap items-center gap-2"><label className="mr-auto flex items-center gap-2"><input type="checkbox" checked={f.required} onChange={(e) => change(i, { required: e.target.checked })} />ต้องกรอก</label>
            <button type="button" className={mini} disabled={!i} onClick={() => move(i, -1)} aria-label={`เลื่อนช่อง ${i + 1} ขึ้น`}>ขึ้น</button><button type="button" className={mini} disabled={i === fields.length - 1} onClick={() => move(i, 1)} aria-label={`เลื่อนช่อง ${i + 1} ลง`}>ลง</button><button type="button" className={`${mini} text-bad`} onClick={() => setFields((v) => v.filter((x) => x.id !== f.id))} aria-label={`ลบช่อง ${i + 1}`}>ลบ</button></div></li>)}</ol>
        <button type="button" className="btn-alt justify-self-start" disabled={fields.length >= MAX_FIELDS} onClick={add}>เพิ่มช่อง</button></fieldset>
      <div className="flex flex-wrap items-center gap-4"><button className="btn" disabled={pending}>บันทึกแบบฟอร์ม</button><span role="status" className={result?.error ? 'text-bad' : 'text-ok'}>{result?.error ?? result?.ok}</span></div>
    </form>
  );
}
