'use client';
import { MAX_IMAGE_BYTES, MAX_VARIANT_NAME, MAX_VARIANTS, MIN_VARIANTS, type Variant } from '@printdrop/shared';
import { useEffect, useRef, useState } from 'react';
import { uploadImage } from '@/lib/actions';

/** image คือสิ่งที่ส่งให้ API: URL ภาพเดิม หรือ key ของภาพที่เพิ่งอัปโหลด */
interface Row { id: number; name: string; image: string; src?: string; busy?: boolean; error?: string }
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const blank = (id: number): Row => ({ id, name: '', image: '' });

/** เลือกจำนวนแล้วกรอกทีละแบบ ลดจำนวนแล้วเพิ่มกลับ ข้อมูลที่กรอกไว้ยังอยู่ */
export function VariantFields({ initial = [] }: { initial?: Variant[] }) {
  const [rows, setRows] = useState<Row[]>(() => Array.from({ length: MAX_VARIANTS }, (_, i) => { const v = initial[i]; return v ? { id: i, name: v.name, image: v.imageUrl ?? '', src: v.imageUrl ?? undefined } : blank(i); }));
  const [count, setCount] = useState(initial.length), nextId = useRef(MAX_VARIANTS), select = useRef<HTMLSelectElement>(null);
  const shown = rows.slice(0, count), busy = shown.some((r) => r.busy);
  const patch = (id: number, value: Partial<Row>) => setRows((v) => v.map((r) => (r.id === id ? { ...r, ...value } : r)));
  useEffect(() => { select.current?.setCustomValidity(busy ? 'รอภาพปกอัปโหลดให้เสร็จก่อน' : ''); }, [busy]);
  // ฟอร์มถูกล้างหลังโพสต์สำเร็จ
  useEffect(() => { const form = select.current?.form, reset = () => { setRows(Array.from({ length: MAX_VARIANTS }, () => blank(nextId.current++))); setCount(0); }; form?.addEventListener('reset', reset); return () => form?.removeEventListener('reset', reset); }, []);

  async function upload(id: number, file: File) {
    const problem = !TYPES.includes(file.type) ? 'ใช้ได้เฉพาะ PNG, JPG หรือ WebP' : file.size > MAX_IMAGE_BYTES ? 'ภาพใหญ่เกิน 5 MB' : '';
    if (problem) return patch(id, { error: problem });
    patch(id, { busy: true, error: undefined });
    const data = new FormData(); data.set('image', file);
    const r = await uploadImage(data).catch(() => ({ key: undefined, error: 'อัปโหลดไม่สำเร็จ ลองใหม่' }));
    patch(id, r.key ? { busy: false, image: r.key, src: `/files/images/${r.key}` } : { busy: false, error: r.error });
  }
  const remove = (id: number) => { setRows((v) => [...v.filter((r) => r.id !== id), blank(nextId.current++)]); setCount((n) => n - 1); };

  return (
    <div className="grid gap-3">
      <label>จำนวนรูปแบบสินค้า เช่น สี<select ref={select} value={count} onChange={(e) => setCount(Number(e.target.value))}><option value={0}>มีแบบเดียว</option>{Array.from({ length: MAX_VARIANTS - MIN_VARIANTS + 1 }, (_, i) => i + MIN_VARIANTS).map((n) => <option key={n} value={n}>{n} แบบ</option>)}</select></label>
      {count > 0 && <>
        <p className="text-sm text-gray">ผู้ซื้อเลือกหนึ่งแบบตอนจอง ทุกแบบราคาเดียวกัน ภาพปกของรูปแบบไม่นับรวมภาพดีไซน์ ไม่ใส่ก็ได้</p>
        <ol className="grid gap-3">{shown.map((r, i) => (
          <li key={r.id} className="flex flex-wrap items-end gap-3 rounded-field border border-line bg-white p-3">
            <label className="relative grid size-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-field bg-soft text-center text-sm font-semibold focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent">
              {r.busy ? 'กำลังอัปโหลด' : r.src ? <img src={r.src} alt="" className="absolute inset-0 size-full object-cover" /> : 'ใส่ภาพปก'}
              <input type="file" accept={TYPES.join(',')} className="sr-only" disabled={r.busy} aria-label={`ภาพปกของรูปแบบที่ ${i + 1}`} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(r.id, f); }} />
            </label>
            <label className="min-w-40 flex-1">ชื่อรูปแบบที่ {i + 1}<input name="variantName" required maxLength={MAX_VARIANT_NAME} placeholder="เช่น สีดำ" value={r.name} onChange={(e) => patch(r.id, { name: e.target.value })} /></label>
            <input type="hidden" name="variantImage" value={r.image} />
            <div className="flex flex-wrap gap-2 text-sm">{r.src && <button type="button" className="btn-alt" onClick={() => patch(r.id, { image: '', src: undefined })} aria-label={`เอาภาพปกของรูปแบบที่ ${i + 1} ออก`}>เอาภาพออก</button>}{count > MIN_VARIANTS && <button type="button" className="btn-bad" disabled={r.busy} onClick={() => remove(r.id)} aria-label={`ลบรูปแบบที่ ${i + 1}`}>ลบ</button>}</div>
            {r.error && <p role="alert" className="w-full text-sm text-bad">{r.error}</p>}
          </li>))}</ol>
      </>}
    </div>
  );
}
