'use client';
import { MAX_IMAGE_BYTES, MAX_IMAGES } from '@printdrop/shared';
import { useEffect, useRef, useState } from 'react';
import { uploadPrivateFile } from '@/lib/actions';

const TYPES = ['image/png', 'image/jpeg', 'image/webp'];
interface Item { id: string; src: string }
/** ภาพของงานจ้างผลิตเก็บเป็นไฟล์ส่วนตัว ต่างจาก ImagePicker ที่ภาพเปิดสาธารณะ */
export function HireImages({ initial = [] }: { initial?: string[] }) {
  const [items, setItems] = useState<Item[]>(() => initial.map((id) => ({ id, src: `/hire/images/${id}` }))), [busy, setBusy] = useState(0), [errors, setErrors] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null), previews = useRef<string[]>([]);
  useEffect(() => { input.current?.setCustomValidity(busy ? 'รอภาพอัปโหลดให้เสร็จก่อน' : ''); }, [busy]);
  useEffect(() => () => previews.current.forEach((u) => URL.revokeObjectURL(u)), []);
  async function add(picked: File[]) {
    const problems: string[] = [], ok = picked.filter((f) => { const p = !TYPES.includes(f.type) ? 'ใช้ได้เฉพาะ PNG, JPG หรือ WebP' : f.size > MAX_IMAGE_BYTES ? 'ใหญ่เกิน 5 MB' : ''; if (p) problems.push(`${f.name}: ${p}`); return !p; }), room = MAX_IMAGES - items.length;
    if (ok.length > room) problems.push(`ใส่ได้ไม่เกิน ${MAX_IMAGES} ภาพ`);
    const queue = ok.slice(0, room); setErrors(problems); setBusy(queue.length);
    for (const f of queue) {
      const data = new FormData(); data.set('file', f);
      const r = await uploadPrivateFile(data).catch(() => ({ id: undefined, error: 'อัปโหลดไม่สำเร็จ ลองใหม่' }));
      if (r.id) { const item = { id: r.id, src: URL.createObjectURL(f) }; previews.current.push(item.src); setItems((v) => [...v, item]); } else setErrors((v) => [...v, `${f.name}: ${r.error}`]);
      setBusy((n) => n - 1);
    }
  }
  return (
    <div>
      <label>ภาพแบบหรือตัวอย่าง ({items.length}/{MAX_IMAGES})<input ref={input} type="file" multiple accept={TYPES.join(',')} required={!items.length} disabled={items.length >= MAX_IMAGES && !busy} onChange={(e) => { const picked = [...(e.target.files ?? [])]; e.target.value = ''; if (!busy) void add(picked); }} /></label>
      <p className="mt-1 text-sm text-gray">PNG, JPG หรือ WebP ภาพละไม่เกิน 5 MB ร้านที่ยืนยันแล้วและรับผลิตหมวดนี้เห็นทุกภาพ ถ้ามีรายละเอียดที่ยังไม่อยากเปิดเผย อย่าใส่ในภาพ</p>
      {items.length > 0 && <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{items.map((x, i) => <li key={x.id} className="grid gap-2"><img src={x.src} alt={`ภาพที่ ${i + 1}`} className="aspect-square w-full rounded-field bg-line object-cover" /><button type="button" className="justify-self-start rounded-full bg-soft px-3 py-1 text-sm font-semibold text-bad" onClick={() => setItems((v) => v.filter((y) => y.id !== x.id))} aria-label={`เอาภาพที่ ${i + 1} ออก`}>เอาออก</button><input type="hidden" name="images" value={x.id} /></li>)}</ul>}
      <div role="status" className="mt-2 text-sm wrap-anywhere">{busy > 0 && <p className="text-gray">กำลังอัปโหลด</p>}{errors.map((e, i) => <p key={i} className="text-bad">{e}</p>)}</div>
    </div>
  );
}
