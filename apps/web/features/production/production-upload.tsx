'use client';
import { MAX_PRODUCTION_BYTES, MAX_PRODUCTION_FILES, PRODUCTION_TYPES } from '@printdrop/shared';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/** ส่งทีละไฟล์ด้วย XHR เพราะต้องแสดงความคืบหน้า */
export function ProductionUpload({ designId, count }: { designId: string; count: number }) {
  const router = useRouter(), xhr = useRef<XMLHttpRequest>(null), [busy, setBusy] = useState<{ name: string; sent: number } | null>(null), [errors, setErrors] = useState<string[]>([]);
  useEffect(() => () => xhr.current?.abort(), []);
  const send = (file: File) => new Promise<string>((done) => {
    const x = new XMLHttpRequest(), data = new FormData(); xhr.current = x; data.set('file', file); setBusy({ name: file.name, sent: 0 });
    x.upload.onprogress = (p) => { if (p.lengthComputable) setBusy({ name: file.name, sent: Math.round((p.loaded / p.total) * 100) }); };
    x.onerror = x.onabort = () => done('อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง');
    x.onload = () => { if (x.status === 200) return done(''); let m = ''; try { m = JSON.parse(x.responseText).message; } catch { /* ใช้ข้อความสำรอง */ } done(m || 'อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง'); };
    x.open('POST', `/production/upload/${designId}`); x.send(data);
  });
  async function add(files: File[]) {
    const problems: string[] = [], room = MAX_PRODUCTION_FILES - count;
    if (files.length > room) problems.push(`ใส่ได้อีก ${room} ไฟล์`);
    for (const f of files.slice(0, room)) { const error = f.size > MAX_PRODUCTION_BYTES ? 'ใหญ่เกิน 50 MB' : await send(f); if (error) problems.push(`${f.name}: ${error}`); }
    setBusy(null); setErrors(problems); router.refresh();
  }
  return (
    <div><label>เพิ่มไฟล์สำหรับผลิต<input type="file" multiple accept={PRODUCTION_TYPES.map((t) => `.${t}`).join(',')} disabled={!!busy || count >= MAX_PRODUCTION_FILES} onChange={(e) => { const picked = [...(e.target.files ?? [])]; e.target.value = ''; if (picked.length) void add(picked); }} /></label>
      <p className="mt-1 text-sm text-gray">งานพิมพ์ 3D ใช้ STL, 3MF, OBJ หรือ STEP ส่วนเสื้อผ้าใช้ไฟล์ลายเป็น PNG หรือ PDF ไฟล์ละไม่เกิน 50 MB รวมไม่เกิน {MAX_PRODUCTION_FILES} ไฟล์</p>
      {busy && <label className="mt-2 block wrap-anywhere">{busy.sent < 100 ? `กำลังอัปโหลด ${busy.name} ${busy.sent}%` : `กำลังตรวจ ${busy.name}`}<progress value={busy.sent} max={100} className="block w-full accent-accent" /></label>}
      <div role="status" className="text-bad wrap-anywhere">{errors.map((e, i) => <p key={i}>{e}</p>)}</div></div>
  );
}
