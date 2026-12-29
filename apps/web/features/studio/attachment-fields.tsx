'use client';
import { type AttachedFile, MAX_ATTACHMENTS, MAX_IMAGE_BYTES } from '@printdrop/shared';
import { useEffect, useRef, useState } from 'react';
import { uploadPrivateFile } from '@/lib/actions';

const mini = 'shrink-0 rounded-full bg-soft px-3 py-1 text-sm font-semibold whitespace-nowrap text-bad';
/** ไฟล์และลิงก์ประกอบรายละเอียด ไม่บังคับ */
export function AttachmentFields({ files: initialFiles = [], links: initialLinks = [] }: { files?: AttachedFile[]; links?: string[] }) {
  const [files, setFiles] = useState(initialFiles), [links, setLinks] = useState(() => initialLinks.map((url, i) => ({ id: i, url }))), [busy, setBusy] = useState(false), [errors, setErrors] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null), next = useRef(initialLinks.length);
  useEffect(() => { input.current?.setCustomValidity(busy ? 'รอไฟล์อัปโหลดให้เสร็จก่อน' : ''); }, [busy]);
  // ฟอร์มถูกล้างหลังโพสต์สำเร็จ
  useEffect(() => { const form = input.current?.form, reset = () => { setFiles([]); setLinks([]); setErrors([]); }; form?.addEventListener('reset', reset); return () => form?.removeEventListener('reset', reset); }, []);
  async function add(picked: File[]) {
    const problems: string[] = [], ok = picked.filter((f) => { if (f.size > MAX_IMAGE_BYTES) problems.push(`${f.name}: ใหญ่เกิน 5 MB`); return f.size <= MAX_IMAGE_BYTES; }), room = MAX_ATTACHMENTS - files.length;
    if (ok.length > room) problems.push(`แนบได้ไม่เกิน ${MAX_ATTACHMENTS} ไฟล์`);
    setErrors(problems); setBusy(true);
    for (const f of ok.slice(0, room)) {
      const data = new FormData(); data.set('file', f);
      const r = await uploadPrivateFile(data).catch(() => ({ id: undefined, name: undefined, error: 'อัปโหลดไม่สำเร็จ ลองใหม่' }));
      if (r.id && r.name) { const file = { id: r.id, name: r.name }; setFiles((v) => [...v, file]); } else setErrors((v) => [...v, `${f.name}: ${r.error}`]);
    }
    setBusy(false);
  }
  return (
    <fieldset className="grid gap-4 rounded-field bg-white p-4"><legend className="sr-only">ไฟล์และลิงก์ประกอบ</legend>
      <div><label>ไฟล์รายละเอียด ({files.length}/{MAX_ATTACHMENTS} ไม่บังคับ)<input ref={input} type="file" multiple accept="application/pdf,image/png,image/jpeg,image/webp" disabled={files.length >= MAX_ATTACHMENTS && !busy} onChange={(e) => { const picked = [...(e.target.files ?? [])]; e.target.value = ''; if (!busy) void add(picked); }} /></label>
        <p className="mt-1 text-sm text-gray">เช่น ตารางไซซ์หรือสเปก เป็น PDF, PNG, JPG หรือ WebP ไม่เกิน 5 MB ทุกคนดาวน์โหลดได้หลังโพสต์ผ่านการตรวจ ไฟล์แบบพิมพ์ เช่น STL ใส่ที่ "ไฟล์สำหรับผลิต" ในหน้าผลงานหลังโพสต์</p>
        <ul className="mt-2 grid gap-2">{files.map((f) => <li key={f.id} className="flex items-center gap-3"><span className="min-w-0 flex-1 wrap-anywhere">{f.name}</span><button type="button" className={mini} onClick={() => setFiles((v) => v.filter((x) => x.id !== f.id))} aria-label={`เอาไฟล์ ${f.name} ออก`}>เอาออก</button><input type="hidden" name="files" value={f.id} /></li>)}</ul>
        <div role="status" className="text-sm text-bad wrap-anywhere">{busy ? <p className="text-gray">กำลังอัปโหลด</p> : errors.map((e, i) => <p key={i}>{e}</p>)}</div></div>
      <div className="grid gap-2"><p className="font-semibold">ลิงก์รายละเอียด ({links.length}/{MAX_ATTACHMENTS} ไม่บังคับ)</p>
        {links.map((l, i) => <div key={l.id} className="flex items-center gap-3"><input name="links" required maxLength={500} inputMode="url" placeholder="https://" aria-label={`ลิงก์ที่ ${i + 1}`} value={l.url} onChange={(e) => { const url = e.target.value; setLinks((v) => v.map((x) => (x.id === l.id ? { ...x, url } : x))); }} /><button type="button" className={mini} onClick={() => setLinks((v) => v.filter((x) => x.id !== l.id))} aria-label={`เอาลิงก์ที่ ${i + 1} ออก`}>เอาออก</button></div>)}
        {links.length < MAX_ATTACHMENTS && <button type="button" className="btn-alt justify-self-start" onClick={() => setLinks((v) => [...v, { id: next.current++, url: '' }])}>เพิ่มลิงก์</button>}</div>
    </fieldset>
  );
}
