import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, Header, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Put, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { acceptProductionInput, canEditProductionFiles, type DesignStatus, MAX_PRODUCTION_BYTES, MAX_PRODUCTION_FILES, type Me, PRODUCTION_FILE_STATUSES, type ProductionView } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { Prisma } from '../generated/prisma/client.js';
import { ProductionStorage } from './storage.js';

/** เลือกร้านแล้วใช้ร้านของแคมเปญเท่านั้น สิทธิ์ที่เปิดให้ร้านอื่นตอนทำตัวอย่างหมดทันที */
const openTo = (user: Me): Prisma.DesignWhereInput => ({
  moderation: 'APPROVED',
  OR: [
    { status: { in: [...PRODUCTION_FILE_STATUSES] }, campaign: { shop: { ownerId: user.id, verified: true } } },
    { status: 'PLANNING', campaign: null, quotes: { some: { filesSharedAt: { not: null }, shop: { ownerId: user.id, verified: true } } } },
  ],
});
const owned = (user: Me): Prisma.DesignWhereInput => ({ designerId: user.id, moderation: { not: 'REMOVED' } });
const missing = () => new NotFoundException('ไม่พบไฟล์สำหรับผลิตของงานนี้');

@Injectable()
export class ProductionService {
  constructor(private readonly db: PrismaService, private readonly storage: ProductionStorage) {}

