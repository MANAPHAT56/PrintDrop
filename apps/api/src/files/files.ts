import { randomUUID } from 'node:crypto';
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BadRequestException, Controller, Get, Header, Inject, Injectable, NotFoundException, Param, Post, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_IMAGE_BYTES } from '@printdrop/shared';
import { Auth } from '../auth/auth.js';
import { CONFIG, type Config } from '../config.js';

const KEY = /^[0-9a-f-]{36}\.(png|jpg|webp)$/, MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
/** ชนิดของภาพจาก key ไม่มีค่าเมื่อไม่ใช่ภาพ */
export const imageType = (key: string) => MIME[key.split('.')[1] ?? ''];
/** ดูชนิดจากเนื้อไฟล์ ไม่เชื่อชื่อหรือ content-type ที่ผู้ใช้ส่งมา */
const detect = (b: Buffer) =>
  b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png'
  : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg'
  : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null;

/** ทุกภาพของโพสต์ ภาพปกอยู่แรก */
export const imagesOf = (d: { imageUrl: string; moreImages: string[] }) => [d.imageUrl, ...d.moreImages];

/** รูปสาธารณะเท่านั้น เก็บในเครื่องระหว่างพัฒนา ภายหลังเปลี่ยนคลาสนี้เป็น Cloudflare R2 */
@Injectable()
export class ImageStorage {
  constructor(@Inject(CONFIG) private readonly config: Config) {}
  private path(key: string) { if (!KEY.test(key)) throw new NotFoundException(); return join(this.config.uploadDir, key); }
  async save(data: Buffer) {
    const type = detect(data);
    if (!type) throw new BadRequestException('ใช้ไฟล์ภาพ PNG, JPG หรือ WebP');
    const key = `${randomUUID()}.${type}`;
    await mkdir(this.config.uploadDir, { recursive: true });
    await writeFile(this.path(key), data, { flag: 'wx' });
    return key;
  }
  /** key ที่รูปแบบผิดถือว่าไม่มีไฟล์ */
  async exists(key: string) { return KEY.test(key) && access(this.path(key)).then(() => true, () => false); }
  async read(key: string) { try { return await readFile(this.path(key)); } catch { throw new NotFoundException(); } }
  /** ภาพใหม่ต้องอัปโหลดแล้ว ภาพเดิมใช้ได้เฉพาะของโพสต์นี้ */
  async url(value: string, current: string[] = []) {
    if (current.includes(value)) return value;
    if (!(await this.exists(value))) throw new BadRequestException('ไม่พบภาพที่อัปโหลด');
    return `/files/images/${value}`;
  }
  async resolve(images: string[], current: string[] = []) {
    const urls = await Promise.all(images.map((v) => this.url(v, current)));
    if (new Set(urls).size !== urls.length) throw new BadRequestException('มีภาพซ้ำกัน');
    return { imageUrl: urls[0]!, moreImages: urls.slice(1) };
  }
}

/** ไฟล์ส่วนตัว อยู่คนละโฟลเดอร์กับภาพสาธารณะ ผู้เรียกต้องตรวจสิทธิ์ก่อนอ่านเสมอ */
@Injectable()
export class PrivateStorage {
  constructor(@Inject(CONFIG) private readonly config: Config) {}
  private get dir() { return join(this.config.uploadDir, 'private'); }
  async save(data: Buffer) {
    const type = data.toString('latin1', 0, 5) === '%PDF-' ? 'pdf' : detect(data);
    if (!type) throw new BadRequestException('ใช้ไฟล์ PNG, JPG, WebP หรือ PDF');
    const key = `${randomUUID()}.${type}`;
    await mkdir(this.dir, { recursive: true });
    await writeFile(join(this.dir, key), data, { flag: 'wx' });
    return { key, type };
  }
  async read(key: string) { try { return await readFile(join(this.dir, key)); } catch { throw new NotFoundException(); } }
  remove(key: string) { return rm(join(this.dir, key), { force: true }); }
}

@Controller('files/images')
export class FilesController {
  constructor(private readonly images: ImageStorage) {}
  @Post() @Auth('DESIGNER', 'SHOP') @UseInterceptors(FileInterceptor('image', { limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } }))
  async upload(@UploadedFile() file?: { buffer: Buffer }) {
    if (!file) throw new BadRequestException('ไม่พบไฟล์ภาพ');
    return { imageKey: await this.images.save(file.buffer) };
  }
  @Get(':key') @Header('X-Content-Type-Options', 'nosniff') @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async get(@Param('key') key: string) { return new StreamableFile(await this.images.read(key), { type: MIME[key.split('.')[1]] }); }
}
