import { Body, ConflictException, Controller, Get, HttpCode, Injectable, NotFoundException, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { dismissReportsInput, HIDEABLE_STATUSES, hideDesignInput, type Me, type ReportedItem, reportInput } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { isUniqueViolation, PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { variantList } from '../designs/designs.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { imagesOf } from '../files/files.js';

const MAX_OPEN = 500, design = { include: { designer: { select: { name: true } }, variants: variantList } } as const;
type Target = { designId: string } | { commentId: string } | { clipId: string };
const clip = { include: { designer: { select: { name: true } } } } as const;

@Injectable()
export class ReportsService {
  constructor(private readonly db: PrismaService) {}

  async create(input: z.infer<typeof reportInput>, user: Me) {
    if (input.designId) { if (!(await this.db.design.count({ where: { id: input.designId, moderation: 'APPROVED' } }))) throw new NotFoundException('ไม่พบผลงานนี้'); }
    else if (input.clipId) { if (!(await this.db.clip.count({ where: { id: input.clipId, moderation: 'APPROVED' } }))) throw new NotFoundException('ไม่พบวิดีโอนี้'); }
    else if (!(await this.db.comment.count({ where: { id: input.commentId, deletedAt: null } }))) throw new NotFoundException('ไม่พบความคิดเห็นนี้');
    try { await this.db.report.create({ data: { ...input, reporterId: user.id } }); }
    catch (e) { if (isUniqueViolation(e)) throw new ConflictException('คุณรายงานรายการนี้แล้ว'); throw e; }
  }

  /** รายงานที่รอตรวจ รวมตามโพสต์หรือความคิดเห็น เรื่องที่รอนานสุดขึ้นก่อน */
  async open(): Promise<ReportedItem[]> {
    const rows = await this.db.report.findMany({ where: { resolvedAt: null }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], take: MAX_OPEN, include: { reporter: { select: { name: true } }, design, clip, comment: { include: { author: { select: { name: true } }, design, clip } } } });
    const items = new Map<string, ReportedItem>();
    for (const r of rows) {
      const d = r.design ?? r.comment?.design, v = r.clip ?? r.comment?.clip, id = r.designId ?? r.clipId ?? r.commentId;
      if ((!d && !v) || !id) continue;
      const item: ReportedItem = items.get(id) ?? { id, latestAt: '', reports: [],
        clip: v ? { id: v.id, caption: v.caption, videoUrl: v.videoUrl, revision: v.revision, moderation: v.moderation, designer: v.designer.name } : null,
        design: d ? { slug: d.slug, name: d.name, status: d.status, moderation: d.moderation, images: imagesOf(d), variants: d.variants, description: d.description, revision: d.revision, designer: d.designer.name } : null,
        comment: r.comment && { text: r.comment.text, author: r.comment.author.name, deleted: !!r.comment.deletedAt } };
      item.latestAt = r.createdAt.toISOString();
      item.reports.push({ id: r.id, reason: r.reason, detail: r.detail, reporter: r.reporter.name, createdAt: item.latestAt });
      items.set(id, item);
    }
    return [...items.values()];
  }

  private async resolve(tx: Prisma.TransactionClient, where: Prisma.ReportWhereInput, outcome: 'DISMISSED' | 'HIDDEN', user: Me) {
    const { count } = await tx.report.updateMany({ where: { ...where, resolvedAt: null }, data: { outcome, resolvedAt: new Date(), resolvedById: user.id } });
    if (!count) throw new ConflictException('รายงานนี้ตรวจไปแล้ว โหลดหน้าใหม่');
  }
  dismiss(target: Target, before: string, user: Me) { return this.resolve(this.db, { ...target, createdAt: { lte: new Date(before) } }, 'DISMISSED', user); }

  /** เจ้าของเห็นเหตุผล และถ้าโพสต์ยังแก้ได้ก็แก้แล้วส่งตรวจใหม่ได้ */
  async hideDesign(id: string, { revision, reason }: z.infer<typeof hideDesignInput>, user: Me) {
    await this.db.$transaction(async (tx) => {
      await this.resolve(tx, { designId: id }, 'HIDDEN', user);
      const { count } = await tx.design.updateMany({ where: { id, revision, moderation: 'APPROVED', status: { in: [...HIDEABLE_STATUSES] } }, data: { moderation: 'REJECTED', hiddenReason: reason } });
      if (!count) throw new ConflictException('ซ่อนไม่ได้ โพสต์นี้มีการจองหรือการผลิตค้างอยู่ หรือเพิ่งถูกแก้ไข โหลดหน้าใหม่แล้วตรวจอีกครั้ง');
    });
  }
  async hideClip(id: string, { revision, reason }: z.infer<typeof hideDesignInput>, user: Me) {
    await this.db.$transaction(async (tx) => {
      await this.resolve(tx, { clipId: id }, 'HIDDEN', user);
      const { count } = await tx.clip.updateMany({ where: { id, revision, moderation: 'APPROVED' }, data: { moderation: 'REJECTED', rejection: reason } });
      if (!count) throw new ConflictException('วิดีโอนี้เพิ่งถูกแก้ไขหรือซ่อนไปแล้ว โหลดหน้าใหม่แล้วตรวจอีกครั้ง');
    });
  }
  async hideComment(id: string, user: Me) {
    await this.db.$transaction(async (tx) => {
      await this.resolve(tx, { commentId: id }, 'HIDDEN', user);
      await tx.comment.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } });
    });
  }
}

type Dismiss = z.infer<typeof dismissReportsInput>;
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}
  @Post() @HttpCode(204) @Auth() create(@Body(new ZodPipe(reportInput)) b: z.infer<typeof reportInput>, @User() user: Me) { return this.reports.create(b, user); }
  @Get() @Auth('ADMIN') open() { return this.reports.open(); }
  @Post('designs/:id/dismiss') @HttpCode(204) @Auth('ADMIN') dismissDesign(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(dismissReportsInput)) b: Dismiss, @User() user: Me) { return this.reports.dismiss({ designId: id }, b.before, user); }
  @Post('comments/:id/dismiss') @HttpCode(204) @Auth('ADMIN') dismissComment(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(dismissReportsInput)) b: Dismiss, @User() user: Me) { return this.reports.dismiss({ commentId: id }, b.before, user); }
  @Post('designs/:id/hide') @HttpCode(204) @Auth('ADMIN') hideDesign(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(hideDesignInput)) b: z.infer<typeof hideDesignInput>, @User() user: Me) { return this.reports.hideDesign(id, b, user); }
  @Post('clips/:id/dismiss') @HttpCode(204) @Auth('ADMIN') dismissClip(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(dismissReportsInput)) b: Dismiss, @User() user: Me) { return this.reports.dismiss({ clipId: id }, b.before, user); }
  @Post('clips/:id/hide') @HttpCode(204) @Auth('ADMIN') hideClip(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(hideDesignInput)) b: z.infer<typeof hideDesignInput>, @User() user: Me) { return this.reports.hideClip(id, b, user); }
  @Post('comments/:id/hide') @HttpCode(204) @Auth('ADMIN') hideComment(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.reports.hideComment(id, user); }
}
