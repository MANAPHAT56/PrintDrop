import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, open, rm, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, join } from 'node:path';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PRODUCTION_TYPES } from '@printdrop/shared';
import { CONFIG, type Config } from '../config.js';

const HEAD = 64 * 1024, PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** นามสกุลต้องตรงกับเนื้อไฟล์ กันการแนบไฟล์ผิดหรือไฟล์ชนิดอื่น */
function matches(type: string, b: Buffer, size: number) {
  const text = b.toString('latin1'), plain = !b.includes(0);
  switch (type) {
    // แบบ binary บอกจำนวนสามเหลี่ยมไว้ที่ตำแหน่ง 80 ชิ้นละ 50 ไบต์
    case 'stl': return (b.length >= 84 && b.readUInt32LE(80) > 0 && size >= 84 + b.readUInt32LE(80) * 50) || (plain && /^\s*solid\b/.test(text) && /\bfacet\b/.test(text));
    case '3mf': return b.readUInt32BE(0) === 0x504b0304;
    case 'obj': return plain && /^v\s+-?[\d.]/m.test(text);
    case 'step': case 'stp': return /^\s*ISO-10303-21;/.test(text);
    case 'png': return b.subarray(0, 8).equals(PNG);
    case 'pdf': return text.startsWith('%PDF-');
    default: return false;
  }
}

/** multer อ่านชื่อไฟล์เป็น latin1 คืนชื่อที่ปลอดภัยพร้อมนามสกุลตัวเล็ก */
export function cleanName(originalname: string) {
  const full = Buffer.from(originalname, 'latin1').toString('utf8').replace(/[\p{C}\\/:*?"<>|]/gu, '').trim(), dot = full.lastIndexOf('.');
  return `${(dot > 0 ? full.slice(0, dot) : '').trim().slice(0, 80) || 'file'}${dot >= 0 ? full.slice(dot).toLowerCase() : ''}`;
}
export const downloadHeader = (name: string) => `attachment; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`;

/** ไฟล์สำหรับผลิต ผู้เรียกต้องตรวจสิทธิ์ก่อนเสมอ ภายหลังเปลี่ยนคลาสนี้เป็น R2 แบบ private */
@Injectable()
export class ProductionStorage {
  constructor(@Inject(CONFIG) private readonly config: Config) {}
  private get dir() { return join(this.config.uploadDir, 'production'); }
  async save(temp: string, name: string) {
    const type = extname(name).slice(1).toLowerCase(), file = await open(temp, 'r');
    try {
      const { size } = await file.stat(), b = Buffer.alloc(Math.min(HEAD, size)); await file.read(b, 0, b.length, 0);
      if (!(PRODUCTION_TYPES as readonly string[]).includes(type)) throw new BadRequestException('ใช้ไฟล์ STL, 3MF, OBJ, STEP, PNG หรือ PDF');
      if (size < 8 || !matches(type, b, size)) throw new BadRequestException(`เนื้อไฟล์ไม่ใช่ ${type.toUpperCase()} ตามชื่อไฟล์ ส่งออกไฟล์ใหม่แล้วลองอีกครั้ง`);
      const key = `${randomUUID()}.${type}`;
      await mkdir(this.dir, { recursive: true }); await copyFile(temp, join(this.dir, key));
      return { key, size };
    } finally { await file.close(); }
  }
  async check(key: string) { await stat(join(this.dir, key)).catch(() => { throw new NotFoundException('ไม่พบไฟล์นี้'); }); }
  stream(key: string) { return createReadStream(join(this.dir, key)); }
  remove(key: string) { return rm(join(this.dir, key), { force: true }); }
}
