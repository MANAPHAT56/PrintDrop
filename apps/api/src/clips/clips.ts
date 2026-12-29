import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, Res, UnauthorizedException, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { clipInput, type ClipView, type CommentView, commentInput, createClipInput, listClipsQuery, MAX_CLIP_BYTES, MAX_CLIPS_PER_DAY, type Me, moderateClipInput, type MyClips, type PendingClip, shareInput } from '@printdrop/shared';
import type { Response } from 'express';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { DesignsService } from '../designs/designs.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { checkVideo, VideoStorage } from './video.js';

const PAGE_SIZE = 6, DAY = 86_400_000;
const include = { designer: { select: { id: true, name: true } }, _count: { select: { likes: true, shares: true, comments: { where: { deletedAt: null } } } } } satisfies Prisma.ClipInclude;

@Injectable()
export class ClipsService {
  constructor(private readonly db: PrismaService, private readonly designs: DesignsService, private readonly videos: VideoStorage) {}

  /** สินค้าที่ยังไม่ผ่านการตรวจหรือถูกซ่อนไม่แสดงบนวิดีโอ */
  private async views(ids: string[], user?: Me): Promise<ClipView[]> {
    const found = new Map((await this.db.clip.findMany({ where: { id: { in: ids } }, include })).map((c) => [c.id, c])), rows = ids.flatMap((id) => found.get(id) ?? []);
    const [products, liked, following] = await Promise.all([
      this.designs.approvedCards(rows.flatMap((r) => r.designId ?? []), user),
      user ? this.db.clipLike.findMany({ where: { userId: user.id, clipId: { in: ids } }, select: { clipId: true } }) : [],
      user ? this.db.follow.findMany({ where: { followerId: user.id, designerId: { in: rows.map((r) => r.designerId) } }, select: { designerId: true } }) : [],
    ]);
    return rows.map((r) => ({
      id: r.id, videoUrl: r.videoUrl, caption: r.caption, designer: r.designer, createdAt: r.createdAt.toISOString(), likes: r._count.likes, comments: r._count.comments, shares: r._count.shares,
      liked: liked.some((x) => x.clipId === r.id), following: following.some((x) => x.designerId === r.designerId), mine: r.designerId === user?.id, product: (r.designId && products.get(r.designId)) || null,
    }));
  }

  /** ฟีดแนะนำเรียงตามไลค์ใน 7 วัน ฟีดที่ติดตามเรียงวิดีโอใหม่ก่อน */
  async list(q: z.infer<typeof listClipsQuery>, user?: Me) {
    if (q.following && !user) throw new UnauthorizedException('กรุณาเข้าสู่ระบบ');
    const ids = await this.db.$queryRaw<{ id: string }[]>`
      SELECT c.id FROM "Clip" c WHERE c.moderation = 'APPROVED'
      ${q.designId ? Prisma.sql`AND c."designId" = ${q.designId}::uuid` : Prisma.empty} ${q.designerId ? Prisma.sql`AND c."designerId" = ${q.designerId}::uuid` : Prisma.empty}
      ${q.following && user ? Prisma.sql`AND EXISTS (SELECT 1 FROM "Follow" f WHERE f."designerId" = c."designerId" AND f."followerId" = ${user.id}::uuid)` : Prisma.empty}
      ORDER BY ${q.following || q.designId || q.designerId ? Prisma.empty : Prisma.sql`(SELECT count(*) FROM "ClipLike" l WHERE l."clipId" = c.id AND l."createdAt" > now() - interval '7 days') DESC,`} c."createdAt" DESC, c.id
      LIMIT ${PAGE_SIZE + 1} OFFSET ${(q.page - 1) * PAGE_SIZE}`;
    return { items: await this.views(ids.slice(0, PAGE_SIZE).map((x) => x.id), user), hasMore: ids.length > PAGE_SIZE };
  }
  async get(id: string, user?: Me) { await this.visible(id); return (await this.views([id], user))[0]!; }

