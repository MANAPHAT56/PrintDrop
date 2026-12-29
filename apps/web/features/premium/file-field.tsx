'use client';
import { MAX_IMAGE_BYTES } from '@printdrop/shared';
import { useEffect, useRef, useState } from 'react';
import { uploadPrivateFile } from '@/lib/actions';

/** อัปโหลดทันทีที่เลือก แล้วส่งเฉพาะ id ไปกับคำขอ */
export function FileField({ name, label, required }: { name: string; label: string; required: boolean }) {
  const [file, setFile] = useState<{ id: string; name: string }>(), [busy, setBusy] = useState(false), [error, setError] = useState(''), input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.setCustomValidity(busy ? 'รอไฟล์อัปโหลดให้เสร็จก่อน' : ''); }, [busy]);
  async function pick(f?: File) {
    setFile(undefined); setError('');
    if (!f) return;
    if (f.size > MAX_IMAGE_BYTES) { setError('ไฟล์ใหญ่เกิน 5 MB'); if (input.current) input.current.value = ''; return; }
    setBusy(true);
    const data = new FormData(); data.set('file', f);
    const r = await uploadPrivateFile(data).catch(() => ({ id: undefined, name: undefined, error: 'อัปโหลดไม่สำเร็จ ลองใหม่' }));
    if (r.id && r.name) setFile({ id: r.id, name: r.name });
    else { setError(r.error ?? 'อัปโหลดไม่สำเร็จ ลองใหม่'); if (input.current) input.current.value = ''; }
    setBusy(false);
  }
  return (
    <div>
      <label>{label}{!required && ' (ไม่บังคับ)'}<input ref={input} type="file" accept="image/png,image/jpeg,image/webp,application/pdf" required={required} disabled={busy} onChange={(e) => void pick(e.target.files?.[0])} /></label>
      <p className="mt-1 text-sm text-gray">PNG, JPG, WebP หรือ PDF ไม่เกิน 5 MB เปิดได้เฉพาะคุณกับร้านนี้</p>
      {file && <input type="hidden" name={name} value={file.id} />}
      <p role="status" className={`text-sm wrap-anywhere ${error ? 'text-bad' : 'text-ok'}`}>{error || (busy ? 'กำลังอัปโหลด' : file ? `✓ แนบ ${file.name} แล้ว` : '')}</p>
    </div>
  );
}
