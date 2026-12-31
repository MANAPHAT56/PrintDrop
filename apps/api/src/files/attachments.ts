import { BadRequestException, ConflictException, Controller, Get, Header, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_IMAGE_BYTES, type Me } from '@printdrop/shared';
import { Auth, User } from '../auth/auth.js';
import { PrismaService } from '../common/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrivateStorage } from './files.js';

const DAY = 86_400_000, MAX_LOOSE_FILES = 20;
/** อัปโหลดแล้วแต่ยังไม่ได้แนบกับอะไร */
export const LOOSE = { requestId: null, designId: null, premiumPostId: null, hireJobId: null } as const;
/** ใช้กับโพสต์ทั้งสองแบบ */
export const fileList = { select: { id: true, name: true }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] } satisfies Prisma.Design$filesArgs;

/** ไฟล์แนบของคำขอและของโพสต์ ทุกไฟล์ผ่านการตรวจสิทธิ์ตอนเปิด */
@Injectable()
export class Attachments {
  constructor(private readonly db: PrismaService, private readonly storage: PrivateStorage) {}
  async upload(file: { buffer: Buffer; originalname: string }, user: Me) {
    // ไฟล์ที่อัปโหลดแล้วไม่ได้ส่งภายใน 1 วันลบทิ้ง
    const old = await this.db.privateFile.findMany({ where: { ownerId: user.id, ...LOOSE, createdAt: { lt: new Date(Date.now() - DAY) } } });
    for (const f of old) if ((await this.db.privateFile.deleteMany({ where: { id: f.id, ...LOOSE } })).count) await this.storage.remove(f.key);
    if (await this.db.privateFile.count({ where: { ownerId: user.id, ...LOOSE } }) >= MAX_LOOSE_FILES) throw new ConflictException('อัปโหลดไฟล์มากเกินไป ลองใหม่พรุ่งนี้');
    const { key, type } = await this.storage.save(file.buffer);
    // multer อ่านชื่อไฟล์เป็น latin1 และนามสกุลต้องตรงกับเนื้อไฟล์จริง
    const base = Buffer.from(file.originalname, 'latin1').toString('utf8').replace(/\.[^.]*$/, '').replace(/[\p{C}\\/:*?"<>|]/gu, '').trim().slice(0, 80) || 'file';
    return this.db.privateFile.create({ data: { ownerId: user.id, key, name: `${base}.${type}` }, select: { id: true, name: true } });
  }
  /** ไฟล์คำขอเปิดได้เฉพาะลูกค้ากับร้าน ส่วนไฟล์โพสต์เปิดได้ทุกคนเมื่อโพสต์ผ่านการตรวจ ก่อนนั้นเฉพาะเจ้าของและทีมงาน */
  async read(id: string, user?: Me) {
    const access: Prisma.PrivateFileWhereInput[] = [{ design: { moderation: 'APPROVED' } }, { premiumPost: { moderation: 'APPROVED' } }];
    if (user) access.push({ ownerId: user.id }, { request: { shop: { ownerId: user.id } } });
    if (user?.role === 'ADMIN') access.push({ designId: { not: null } }, { premiumPostId: { not: null } });
    const f = await this.db.privateFile.findFirst({ where: { id, OR: access } });
    if (!f) throw new NotFoundException('ไม่พบไฟล์นี้');
    return { name: f.name, data: await this.storage.read(f.key) };
  }
  /** ให้โพสต์มีไฟล์ตรงกับ ids เท่านั้น คืน key ที่ต้องลบหลัง transaction สำเร็จ */
  async attach(tx: Prisma.TransactionClient, ids: string[], post: { designId: string } | { premiumPostId: string } | { hireJobId: string }, user: Me) {
    const gone = await tx.privateFile.findMany({ where: { ...post, id: { notIn: ids } }, select: { id: true, key: true } });
    await tx.privateFile.deleteMany({ where: { id: { in: gone.map((f) => f.id) } } });
    const { count } = await tx.privateFile.updateMany({ where: { id: { in: ids }, ownerId: user.id, OR: [LOOSE, post] }, data: post });
    if (count !== ids.length) throw new BadRequestException('ไม่พบไฟล์ที่แนบ อัปโหลดใหม่อีกครั้ง');
    return gone.map((f) => f.key);
  }
  async discard(keys: string[]) { await Promise.all(keys.map((k) => this.storage.remove(k))); }
}

@Controller('attachments')
export class AttachmentsController {
  constructor(private readonly attachments: Attachments) {}
  @Post() @Auth('BUYER', 'DESIGNER', 'SHOP') @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } }))
  upload(@User() user: Me, @UploadedFile() file?: { buffer: Buffer; originalname: string }) { if (!file) throw new BadRequestException('ไม่พบไฟล์'); return this.attachments.upload(file, user); }
  @Get(':id') @Header('X-Content-Type-Options', 'nosniff') @Header('Cache-Control', 'private, no-store')
  async file(@Param('id', ParseUUIDPipe) id: string, @User() user?: Me) { const f = await this.attachments.read(id, user); return new StreamableFile(f.data, { type: 'application/octet-stream', disposition: `attachment; filename*=UTF-8''${encodeURIComponent(f.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}` }); }
}
