import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { BadRequestException, Body, Controller, Delete, Get, Header, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { acceptProductionInput, chooseOfferInput, hireJobInput, hireOfferInput, MAX_PRODUCTION_BYTES, type Me, moderateShopInput, pageQuery } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { downloadHeader } from '../production/storage.js';
import { HireService } from './hire.service.js';

type Page = z.infer<typeof pageQuery>;
/** ผู้ซื้อที่โพสต์ไว้แล้วเปลี่ยนเป็นร้านยังต้องจัดการงานเดิมของตัวเองได้ */
const CUSTOMER = ['BUYER', 'DESIGNER', 'SHOP'] as const;
@Controller('hire')
export class HireController {
  constructor(private readonly hire: HireService) {}
  @Get('jobs') @Auth('SHOP', 'ADMIN') open(@Query(new ZodPipe(pageQuery)) q: Page, @User() user: Me) { return this.hire.open(q.page, user); }
  @Get('jobs/mine') @Auth(...CUSTOMER) mine(@Query(new ZodPipe(pageQuery)) q: Page, @User() user: Me) { return this.hire.mine(q.page, user); }
  @Get('jobs/pending') @Auth('ADMIN') pending() { return this.hire.pending(); }
  @Get('offers/mine') @Auth('SHOP') offers(@Query(new ZodPipe(pageQuery)) q: Page, @User() user: Me) { return this.hire.offers(q.page, user); }
  @Get('jobs/:id') @Auth() job(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.hire.view(id, user); }
  @Post('jobs') @Auth('BUYER', 'DESIGNER') create(@Body(new ZodPipe(hireJobInput)) b: z.infer<typeof hireJobInput>, @User() user: Me) { return this.hire.create(b, user); }
  @Put('jobs/:id') @HttpCode(204) @Auth(...CUSTOMER) update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(hireJobInput)) b: z.infer<typeof hireJobInput>, @User() user: Me) { return this.hire.update(id, b, user); }
  @Post('jobs/:id/close') @HttpCode(204) @Auth(...CUSTOMER) close(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.hire.close(id, user); }
  @Post('jobs/:id/moderate') @HttpCode(204) @Auth('ADMIN') moderate(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(moderateShopInput)) b: z.infer<typeof moderateShopInput>) { return this.hire.moderate(id, b); }
  @Put('jobs/:id/offer') @HttpCode(204) @Auth('SHOP') offer(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(hireOfferInput)) b: z.infer<typeof hireOfferInput>, @User() user: Me) { return this.hire.offer(id, b, user); }
  @Delete('jobs/:id/offer') @HttpCode(204) @Auth('SHOP') withdraw(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.hire.withdraw(id, user); }
  @Post('jobs/:id/choose') @HttpCode(204) @Auth(...CUSTOMER) choose(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(chooseOfferInput)) b: z.infer<typeof chooseOfferInput>, @User() user: Me) { return this.hire.choose(id, b, user); }
  @Post('jobs/:id/terms') @HttpCode(204) @Auth('SHOP') accept(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(acceptProductionInput)) b: z.infer<typeof acceptProductionInput>, @User() user: Me) { return this.hire.accept(id, b.terms, user); }

  @Post('jobs/:id/files') @Auth(...CUSTOMER) @UseInterceptors(FileInterceptor('file', { dest: tmpdir(), limits: { fileSize: MAX_PRODUCTION_BYTES, files: 1, fields: 0 } }))
  async upload(@Param('id', ParseUUIDPipe) id: string, @User() user: Me, @UploadedFile() file?: { path: string; originalname: string }) {
    if (!file) throw new BadRequestException('ไม่พบไฟล์');
    try { return await this.hire.upload(id, file, user); } finally { await rm(file.path, { force: true }); }
  }
  @Get('files/:id') @Auth(...CUSTOMER) @Header('X-Content-Type-Options', 'nosniff') @Header('Cache-Control', 'private, no-store')
  async file(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { const f = await this.hire.download(id, user); return new StreamableFile(f.data, { type: 'application/octet-stream', length: f.size, disposition: downloadHeader(f.name) }); }
  @Delete('files/:id') @HttpCode(204) @Auth(...CUSTOMER) removeFile(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.hire.removeFile(id, user); }
  /** แสดงในหน้าเว็บได้ เพราะรับเฉพาะ PNG, JPG และ WebP ที่ตรวจจากเนื้อไฟล์แล้ว */
  @Get('images/:id') @Auth() @Header('X-Content-Type-Options', 'nosniff') @Header('Cache-Control', 'private, no-store')
  async image(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { const f = await this.hire.image(id, user); return new StreamableFile(f.data, { type: f.type }); }
}