  async mine(user: Me): Promise<MyClips> {
    const [items, products] = await Promise.all([
      this.db.clip.findMany({ where: { designerId: user.id, moderation: { not: 'REMOVED' } }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 100, include }),
      this.db.design.findMany({ where: { designerId: user.id, moderation: { not: 'REMOVED' } }, orderBy: { createdAt: 'desc' }, take: 200, select: { id: true, name: true, moderation: true } }),
    ]);
    return { products: products.map((p) => ({ id: p.id, name: p.name, visible: p.moderation === 'APPROVED' })), items: items.map((c) => ({ id: c.id, videoUrl: c.videoUrl, caption: c.caption, designId: products.some((p) => p.id === c.designId) ? c.designId : null, moderation: c.moderation as 'PENDING' | 'APPROVED' | 'REJECTED', rejection: c.rejection, likes: c._count.likes, comments: c._count.comments, shares: c._count.shares })) };
  }
  async pending(): Promise<PendingClip[]> {
    const rows = await this.db.clip.findMany({ where: { moderation: 'PENDING' }, orderBy: { createdAt: 'asc' }, include: { designer: { select: { name: true } }, design: { select: { name: true, slug: true } } } });
    return rows.map((c) => ({ id: c.id, videoUrl: c.videoUrl, caption: c.caption, revision: c.revision, designer: c.designer.name, product: c.design }));
  }

  private async ownProduct(designId: string | null, user: Me) {
    if (designId && !(await this.db.design.count({ where: { id: designId, designerId: user.id, moderation: { not: 'REMOVED' } } }))) throw new BadRequestException('ผูกได้เฉพาะผลงานของคุณ');
  }
  async create(input: z.infer<typeof createClipInput>, temp: string, user: Me) {
    if (await this.db.clip.count({ where: { designerId: user.id, createdAt: { gt: new Date(Date.now() - DAY) } } }) >= MAX_CLIPS_PER_DAY) throw new ConflictException(`ลงได้ไม่เกิน ${MAX_CLIPS_PER_DAY} วิดีโอต่อวัน ลองใหม่พรุ่งนี้`);
    await this.ownProduct(input.designId, user); await checkVideo(temp);
    return this.db.clip.create({ data: { designerId: user.id, designId: input.designId, caption: input.caption, videoUrl: await this.videos.save(temp) }, select: { id: true } });
  }
  /** เปลี่ยนคำบรรยายต้องตรวจใหม่ ส่วนการผูกสินค้าของตัวเองไม่ต้อง */
  async update(id: string, input: z.infer<typeof clipInput>, user: Me) {
    await this.ownProduct(input.designId, user);
    const own = { id, designerId: user.id, moderation: { not: 'REMOVED' as const } };
    await this.db.$transaction(async (tx) => {
      const { count } = await tx.clip.updateMany({ where: own, data: { designId: input.designId } });
      if (!count) throw new NotFoundException('ไม่พบวิดีโอของคุณ');
      await tx.clip.updateMany({ where: { ...own, caption: { not: input.caption } }, data: { caption: input.caption, moderation: 'PENDING', rejection: null, revision: { increment: 1 } } });
    });
  }
  async remove(id: string, user: Me) {
    const { count } = await this.db.clip.updateMany({ where: { id, designerId: user.id, moderation: { not: 'REMOVED' } }, data: { moderation: 'REMOVED' } });
    if (!count) throw new NotFoundException('ไม่พบวิดีโอของคุณ');
  }
  async moderate(id: string, { approve, revision, reason }: z.infer<typeof moderateClipInput>) {
    const { count } = await this.db.clip.updateMany({ where: { id, moderation: 'PENDING', revision }, data: { moderation: approve ? 'APPROVED' : 'REJECTED', rejection: approve ? null : reason } });
    if (!count) throw new ConflictException('วิดีโอนี้ตรวจไปแล้วหรือเพิ่งถูกแก้ไข โหลดหน้าใหม่แล้วตรวจอีกครั้ง');
  }

