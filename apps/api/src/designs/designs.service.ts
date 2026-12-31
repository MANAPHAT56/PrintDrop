import { randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { canMake, canShowInterest, COUNTED_ORDER_STATUSES, DESIGNER_NEXT, EDITABLE_STATUSES, isBeforePreorder, PRODUCTION_FILE_STATUSES, type createDesignInput, type DesignCard, type DesignDetail, type DesignerProfile, earnedTrophies, type listDesignsQuery, type Me, type moderateInput, type openDateInput, type PartnerWork, rankOf, type Trophy, TROPHY_KEYS, type TrophyStats, type updateDesignInput } from '@printdrop/shared';
import type { z } from 'zod';
import { PrismaService } from '../common/prisma.service.js';
import { Attachments, fileList } from '../files/attachments.js';
import { imagesOf, ImageStorage } from '../files/files.js';
import { Prisma } from '../generated/prisma/client.js';
import { notRefunding } from '../payments/payments.js';

const PAGE_SIZE = 24, MY_PAGE_SIZE = 5, counted = [...COUNTED_ORDER_STATUSES], DAY = 86_400_000;
/** รูปแบบสินค้าตามลำดับที่ดีไซเนอร์ใส่ */
export const variantList = { select: { name: true, imageUrl: true }, orderBy: { position: 'asc' } } satisfies Prisma.Design$variantsArgs;
const include = {
  designer: { select: { id: true, name: true } },
  campaign: { include: { shop: { select: { id: true, name: true, ownerId: true } }, quote: { select: { leadDays: true, maxQty: true } } } },
  _count: { select: { likes: true, interests: true, shares: true, comments: { where: { deletedAt: null } } } },
} satisfies Prisma.DesignInclude;
type Row = Prisma.DesignGetPayload<{ include: typeof include }>;

@Injectable()
export class DesignsService {
  constructor(private readonly db: PrismaService, private readonly images: ImageStorage, private readonly files: Attachments) {}

  /** จำนวนชิ้นที่จ่ายแล้วต่อแคมเปญ คำนวณจากคำสั่งซื้อเสมอ */
  async paidUnits(campaignIds: string[]) {
    const rows = await this.db.order.groupBy({ by: ['campaignId'], where: { campaignId: { in: campaignIds }, status: { in: counted }, ...notRefunding }, _sum: { quantity: true } });
    return new Map(rows.map((r) => [r.campaignId, r._sum.quantity ?? 0]));
  }

  async ranks(designerIds: string[]) {
    const rows = await this.db.$queryRaw<{ id: string; completed: number; units: number }[]>`
      SELECT d."designerId" AS id, count(DISTINCT d.id) FILTER (WHERE d.status = 'COMPLETED')::int AS completed, coalesce(sum(o.quantity), 0)::int AS units
      FROM "Design" d LEFT JOIN "Campaign" c ON c."designId" = d.id LEFT JOIN "Order" o ON o."campaignId" = c.id AND o.status::text = ANY(${counted})
      WHERE d."designerId" = ANY(${designerIds}::uuid[]) GROUP BY 1`;
    return new Map(rows.map((r) => [r.id, rankOf(r.completed, r.units)]));
  }

  private async cards(rows: Row[], user?: Me): Promise<DesignCard[]> {
    const ids = rows.map((r) => r.id), designers = [...new Set(rows.map((r) => r.designerId))], mine = { userId: user?.id, designId: { in: ids } };
    const [paid, ranks, liked, interested, following, shop] = await Promise.all([
      this.paidUnits(rows.flatMap((r) => r.campaign?.id ?? [])), this.ranks(designers),
      user ? this.db.like.findMany({ where: mine }) : [], user ? this.db.interest.findMany({ where: mine }) : [],
      user ? this.db.follow.findMany({ where: { followerId: user.id, designerId: { in: designers } } }) : [],
      user?.role === 'SHOP' ? this.db.shop.findUnique({ where: { ownerId: user.id }, select: { verified: true, types: true, interests: { where: { designId: { in: ids } }, select: { designId: true } }, quotes: { where: { designId: { in: ids } }, select: { designId: true, filesSharedAt: true } } } }) : null,
    ]);
    const likedIds = new Set(liked.map((x) => x.designId)), interestedIds = new Set(interested.map((x) => x.designId)), followingIds = new Set(following.map((x) => x.designerId));
    return rows.map((r) => ({
      id: r.id, slug: r.slug, name: r.name, description: r.description, category: r.category, imageUrl: r.imageUrl, images: imagesOf(r), status: r.status,
      designer: { ...r.designer, rank: ranks.get(r.designerId) ?? 'Bronze' },
      opensAt: isBeforePreorder(r.status) && r.expectedOpenAt && +r.expectedOpenAt + DAY > Date.now() ? r.expectedOpenAt.toISOString() : null,
      likes: r._count.likes, interests: r._count.interests, shares: r._count.shares, comments: r._count.comments,
      liked: likedIds.has(r.id), interested: interestedIds.has(r.id), following: followingIds.has(r.designerId), mine: r.designerId === user?.id,
      viewerShop: shop && { verified: shop.verified, makes: canMake(shop.types, r.category), interested: shop.interests.some((x) => x.designId === r.id), quoted: shop.quotes.some((x) => x.designId === r.id),
        files: shop.verified && (r.campaign ? r.campaign.shop.ownerId === user?.id && (PRODUCTION_FILE_STATUSES as readonly string[]).includes(r.status) : r.status === 'PLANNING' && shop.quotes.some((x) => x.designId === r.id && x.filesSharedAt)) },
      campaign: r.campaign && {
        id: r.campaign.id, priceSatang: r.campaign.priceSatang, goal: r.campaign.goal, paid: paid.get(r.campaign.id) ?? 0, remaining: r.campaign.quote.maxQty === null ? null : Math.max(0, r.campaign.quote.maxQty - (paid.get(r.campaign.id) ?? 0)), closesAt: r.campaign.closesAt.toISOString(),
        open: r.status === 'PREORDER' && !r.campaign.closedAt && r.campaign.closesAt > new Date(), shop: { id: r.campaign.shop.id, name: r.campaign.shop.name }, leadDays: r.campaign.quote.leadDays,
        producing: r.campaign.shop.ownerId === user?.id, staff: user?.role === 'ADMIN',
      },
    }));
  }

  /** ผลงานที่เผยแพร่แล้วตาม id ใช้แสดงสินค้าบนวิดีโอ */
  async approvedCards(ids: string[], user?: Me) {
    const rows = await this.db.design.findMany({ where: { id: { in: ids }, moderation: 'APPROVED' }, include });
    return new Map((await this.cards(rows, user)).map((d) => [d.id, d]));
  }

  async list(q: z.infer<typeof listDesignsQuery>, user?: Me) {
    if (q.following && !user) throw new UnauthorizedException('กรุณาเข้าสู่ระบบ');
    const count = (table: 'Like' | 'Interest', extra = Prisma.empty) => Prisma.sql`(SELECT count(*) FROM ${Prisma.raw(`"${table}"`)} x WHERE x."designId" = d.id ${extra}) DESC,`;
    // กำลังมาแรง = ไลค์ใน 7 วันล่าสุด
    const order = { trending: count('Like', Prisma.sql`AND x."createdAt" > now() - interval '7 days'`), likes: count('Like'), interests: count('Interest'), latest: Prisma.empty,
      closing: Prisma.sql`(SELECT c."closesAt" FROM "Campaign" c WHERE c."designId" = d.id AND d.status = 'PREORDER') ASC NULLS LAST,` }[q.sort];
    const ids = await this.db.$queryRaw<{ id: string }[]>`
      SELECT d.id FROM "Design" d WHERE d.moderation = 'APPROVED'
      ${q.category ? Prisma.sql`AND d.category = ${q.category}` : Prisma.empty} ${q.status ? Prisma.sql`AND d.status::text = ANY(${q.status})` : Prisma.empty}
      ${q.following && user ? Prisma.sql`AND EXISTS (SELECT 1 FROM "Follow" f WHERE f."designerId" = d."designerId" AND f."followerId" = ${user.id}::uuid)` : Prisma.empty}
      ORDER BY ${order} d."createdAt" DESC, d.id LIMIT ${PAGE_SIZE + 1} OFFSET ${(q.page - 1) * PAGE_SIZE}`;
    const pageIds = ids.slice(0, PAGE_SIZE).map((x) => x.id), rows = new Map((await this.db.design.findMany({ where: { id: { in: pageIds } }, include })).map((r) => [r.id, r]));
    return { items: await this.cards(pageIds.flatMap((id) => rows.get(id) ?? []), user), hasMore: ids.length > PAGE_SIZE };
  }

  async detail(slug: string, user?: Me): Promise<DesignDetail> {
    const row = await this.db.design.findUnique({ where: { slug }, include });
    // ผลงานที่ยังไม่อนุมัติเห็นเฉพาะเจ้าของและทีมงาน
    if (!row || row.moderation === 'REMOVED' || (row.moderation !== 'APPROVED' && row.designerId !== user?.id && user?.role !== 'ADMIN')) throw new NotFoundException('ไม่พบผลงานนี้');
    const [[card], variants, files, comments] = await Promise.all([this.cards([row], user), this.db.designVariant.findMany({ where: { designId: row.id }, ...variantList }), this.db.privateFile.findMany({ where: { designId: row.id }, ...fileList }), this.db.comment.findMany({ where: { designId: row.id, deletedAt: null }, include: { author: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 100 })]);
    return { ...card, sizes: row.sizes, variants, links: row.links, files, commentList: comments.map((c) => ({ id: c.id, text: c.text, author: c.author.name, mine: c.authorId === user?.id, createdAt: c.createdAt.toISOString() })) };
  }

  /** หน้าที่เกินจำนวนจริงจะได้หน้าสุดท้าย เช่นหลังลบรายการสุดท้ายของหน้า */
  async mine(requested: number, user: Me) {
    const where: Prisma.DesignWhereInput = { designerId: user.id, moderation: { not: 'REMOVED' } }, total = await this.db.design.count({ where });
    const pages = Math.max(1, Math.ceil(total / MY_PAGE_SIZE)), page = Math.min(requested, pages);
    const rows = await this.db.design.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (page - 1) * MY_PAGE_SIZE, take: MY_PAGE_SIZE, include: {
      quotes: { include: { shop: { select: { id: true, name: true } } } }, _count: { select: { interests: true, productionFiles: { where: { removedAt: null } } } },
      shopInterests: { orderBy: { createdAt: 'asc' }, select: { shop: { select: { id: true, name: true } } } },
    } });
    const scores = await this.shopScores(rows.flatMap((d) => d.shopInterests.map((x) => x.shop.id)));
    return { items: rows.map(({ _count, shopInterests, ...d }) => ({ ...d, interests: _count.interests, productionFiles: _count.productionFiles,
      interestedShops: shopInterests.map(({ shop }) => ({ ...shop, average: 0, reviews: 0, ...scores.get(shop.id), quoted: d.quotes.some((q) => q.shopId === shop.id) })),
      editable: isBeforePreorder(d.status) && !d.quotes.length, removable: isBeforePreorder(d.status) })), page, pages, total };
  }
  private async shopScores(shopIds: string[]) {
    const rows = await this.db.$queryRaw<{ id: string; average: number; reviews: number }[]>`
      SELECT c."shopId" AS id, avg(r."shopScore")::float8 AS average, count(*)::int AS reviews
      FROM "Review" r JOIN "Order" o ON o.id = r."orderId" JOIN "Campaign" c ON c.id = o."campaignId" WHERE c."shopId" = ANY(${shopIds}::uuid[]) GROUP BY 1`;
    return new Map(rows.map(({ id, ...score }) => [id, score]));
  }
  pending() { return this.db.design.findMany({ where: { moderation: 'PENDING' }, orderBy: { createdAt: 'asc' }, include: { designer: { select: { name: true } }, files: fileList, variants: variantList } }); }

  private async trophyStats(id: string): Promise<TrophyStats> {
    const [row] = await this.db.$queryRaw<TrophyStats[]>`
      SELECT (SELECT coalesce(max(x.n), 0)::int FROM (SELECT count(*) AS n FROM "Like" l JOIN "Design" d ON d.id = l."designId" WHERE d."designerId" = ${id}::uuid AND d.moderation = 'APPROVED' GROUP BY d.id) x) AS "topLikes",
        (SELECT count(*)::int FROM "Follow" WHERE "designerId" = ${id}::uuid) AS followers,
        (SELECT count(*)::int FROM "Design" WHERE "designerId" = ${id}::uuid AND status IN ('PRODUCTION', 'SHIPPING', 'COMPLETED')) AS funded,
        (SELECT count(*)::int FROM "Design" WHERE "designerId" = ${id}::uuid AND status = 'COMPLETED') AS completed,
        (SELECT coalesce(sum(o.quantity), 0)::int FROM "Order" o JOIN "Campaign" c ON c.id = o."campaignId" JOIN "Design" d ON d.id = c."designId" WHERE d."designerId" = ${id}::uuid AND o.status::text = ANY(${counted})) AS units`;
    return row!;
  }
  /** ถอนได้เฉพาะถ้วยที่ได้อยู่ */
  async revokeTrophy(designerId: string, trophy: Trophy, reason: string, user: Me) {
    if (!earnedTrophies(await this.trophyStats(designerId)).includes(trophy)) throw new ConflictException('ดีไซเนอร์ยังไม่ได้ถ้วยนี้');
    const { count } = await this.db.trophyRevocation.createMany({ data: { designerId, trophy, reason, revokedById: user.id }, skipDuplicates: true });
    if (!count) throw new ConflictException('ถ้วยนี้ถูกถอนไปแล้ว');
  }
  async restoreTrophy(designerId: string, trophy: Trophy) { await this.db.trophyRevocation.deleteMany({ where: { designerId, trophy } }); }

  async profile(id: string, user?: Me): Promise<DesignerProfile> {
    const u = await this.db.user.findFirst({ where: { id, role: 'DESIGNER' }, include: { _count: { select: { followers: true } } } });
    if (!u) throw new NotFoundException('ไม่พบดีไซเนอร์นี้');
    const [rows, ranks, reviews, follow, stats, revocations, partners] = await Promise.all([
      this.db.design.findMany({ where: { designerId: id, moderation: 'APPROVED' }, include, orderBy: { createdAt: 'desc' }, take: 100 }), this.ranks([id]),
      this.db.review.findMany({ where: { order: { campaign: { design: { designerId: id } } } }, include: { order: { select: { buyer: { select: { name: true } }, campaign: { select: { design: { select: { name: true } } } } } } }, orderBy: { createdAt: 'desc' }, take: 50 }),
      user ? this.db.follow.count({ where: { followerId: user.id, designerId: id } }) : 0,
      this.trophyStats(id), this.db.trophyRevocation.findMany({ where: { designerId: id } }),
      this.db.$queryRaw<DesignerProfile['partners']>`
        SELECT s.id, s.name, count(*)::int AS projects, (array_agg(d."imageUrl" ORDER BY d."createdAt" DESC))[1:3] AS covers FROM "Campaign" c JOIN "Design" d ON d.id = c."designId" JOIN "Shop" s ON s.id = c."shopId"
        WHERE d."designerId" = ${id}::uuid AND d.status = 'COMPLETED' AND d.moderation = 'APPROVED' AND s.verified
          AND (SELECT e.confirmed FROM "PartnershipEvent" e WHERE e."designerId" = d."designerId" AND e."shopId" = s.id ORDER BY e.id DESC LIMIT 1)
        GROUP BY s.id ORDER BY projects DESC, s.name`,
    ]);
    const earned = earnedTrophies(stats), revoked = new Map(revocations.map((r) => [r.trophy, r.reason])), seesReason = user?.id === id || user?.role === 'ADMIN';
    return { id, name: u.name, bio: u.bio, rank: ranks.get(id) ?? 'Bronze', followers: u._count.followers, following: follow > 0, designs: await this.cards(rows, user), partners,
      trophies: TROPHY_KEYS.map((key) => ({ key, earned: earned.includes(key) && !revoked.has(key), revoked: seesReason ? (revoked.get(key) ?? null) : null })),
      reviews: reviews.map((r) => ({ id: r.id, score: r.designScore, text: r.text, author: r.order.buyer.name, design: r.order.campaign.design.name })) };
  }

  /** งานที่ส่งมอบสำเร็จด้วยกัน เปิดได้เมื่อร้านยืนยันการร่วมงานแล้วเท่านั้น */
  async partnerWork(designerId: string, shopId: string, user?: Me): Promise<PartnerWork> {
    const [designer, shop, last] = await Promise.all([
      this.db.user.findFirst({ where: { id: designerId, role: 'DESIGNER' }, select: { id: true, name: true } }), this.db.shop.findFirst({ where: { id: shopId, verified: true }, select: { id: true, name: true } }),
      this.db.partnershipEvent.findFirst({ where: { designerId, shopId }, orderBy: { id: 'desc' } }),
    ]);
    if (!designer || !shop || !last?.confirmed) throw new NotFoundException('ไม่พบประวัติการร่วมงานนี้');
    const rows = await this.db.design.findMany({ where: { designerId, moderation: 'APPROVED', status: 'COMPLETED', campaign: { shopId } }, include, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 100 });
    return { designer, shop, designs: await this.cards(rows, user) };
  }

  private variantRows(variants: NonNullable<z.infer<typeof createDesignInput>['variants']>, current: string[] = []) {
    return Promise.all(variants.map(async ({ name, image }, position) => ({ name, position, imageUrl: image ? await this.images.url(image, current) : null })));
  }

  async create(input: z.infer<typeof createDesignInput>, user: Me) {
    const images = await this.images.resolve(input.images), variants = await this.variantRows(input.variants ?? []);
    return this.db.$transaction(async (tx) => {
      const d = await tx.design.create({ data: { slug: randomBytes(6).toString('hex'), designerId: user.id, name: input.name, description: input.description, category: input.category, sizes: input.sizes, links: input.links, ...images, variants: { create: variants } }, select: { id: true, slug: true } });
      await this.files.attach(tx, input.files ?? [], { designId: d.id }, user);
      return d;
    });
  }

  /** แก้แล้วต้องตรวจใหม่ทุกครั้ง ไม่เช่นนั้นจะเปลี่ยนเนื้อหาหลังอนุมัติได้ */
  async update(id: string, input: z.infer<typeof updateDesignInput>, user: Me) {
    await this.own(id, user);
    const now = await this.db.design.findUniqueOrThrow({ where: { id }, include: { variants: true } }), current = [...imagesOf(now), ...now.variants.flatMap((v) => v.imageUrl ?? [])];
    const images = input.images ? await this.images.resolve(input.images, current) : {}, variants = input.variants && (await this.variantRows(input.variants, current));
    await this.files.discard(await this.db.$transaction(async (tx) => {
      const { count } = await tx.design.updateMany({
        where: { id, designerId: user.id, moderation: { not: 'REMOVED' }, status: { in: [...EDITABLE_STATUSES] }, quotes: { none: {} } },
        data: { name: input.name, description: input.description, category: input.category, sizes: input.sizes, links: input.links, ...images, moderation: 'PENDING', hiddenReason: null, revision: { increment: 1 } },
      });
      if (!count) throw new ConflictException('แก้ไขไม่ได้หลังมีร้านเสนอราคาหรือเปิดจองแล้ว');
      if (variants) { await tx.designVariant.deleteMany({ where: { designId: id } }); await tx.designVariant.createMany({ data: variants.map((v) => ({ ...v, designId: id })) }); }
      // เปลี่ยนหมวดแล้วร้านที่ผลิตหมวดใหม่ไม่ได้ต้องไม่ค้างในรายชื่อร้านที่สนใจ
      const wanting = await tx.productionInterest.findMany({ where: { designId: id }, select: { shopId: true, shop: { select: { types: true } } } });
      await tx.productionInterest.deleteMany({ where: { designId: id, shopId: { in: wanting.filter((w) => !canMake(w.shop.types, input.category)).map((w) => w.shopId) } } });
      return input.files ? this.files.attach(tx, input.files, { designId: id }, user) : [];
    }));
  }
  /** เปลี่ยนได้จนกว่าจะเปิดจอง ไม่ต้องตรวจโพสต์ใหม่ เพราะไม่ได้แก้เนื้อหา */
  async setOpenDate(id: string, { opensAt }: z.infer<typeof openDateInput>, user: Me) {
    const at = opensAt ? new Date(opensAt) : null;
    if (at && (+at + DAY <= Date.now() || +at > Date.now() + 366 * DAY)) throw new BadRequestException('วันเปิดจองต้องเป็นวันนี้ถึงไม่เกิน 1 ปีข้างหน้า');
    await this.own(id, user);
    const { count } = await this.db.design.updateMany({ where: { id, designerId: user.id, moderation: { not: 'REMOVED' }, status: { in: [...EDITABLE_STATUSES] } }, data: { expectedOpenAt: at } });
    if (!count) throw new ConflictException('ผลงานนี้เปิดจองแล้ว');
  }
  /** ซ่อนจากทุกหน้า แต่เก็บข้อมูลไว้เผื่อมีรายงานหรือข้อพิพาท */
  async remove(id: string, user: Me) {
    await this.own(id, user);
    const { count } = await this.db.design.updateMany({ where: { id, designerId: user.id, moderation: { not: 'REMOVED' }, status: { in: [...EDITABLE_STATUSES] } }, data: { moderation: 'REMOVED' } });
    if (!count) throw new ConflictException('ลบไม่ได้หลังเปิดจองแล้ว');
  }
  private async own(id: string, user: Me) {
    if (!(await this.db.design.count({ where: { id, designerId: user.id, moderation: { not: 'REMOVED' } } }))) throw new NotFoundException('ไม่พบผลงานของคุณ');
  }

  async moderate(id: string, { approve, revision }: z.infer<typeof moderateInput>) {
    const { count } = await this.db.design.updateMany({ where: { id, moderation: 'PENDING', revision }, data: { moderation: approve ? 'APPROVED' : 'REJECTED' } });
    if (!count) throw new ConflictException('ผลงานนี้ตรวจไปแล้วหรือเพิ่งถูกแก้ไข โหลดหน้าใหม่แล้วตรวจอีกครั้ง');
  }

  async advance(id: string, user: Me) {
    const d = await this.visible(id);
    if (d.designerId !== user.id) throw new ForbiddenException('แก้ได้เฉพาะผลงานของคุณ');
    const next = DESIGNER_NEXT[d.status];
    if (!next) throw new ConflictException('ผลงานอยู่ในขั้นที่เลื่อนเองไม่ได้');
    const { count } = await this.db.design.updateMany({ where: { id, status: d.status, moderation: 'APPROVED' }, data: { status: next } });
    if (!count) throw new ConflictException('สถานะเปลี่ยนไปแล้ว ลองใหม่');
    return { status: next };
  }

  private async visible(id: string) {
    const d = await this.db.design.findFirst({ where: { id, moderation: 'APPROVED' } });
    if (!d) throw new NotFoundException('ไม่พบผลงานนี้');
    return d;
  }

  async like(designId: string, user: Me, on: boolean) {
    await this.visible(designId);
    if (on) await this.db.like.createMany({ data: { designId, userId: user.id }, skipDuplicates: true });
    else await this.db.like.deleteMany({ where: { designId, userId: user.id } });
  }
  async interest(designId: string, user: Me, on: boolean) {
    const d = await this.visible(designId);
    if (!on) { await this.db.interest.deleteMany({ where: { designId, userId: user.id } }); return; }
    // ยอดสนใจซื้อต้องมาจากผู้ซื้อ ร้านใช้สนใจผลิตแทน
    if (user.role === 'SHOP') throw new ForbiddenException('บัญชีร้านใช้ปุ่มสนใจผลิตหรือเสนอราคา');
    if (!canShowInterest(d.status)) throw new ConflictException('ผลงานนี้เปิดจองหรือปิดไปแล้ว');
    await this.db.interest.createMany({ data: { designId, userId: user.id }, skipDuplicates: true });
  }
  async follow(designerId: string, user: Me, on: boolean) {
    if (!on) { await this.db.follow.deleteMany({ where: { designerId, followerId: user.id } }); return; }
    if (designerId === user.id) throw new BadRequestException('ติดตามตัวเองไม่ได้');
    if (!(await this.db.user.count({ where: { id: designerId, role: 'DESIGNER' } }))) throw new NotFoundException('ไม่พบดีไซเนอร์นี้');
    await this.db.follow.createMany({ data: { designerId, followerId: user.id }, skipDuplicates: true });
  }
  async share(designId: string, channel: string) { await this.visible(designId); await this.db.share.create({ data: { designId, channel } }); }

  async comment(designId: string, text: string, user: Me) { await this.visible(designId); return this.db.comment.create({ data: { designId, authorId: user.id, text }, select: { id: true } }); }
  async deleteComment(id: string, user: Me) {
    const { count } = await this.db.comment.updateMany({ where: { id, deletedAt: null, ...(user.role === 'ADMIN' ? {} : { authorId: user.id }) }, data: { deletedAt: new Date() } });
    if (!count) throw new NotFoundException('ไม่พบความคิดเห็นของคุณ');
  }
}
