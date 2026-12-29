import type { AttachedFile } from '@printdrop/shared';

/** ไฟล์และลิงก์ใต้รายละเอียดของโพสต์ */
export const Attachments = ({ files, links }: { files: AttachedFile[]; links: string[] }) => files.length + links.length > 0 && (
  <ul aria-label="ไฟล์และลิงก์ประกอบ" className="grid gap-1 text-sm wrap-anywhere">
    {files.map((f) => <li key={f.id}><a className="link" href={`/attachments/${f.id}`} download>ดาวน์โหลด {f.name}</a></li>)}
    {links.map((l) => <li key={l}><a className="link" href={l} target="_blank" rel="noopener noreferrer nofollow ugc">{l.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a></li>)}
  </ul>
);
