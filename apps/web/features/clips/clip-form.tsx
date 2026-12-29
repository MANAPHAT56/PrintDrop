'use client';
import { MAX_CLIP_BYTES, MAX_CLIP_SECONDS, type MyClips } from '@printdrop/shared';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState } from 'react';

type Products = MyClips['products'];
export const ProductSelect = ({ products, value }: { products: Products; value?: string | null }) => <label>ผูกกับสินค้า (ไม่บังคับ)<select name="designId" defaultValue={value ?? ''}><option value="">ไม่ผูกสินค้า</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}{p.visible ? '' : ' (ยังไม่เผยแพร่)'}</option>)}</select></label>;

/** ส่งด้วย XHR เพราะต้องแสดงความคืบหน้าของไฟล์ใหญ่ */
export function ClipForm({ products, product }: { products: Products; product?: string }) {
  const router = useRouter(), input = useRef<HTMLInputElement>(null), xhr = useRef<XMLHttpRequest>(null), [src, setSrc] = useState(''), [error, setError] = useState(''), [ok, setOk] = useState(''), [sent, setSent] = useState<number | null>(null);
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);
  useEffect(() => () => xhr.current?.abort(), []);
  const reject = (m: string) => { setError(m); setSrc(''); if (input.current) input.current.value = ''; };
  const pick = (f?: File) => { setOk(''); setError(''); if (!f) return setSrc(''); if (f.type !== 'video/mp4') return reject('ใช้ไฟล์วิดีโอ MP4'); if (f.size > MAX_CLIP_BYTES) return reject('วิดีโอใหญ่เกิน 50 MB'); setSrc(URL.createObjectURL(f)); };
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget, data = new FormData(form), x = new XMLHttpRequest();
    xhr.current = x; setError(''); setOk(''); setSent(0);
    x.upload.onprogress = (p) => { if (p.lengthComputable) setSent(Math.round((p.loaded / p.total) * 100)); };
    x.onerror = () => { setSent(null); setError('อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง'); };
    x.onload = () => {
      setSent(null); if (x.status === 200) { form.reset(); setSrc(''); setOk('ส่งให้ทีมงานตรวจแล้ว'); router.refresh(); return; }
      let message = ''; try { message = JSON.parse(x.responseText).message; } catch { /* ใช้ข้อความสำรอง */ } setError(message || 'อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง');
    };
    x.open('POST', '/videos/upload'); x.send(data);
  };
  return (
    <form onSubmit={send} className="grid max-w-lg gap-4">
      {/* ช่องข้อความอยู่ก่อนไฟล์ เพื่อให้ API อ่านได้ครบ */}
      <label>คำบรรยาย<textarea name="caption" required maxLength={200} rows={2} /></label>
      <ProductSelect products={products} value={product} />
      <label className="flex items-baseline gap-3"><input type="checkbox" name="ownsRights" value="true" required />ฉันเป็นเจ้าของสิทธิ์ในวิดีโอ เสียง และผลงานนี้</label>
      <label>ไฟล์วิดีโอ<input ref={input} type="file" name="video" accept="video/mp4" required onChange={(e) => pick(e.target.files?.[0])} /></label>
      <p className="text-sm text-gray">MP4 แนวตั้ง ยาวไม่เกิน {MAX_CLIP_SECONDS} วินาที และไม่เกิน 50 MB</p>
      {src && <video src={src} controls muted playsInline onLoadedMetadata={(e) => { if (e.currentTarget.duration > MAX_CLIP_SECONDS + 0.5) reject(`วิดีโอยาวเกิน ${MAX_CLIP_SECONDS} วินาที`); }} onError={() => reject('เปิดวิดีโอนี้ไม่ได้ ส่งออกเป็น MP4 (H.264) แล้วลองใหม่')} className="aspect-9/16 w-48 rounded-field bg-ink object-contain" />}
      {sent !== null && <label>{sent < 100 ? `กำลังอัปโหลด ${sent}%` : 'กำลังตรวจไฟล์'}<progress value={sent} max={100} className="block w-full accent-accent" /></label>}
      <button className="btn justify-self-start" disabled={sent !== null}>ส่งตรวจสอบ</button>
      <p role="status" className={error ? 'text-bad' : 'text-ok'}>{error || ok}</p>
    </form>
  );
}