  async view(designId: string, user: Me): Promise<ProductionView> {
    const owner = user.role === 'DESIGNER';
    const d = await this.db.design.findFirst({ where: { id: designId, ...(owner ? owned(user) : openTo(user)) }, include: {
      productionFiles: { where: { removedAt: null }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }, productionAgreements: { include: { shop: { select: { ownerId: true } } } },
      campaign: { select: { shopId: true } }, quotes: { include: { shop: { select: { id: true, name: true } } }, orderBy: { createdAt: 'asc' } },
    } });
    if (!d) throw missing();
    const files = d.productionFiles.map((f) => ({ id: f.id, name: f.name, size: f.size, createdAt: f.createdAt.toISOString() })), editable = owner && canEditProductionFiles(d.status);
    if (!owner) return { owner, editable, files, acceptedAt: d.productionAgreements.find((a) => a.shop.ownerId === user.id)?.acceptedAt.toISOString() ?? null, shops: [], downloads: [] };
    const accepted = new Map(d.productionAgreements.map((a) => [a.shopId, a.acceptedAt.toISOString()])), active = (PRODUCTION_FILE_STATUSES as readonly DesignStatus[]).includes(d.status);
    const downloads = await this.db.productionDownload.findMany({ where: { file: { designId } }, include: { shop: { select: { name: true } }, file: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 50 });
    return {
      owner, editable, files, acceptedAt: null, downloads: downloads.map((x) => ({ id: x.id, shop: x.shop.name, file: x.file.name, at: x.createdAt.toISOString() })),
      shops: d.quotes.filter((q) => !d.campaign || d.campaign.shopId === q.shopId).map((q) => ({ quoteId: q.id, shop: q.shop, chosen: !!d.campaign, open: d.campaign ? active : d.status === 'PLANNING' && !!q.filesSharedAt, acceptedAt: accepted.get(q.shopId) ?? null })),
    };
  }

  async upload(designId: string, file: { path: string; originalname: string }, user: Me) {
    // multer อ่านชื่อไฟล์เป็น latin1
    const full = Buffer.from(file.originalname, 'latin1').toString('utf8').replace(/[\p{C}\\/:*?"<>|]/gu, '').trim(), dot = full.lastIndexOf('.');
    const name = `${(dot > 0 ? full.slice(0, dot) : '').trim().slice(0, 80) || 'file'}${dot >= 0 ? full.slice(dot).toLowerCase() : ''}`;
    await this.editable(this.db, designId, user);
    const { key, size } = await this.storage.save(file.path, name);
    try {
      return await this.db.$transaction(async (tx) => {
        // ล็อกผลงาน กันการอัปโหลดพร้อมกันเกินจำนวน
        await tx.$queryRaw`SELECT id FROM "Design" WHERE id = ${designId}::uuid FOR UPDATE`;
        await this.editable(tx, designId, user);
        if (await tx.productionFile.count({ where: { designId, removedAt: null } }) >= MAX_PRODUCTION_FILES) throw new ConflictException(`ใส่ได้ไม่เกิน ${MAX_PRODUCTION_FILES} ไฟล์ ลบไฟล์เก่าก่อน`);
        return tx.productionFile.create({ data: { designId, key, name, size }, select: { id: true } });
      });
    } catch (e) { await this.storage.remove(key); throw e; }
  }
  private async editable(db: Prisma.TransactionClient, designId: string, user: Me) {
    const d = await db.design.findFirst({ where: { id: designId, ...owned(user) }, select: { status: true } });
    if (!d) throw missing();
    if (!canEditProductionFiles(d.status)) throw new ConflictException('งานนี้จบแล้ว แก้ไฟล์สำหรับผลิตไม่ได้');
  }
  async remove(id: string, user: Me) {
    const f = await this.db.productionFile.findFirst({ where: { id, removedAt: null, design: owned(user) } });
    if (!f) throw missing();
    await this.editable(this.db, f.designId, user);
    await this.db.productionFile.update({ where: { id }, data: { removedAt: new Date() } }); await this.storage.remove(f.key);
  }

  /** เปิดให้ร้านที่เสนอราคาทำตัวอย่างก่อนเปิดจอง */
  async share(quoteId: string, user: Me, on: boolean) {
    const own = { id: quoteId, design: { ...owned(user), status: 'PLANNING' as const, campaign: null } };
    if (!(await this.db.quote.count({ where: { id: quoteId, design: owned(user) } }))) throw new NotFoundException('ไม่พบใบเสนอราคาของผลงานคุณ');
    const { count } = await this.db.quote.updateMany({ where: own, data: { filesSharedAt: on ? new Date() : null } });
    if (!count) throw new ConflictException('เลือกร้านและเปิดจองแล้ว เฉพาะร้านนั้นที่โหลดไฟล์ได้');
  }
  async accept(designId: string, { terms }: z.infer<typeof acceptProductionInput>, user: Me) {
    if (!(await this.db.design.count({ where: { id: designId, ...openTo(user) } }))) throw missing();
    const shop = await this.db.shop.findUniqueOrThrow({ where: { ownerId: user.id }, select: { id: true } });
    await this.db.productionAgreement.createMany({ data: { designId, shopId: shop.id, userId: user.id, terms }, skipDuplicates: true });
  }

  /** จดประวัติก่อนส่งไฟล์เสมอ เจ้าของโหลดไฟล์ตัวเองไม่ต้องจด */
  async download(id: string, user: Me) {
    const owner = user.role === 'DESIGNER';
    const f = await this.db.productionFile.findFirst({ where: { id, removedAt: null, design: owner ? owned(user) : openTo(user) } });
    if (!f) throw missing();
    await this.storage.check(f.key);
    if (!owner) {
      const a = await this.db.productionAgreement.findFirst({ where: { designId: f.designId, shop: { ownerId: user.id } } });
      if (!a) throw new ForbiddenException('ยอมรับข้อตกลงการใช้ไฟล์ก่อนโหลด');
      await this.db.productionDownload.create({ data: { fileId: id, shopId: a.shopId, userId: user.id } });
    }
    return { name: f.name, size: f.size, data: this.storage.stream(f.key) };
  }
}

@Controller('production')
export class ProductionController {
  constructor(private readonly production: ProductionService) {}
  @Get('files/:id') @Auth('DESIGNER', 'SHOP') @Header('X-Content-Type-Options', 'nosniff') @Header('Cache-Control', 'private, no-store')
  async file(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) {
    const f = await this.production.download(id, user);
    return new StreamableFile(f.data, { type: 'application/octet-stream', length: f.size, disposition: `attachment; filename*=UTF-8''${encodeURIComponent(f.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}` });
  }
  @Delete('files/:id') @HttpCode(204) @Auth('DESIGNER') remove(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.production.remove(id, user); }
  @Put('quotes/:id') @HttpCode(204) @Auth('DESIGNER') share(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.production.share(id, user, true); }
  @Delete('quotes/:id') @HttpCode(204) @Auth('DESIGNER') unshare(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.production.share(id, user, false); }
  @Get(':designId') @Auth('DESIGNER', 'SHOP') view(@Param('designId', ParseUUIDPipe) id: string, @User() user: Me) { return this.production.view(id, user); }
  @Post(':designId/accept') @HttpCode(204) @Auth('SHOP') accept(@Param('designId', ParseUUIDPipe) id: string, @Body(new ZodPipe(acceptProductionInput)) b: z.infer<typeof acceptProductionInput>, @User() user: Me) { return this.production.accept(id, b, user); }
  @Post(':designId/files') @Auth('DESIGNER') @UseInterceptors(FileInterceptor('file', { dest: tmpdir(), limits: { fileSize: MAX_PRODUCTION_BYTES, files: 1, fields: 0 } }))
  async upload(@Param('designId', ParseUUIDPipe) id: string, @User() user: Me, @UploadedFile() file?: { path: string; originalname: string }) {
    if (!file) throw new BadRequestException('ไม่พบไฟล์');
    try { return await this.production.upload(id, file, user); } finally { await rm(file.path, { force: true }); }
  }
}
