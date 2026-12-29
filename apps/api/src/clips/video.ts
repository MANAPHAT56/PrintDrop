import { randomUUID } from 'node:crypto';
import { copyFile, type FileHandle, mkdir, open } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { MAX_CLIP_SECONDS } from '@printdrop/shared';
import { CONFIG, type Config } from '../config.js';

const KEY = /^[0-9a-f-]{36}\.mp4$/, MAX_MOOV = 16 * 1024 * 1024;
interface Box { type: string; start: number; body: number; end: number }

/** อ่านหัวกล่องของ MP4 จากไฟล์ ไม่โหลดทั้งไฟล์เข้าหน่วยความจำ */
async function* boxes(file: FileHandle, size: number): AsyncGenerator<Box> {
  const head = Buffer.alloc(16);
  for (let at = 0, n = 0; at + 8 <= size && n < 10_000; n++) {
    await file.read(head, 0, 16, at);
    const short = head.readUInt32BE(0), length = short === 1 ? Number(head.readBigUInt64BE(8)) : short || size - at, header = short === 1 ? 16 : 8;
    if (length < header || at + length > size) return;
    yield { type: head.toString('latin1', 4, 8), start: at, body: at + header, end: at + length };
    at += length;
  }
}
function find(b: Buffer, type: string): Buffer | null {
  for (let at = 0; at + 8 <= b.length;) { const n = b.readUInt32BE(at); if (n < 8 || at + n > b.length) return null; if (b.toString('latin1', at + 4, at + 8) === type) return b.subarray(at + 8, at + n); at += n; }
  return null;
}
/** ความยาวเป็นวินาทีจาก mvhd ไฟล์แบบแบ่งท่อนเก็บไว้ที่ mehd */
function seconds(moov: Buffer) {
  const h = find(moov, 'mvhd'); if (!h || h.length < 32) return 0;
  const long = h[0] === 1, scale = h.readUInt32BE(long ? 20 : 12), whole = long ? Number(h.readBigUInt64BE(24)) : h.readUInt32BE(16);
  const mvex = find(moov, 'mvex'), m = mvex && find(mvex, 'mehd'), parts = m && m.length >= 8 ? (m[0] === 1 && m.length >= 12 ? Number(m.readBigUInt64BE(4)) : m.readUInt32BE(4)) : 0;
  return scale ? (whole || parts) / scale : 0;
}

/** ตรวจจากเนื้อไฟล์ ไม่เชื่อชื่อหรือ content-type */
export async function checkVideo(path: string) {
  const file = await open(path, 'r');
  try {
    const { size } = await file.stat(); let first = true, moov: Buffer | null = null;
    for await (const b of boxes(file, size)) {
      if (first) { const brand = Buffer.alloc(4); await file.read(brand, 0, 4, b.body); if (b.type !== 'ftyp' || brand.toString('latin1') === 'qt  ') break; first = false; }
      if (b.type === 'moov' && b.end - b.body <= MAX_MOOV) { moov = Buffer.alloc(b.end - b.body); await file.read(moov, 0, moov.length, b.body); break; }
    }
    if (!moov || !moov.includes('vide')) throw new BadRequestException('ใช้ไฟล์วิดีโอ MP4');
    if (!['avc1', 'avc3', 'av01', 'vp09'].some((c) => moov!.includes(c))) throw new BadRequestException('วิดีโอนี้เข้ารหัสแบบที่บางเครื่องเปิดไม่ได้ ส่งออกเป็น MP4 (H.264) แล้วลองใหม่');
    const length = seconds(moov);
    if (!(length > 0)) throw new BadRequestException('อ่านความยาววิดีโอไม่ได้ ส่งออกเป็น MP4 (H.264) แล้วลองใหม่');
    if (length > MAX_CLIP_SECONDS + 0.5) throw new BadRequestException(`วิดีโอยาวเกิน ${MAX_CLIP_SECONDS} วินาที`);
  } finally { await file.close(); }
}

/** วิดีโอสาธารณะ เก็บในเครื่องระหว่างพัฒนา ภายหลังเปลี่ยนคลาสนี้เป็น Cloudflare R2 */
@Injectable()
export class VideoStorage {
  constructor(@Inject(CONFIG) private readonly config: Config) {}
  get dir() { return resolve(this.config.uploadDir, 'videos'); }
  /** ย้ายจากไฟล์ชั่วคราวซึ่งอาจอยู่คนละดิสก์ */
  async save(temp: string) {
    const key = `${randomUUID()}.mp4`;
    await mkdir(this.dir, { recursive: true }); await copyFile(temp, join(this.dir, key));
    return `/files/videos/${key}`;
  }
  valid(key: string) { if (!KEY.test(key)) throw new NotFoundException(); return key; }
}
