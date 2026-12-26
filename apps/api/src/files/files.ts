import { randomUUID } from 'node:crypto';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BadRequestException, Controller, Get, Header, Inject, Injectable, NotFoundException, Param, Post, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Auth } from '../auth/auth.js';
import { CONFIG, type Config } from '../config.js';

const KEY = /^[0-9a-f-]{36}\.(png|jpg|webp)$/, MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
/** ดูชนิดจากเนื้อไฟล์ ไม่เชื่อชื่อหรือ content-type ที่ผู้ใช้ส่งมา */
const detect = (b: Buffer) =>
  b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png'
  : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg'
  : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null;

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
  exists(key: string) { return access(this.path(key)).then(() => true, () => false); }
  async read(key: string) { try { return await readFile(this.path(key)); } catch { throw new NotFoundException(); } }
}

@Controller('files/images')
export class FilesController {
  constructor(private readonly images: ImageStorage) {}
  @Post() @Auth('DESIGNER') @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  async upload(@UploadedFile() file?: { buffer: Buffer }) {
    if (!file) throw new BadRequestException('ไม่พบไฟล์ภาพ');
    return { imageKey: await this.images.save(file.buffer) };
  }
  @Get(':key') @Header('X-Content-Type-Options', 'nosniff') @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async get(@Param('key') key: string) { return new StreamableFile(await this.images.read(key), { type: MIME[key.split('.')[1]] }); }
}