  private async visible(id: string) { if (!(await this.db.clip.count({ where: { id, moderation: 'APPROVED' } }))) throw new NotFoundException('ไม่พบวิดีโอนี้'); }
  async like(clipId: string, user: Me, on: boolean) {
    await this.visible(clipId);
    if (on) await this.db.clipLike.createMany({ data: { clipId, userId: user.id }, skipDuplicates: true });
    else await this.db.clipLike.deleteMany({ where: { clipId, userId: user.id } });
  }
  async share(clipId: string, channel: string) { await this.visible(clipId); await this.db.share.create({ data: { clipId, channel } }); }
  async comments(clipId: string, user?: Me): Promise<CommentView[]> {
    await this.visible(clipId);
    const rows = await this.db.comment.findMany({ where: { clipId, deletedAt: null }, include: { author: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 100 });
    return rows.map((c) => ({ id: c.id, text: c.text, author: c.author.name, mine: c.authorId === user?.id, createdAt: c.createdAt.toISOString() }));
  }
  async comment(clipId: string, text: string, user: Me) { await this.visible(clipId); return this.db.comment.create({ data: { clipId, authorId: user.id, text }, select: { id: true } }); }
}

@Controller()
export class ClipsController {
  constructor(private readonly clips: ClipsService, private readonly videos: VideoStorage) {}
  @Get('clips') list(@Query(new ZodPipe(listClipsQuery)) q: z.infer<typeof listClipsQuery>, @User() user?: Me) { return this.clips.list(q, user); }
  @Get('clips/mine') @Auth('DESIGNER') mine(@User() user: Me) { return this.clips.mine(user); }
  @Get('clips/pending') @Auth('ADMIN') pending() { return this.clips.pending(); }
  @Get('clips/:id') get(@Param('id', ParseUUIDPipe) id: string, @User() user?: Me) { return this.clips.get(id, user); }
  /** ส่งไฟล์กับรายละเอียดพร้อมกัน ไฟล์ชั่วคราวลบทุกกรณี จึงไม่มีวิดีโอค้างที่ไม่ผูกกับโพสต์ */
  @Post('clips') @Auth('DESIGNER') @UseInterceptors(FileInterceptor('video', { dest: tmpdir(), limits: { fileSize: MAX_CLIP_BYTES, files: 1, fields: 5, fieldSize: 10_000 } }))
  async create(@Body() body: unknown, @User() user: Me, @UploadedFile() file?: { path: string }) {
    if (!file) throw new BadRequestException('ไม่พบไฟล์วิดีโอ');
    try { return await this.clips.create(new ZodPipe(createClipInput).transform(body) as z.infer<typeof createClipInput>, file.path, user); } finally { await rm(file.path, { force: true }); }
  }
  @Put('clips/:id') @HttpCode(204) @Auth('DESIGNER') update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(clipInput)) b: z.infer<typeof clipInput>, @User() user: Me) { return this.clips.update(id, b, user); }
  @Delete('clips/:id') @HttpCode(204) @Auth('DESIGNER') remove(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.clips.remove(id, user); }
  @Post('clips/:id/moderate') @HttpCode(204) @Auth('ADMIN') moderate(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(moderateClipInput)) b: z.infer<typeof moderateClipInput>) { return this.clips.moderate(id, b); }
  @Put('clips/:id/like') @HttpCode(204) @Auth() like(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.clips.like(id, user, true); }
  @Delete('clips/:id/like') @HttpCode(204) @Auth() unlike(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.clips.like(id, user, false); }
  @Post('clips/:id/shares') @HttpCode(204) share(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(shareInput)) b: z.infer<typeof shareInput>) { return this.clips.share(id, b.channel); }
  @Get('clips/:id/comments') comments(@Param('id', ParseUUIDPipe) id: string, @User() user?: Me) { return this.clips.comments(id, user); }
  @Post('clips/:id/comments') @Auth() comment(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(commentInput)) b: z.infer<typeof commentInput>, @User() user: Me) { return this.clips.comment(id, b.text, user); }
  /** sendFile รองรับการขอทีละช่วง ซึ่ง Safari ต้องใช้ในการเล่นวิดีโอ */
  @Get('files/videos/:key') video(@Param('key') key: string, @Res() res: Response) {
    res.sendFile(this.videos.valid(key), { root: this.videos.dir, maxAge: 365 * DAY, immutable: true, headers: { 'X-Content-Type-Options': 'nosniff', 'Content-Type': 'video/mp4' } }, (e) => { if (e && !res.headersSent) res.status(404).json({ message: 'ไม่พบวิดีโอนี้' }); });
  }
}
