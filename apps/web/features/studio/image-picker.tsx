'use client';
import { MAX_IMAGE_BYTES, MAX_IMAGES } from '@printdrop/shared';
import { useEffect, useRef, useState } from 'react';
import { uploadImage } from '@/lib/actions';

/** value คือสิ่งที่ส่งให้ API: URL ภาพเดิม หรือ key ของภาพที่เพิ่งอัปโหลด ไม่มีค่าคือกำลังอัปโหลด */
interface Item { id: string; value?: string; src?: string }
const TYPES = ['image/png', 'image/jpeg', 'image/webp'], mini = 'rounded-full bg-soft px-2.5 py-1 text-sm font-semibold disabled:opacity-40';
const start = (images: string[]): Item[] => images.map((src) => ({ id: src, value: src, src }));

/** อัปโหลดทีละภาพทันทีที่เลือก เพราะรวมกันทั้งโพสต์จะใหญ่เกินกว่าส่งครั้งเดียว */
export function ImagePicker({ initial = [], label = 'ภาพดีไซน์' }: { initial?: string[]; label?: string }) {
  const [items, setItems] = useState<Item[]>(() => start(initial)), [errors, setErrors] = useState<string[]>([]), input = useRef<HTMLInputElement>(null);
  const busy = items.some((x) => !x.value);
  useEffect(() => { input.current?.setCustomValidity(busy ? 'รอภาพอัปโหลดให้เสร็จก่อน' : ''); }, [busy]);
  // ฟอร์มถูกล้างหลังโพสต์สำเร็จ
  useEffect(() => { const form = input.current?.form, reset = () => { setItems([]); setErrors([]); }; form?.addEventListener('reset', reset); return () => form?.removeEventListener('reset', reset); }, []);

  async function add(files: File[]) {
    const problems: string[] = [], ok = files.filter((f) => { const p = !TYPES.includes(f.type) ? 'ใช้ได้เฉพาะ PNG, JPG หรือ WebP' : f.size > MAX_IMAGE_BYTES ? 'ใหญ่เกิน 5 MB' : ''; if (p) problems.push(`${f.name}: ${p}`); return !p; });
    const room = MAX_IMAGES - items.length;
    if (ok.length > room) problems.push(`ใส่ได้ไม่เกิน ${MAX_IMAGES} ภาพ ตัดออก ${ok.length - room} ภาพ`);
    setErrors(problems);
    const queue = ok.slice(0, room).map((file) => ({ file, id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}` }));
    setItems((v) => [...v, ...queue.map(({ id }) => ({ id }))]);
    for (const { file, id } of queue) {
      const data = new FormData(); data.set('image', file);
      const r = await uploadImage(data).catch(() => ({ key: undefined, error: 'อัปโหลดไม่สำเร็จ ลองใหม่' }));
      if (r.key) setItems((v) => v.map((x) => (x.id === id ? { id, value: r.key, src: `/files/images/${r.key}` } : x)));
      else { setItems((v) => v.filter((x) => x.id !== id)); setErrors((v) => [...v, `${file.name}: ${r.error}`]); }
    }
  }
  const move = (i: number, by: number) => setItems((v) => { const next = [...v], [x] = next.splice(i, 1); next.splice(i + by, 0, x!); return next; });

  return (
    <div>
      <label>{label} ({items.length}/{MAX_IMAGES})
        <input ref={input} type="file" multiple accept={TYPES.join(',')} required={!items.length} disabled={items.length >= MAX_IMAGES && !busy} onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; void add(files); }} /></label>
      <p className="mt-1 text-sm text-gray">PNG, JPG หรือ WebP ภาพละไม่เกิน 5 MB เลือกพร้อมกันหลายภาพได้ ภาพแรกเป็นภาพปก</p>
      {items.length > 0 && <ol className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{items.map((x, i) => <li key={x.id} className="grid gap-2">
        <div className="relative aspect-square overflow-hidden rounded-field bg-line">{x.src ? <img src={x.src} alt={`ภาพที่ ${i + 1}`} className="size-full object-cover" /> : <span className="grid size-full place-items-center text-sm text-gray">กำลังอัปโหลด</span>}{i === 0 && <span className="absolute left-2 top-2 rounded-full bg-ink px-2.5 py-0.5 text-sm font-semibold text-white">ภาพปก</span>}</div>
        <div className="flex gap-1"><button type="button" className={mini} disabled={!i} onClick={() => move(i, -1)} aria-label={`เลื่อนภาพที่ ${i + 1} ไปก่อนหน้า`}>‹</button><button type="button" className={mini} disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={`เลื่อนภาพที่ ${i + 1} ไปถัดไป`}>›</button><button type="button" className={`${mini} ml-auto text-bad`} disabled={!x.value} onClick={() => setItems((v) => v.filter((y) => y.id !== x.id))} aria-label={`เอาภาพที่ ${i + 1} ออก`}>เอาออก</button></div>
        {x.value && <input type="hidden" name="images" value={x.value} />}</li>)}</ol>}
      <div role="status" className="mt-2 text-sm text-bad wrap-anywhere">{errors.map((e, i) => <p key={i}>{e}</p>)}</div>
    </div>
  );
}
