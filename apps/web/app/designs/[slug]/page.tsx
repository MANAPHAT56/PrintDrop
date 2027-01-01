import { canShowInterest, DESIGN_STATUS_LABEL, type ClipView, type DesignDetail, type ProductionView, REPORT_REASONS } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { DesignBadge, Meter, Panel, RankBadge, Stepper } from '@/components/ui';
import { Attachments } from '@/components/ui/attachments';
import { Gallery } from '@/components/ui/gallery';
import { ActionForm } from '@/components/ui/action-form';
import { FollowButton, InterestButton, LikeButton, OpenDate, ShopInterestCount } from '@/features/designs/design-card';
import { ClipStrip } from '@/features/clips/clip-strip';
import { ProductionPanel } from '@/features/production/production-panel';
import { VariantLinks } from '@/features/designs/variant-list';
import { ShareBox } from '@/features/designs/share-box';
import { QuoteForm, ShopAction } from '@/features/shops/shop-actions';
import { addComment, deleteComment, report } from '@/lib/actions';
import { api, orNull } from '@/lib/api';
import { baht, thaiDate } from '@/lib/format';

const load = cache((slug: string) => orNull(api<DesignDetail>(`/designs/${encodeURIComponent(slug)}`)));
export async function generateMetadata({ params }: PageProps<'/designs/[slug]'>): Promise<Metadata> { const d = await load((await params).slug); return d ? { title: d.name, description: d.description } : {}; }
const Reasons = () => <label>เหตุผล<select name="reason" required defaultValue=""><option value="" disabled>เลือกเหตุผล</option>{Object.entries(REPORT_REASONS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;

export default async function DesignPage({ params, searchParams }: PageProps<'/designs/[slug]'>) {
  const d = await load((await params).slug); if (!d) notFound();
  const [clips, production] = await Promise.all([api<{ items: ClipView[] }>(`/clips?designId=${d.id}`), d.mine || d.viewerShop?.files ? orNull(api<ProductionView>(`/production/${d.id}`)) : null]);
  const { variant } = await searchParams, picked = d.variants.find((v) => v.name === variant), images = picked?.imageUrl ? [picked.imageUrl, ...d.images.filter((src) => src !== picked.imageUrl)] : d.images;
  const c = d.campaign, shop = d.viewerShop, next = `/designs/${d.slug}`;
  return (
    <>
      <section className="grid items-center gap-8 py-6 md:grid-cols-2">
        <Gallery key={picked?.name} images={images} name={d.name} className="aspect-square rounded-card md:aspect-4/3" />
        <div className="grid min-w-0 gap-3"><h1>{d.name}</h1>
          <div className="flex flex-wrap items-center gap-3"><Link className="link" href={`/designers/${d.designer.id}`}>{d.designer.name}</Link><RankBadge rank={d.designer.rank} />{!d.mine && <FollowButton id={d.designer.id} following={d.following} next={next} />}</div>
          {d.status !== 'VALIDATION' && <p><DesignBadge status={d.status} /></p>}<p>{d.description}</p>{d.sizes.length > 0 && <p>ไซซ์ที่เปิดขาย: <b>{d.sizes.join(', ')}</b></p>}{d.variants.length > 0 && <VariantLinks items={d.variants} slug={d.slug} selected={picked?.name} />}<Attachments files={d.files} links={d.links} />
          {canShowInterest(d.status) && <div><OpenDate d={d} />{d.opensAt && <p className="text-sm text-gray">เป็นวันโดยประมาณ ดีไซเนอร์อาจเลื่อนได้</p>}</div>}
          {c && <div><p className="font-display text-2xl font-bold">{baht(c.priceSatang)}</p><Meter paid={c.paid} goal={c.goal} /><p><b>ชำระแล้ว {c.paid} จาก {c.goal} ชิ้น</b> · ปิดจอง {thaiDate(c.closesAt)}</p>{c.open && c.remaining !== null && <p className="text-sm">จองได้อีก {c.remaining} ชิ้น ครบแล้วปิดจองทันที</p>}<p className="text-sm text-gray">ผลิตโดย <Link className="link" href={`/shops/${c.shop.id}`}>{c.shop.name}</Link> ใช้เวลาประมาณ {c.leadDays} วันหลังปิดจอง</p></div>}
          {c?.open && d.mine ? <p className="text-sm text-gray">ผลงานของคุณกำลังเปิดจอง เจ้าของผลงานจองเองไม่ได้</p> : c?.open && c.producing ? <p className="text-sm text-gray">ร้านของคุณผลิตงานนี้ จึงจองเองไม่ได้</p> : c?.open && c.staff ? <p className="text-sm text-gray">บัญชีทีมงานจองสินค้าไม่ได้ เพราะเป็นผู้ปิดแคมเปญและอนุมัติคืนเงิน</p> : c?.open ? <><Link className="btn justify-self-start" href={`/checkout/${d.slug}${picked ? `?variant=${encodeURIComponent(picked.name)}` : ''}`}>พรีออเดอร์ {baht(c.priceSatang)}</Link><p className="text-sm text-gray">{c.paid >= c.goal ? 'ครบเป้าแล้ว ยังจองเพิ่มได้จนกว่าจะปิดจอง' : `ยอดไม่ถึง ${c.goal} ชิ้น ระบบคืนเงินที่จ่ายมาเต็มจำนวน`}</p></> : canShowInterest(d.status) && shop ? <div className="grid gap-2"><ShopInterestCount d={d} />{!shop.makes ? <p className="text-sm text-gray">ประเภทร้านของคุณรับผลิตหมวด{d.category}ไม่ได้ ถ้าร้านทำได้ แจ้งทีมงานให้เพิ่มประเภท</p> : shop.verified ? <><ShopAction d={d} shop={shop} next={next} /><p className="mt-2 text-sm text-gray">{d.status !== 'PLANNING' ? 'ดีไซเนอร์จะเห็นชื่อร้านของคุณ เสนอราคาได้เมื่อผลงานถึงขั้นหาร้านผลิต' : shop.quoted ? 'รอดีไซเนอร์เลือกร้าน' : 'เสนอราคาได้จนกว่าดีไซเนอร์จะเปิดจอง'}</p></> : <p className="text-sm text-gray">ร้านของคุณต้องผ่านการยืนยันจากทีมงานก่อน จึงจะยื่นข้อเสนอผลิตได้</p>}</div> : canShowInterest(d.status) && <><InterestButton d={d} next={next} /><p className="text-sm text-gray">สนใจซื้อไม่ใช่คำสั่งซื้อ</p></>}
          <LikeButton d={d} next={next} /></div>
      </section>
      {shop?.verified && shop.makes && !shop.quoted && d.status === 'PLANNING' && <div id="quote"><Panel title="เสนอราคาผลิต"><QuoteForm id={d.id} /></Panel></div>}
      {production && <ProductionPanel designId={d.id} v={production} />}
      {(clips.items.length > 0 || d.mine) && <Panel title="วิดีโอของผลงานนี้">{clips.items.length > 0 && <ClipStrip items={clips.items} />}{d.mine && <Link className="btn-alt mt-3" href={`/studio/videos?product=${d.id}`}>ลงวิดีโอของผลงานนี้</Link>}</Panel>}
      <Panel title="ความสนใจและยอดจอง"><dl className="grid grid-cols-2 gap-4 md:grid-cols-4">{[['ถูกใจ', d.likes], ['สนใจซื้อ', d.interests], ['แชร์', d.shares], ['จองที่จ่ายเงินแล้ว', c?.paid ?? 0]].map(([k, v]) => <div key={k}><dt className="text-sm text-gray">{k}</dt><dd className="font-display text-2xl font-bold">{v}</dd></div>)}</dl><p className="mt-3 text-sm text-gray">แต่ละยอดนับแยกกัน การผลิตดูจากยอดจองที่จ่ายเงินแล้วเท่านั้น</p></Panel>
      {c && <Panel title="ติดตามแคมเปญ"><Stepper status={d.status} /></Panel>}
      <div id="share"><Panel title="แชร์"><ShareBox id={d.id} slug={d.slug} name={d.name} designer={d.designer.name} imageUrl={d.imageUrl} line={c?.open ? `${baht(c.priceSatang)} · จองแล้ว ${c.paid}/${c.goal}` : d.status === 'VALIDATION' ? `สนใจซื้อ ${d.interests} คน` : `สถานะ: ${DESIGN_STATUS_LABEL[d.status]}`} cta={c?.open ? 'เปิดจองแล้ววันนี้' : 'เข้าไปดูผลงานนี้'} /></Panel></div>
      <div id="comments"><Panel title={`ความคิดเห็น (${d.comments})`}>
        <ul className="mb-5 divide-y divide-line">{d.commentList.map((m) => <li key={m.id} className="flex flex-wrap items-start justify-between gap-3 py-3"><p className="min-w-0 flex-1 wrap-anywhere"><b>{m.author}</b><br />{m.text}</p>{m.mine ? <ActionForm action={deleteComment} className="" fields={{ id: m.id }} tone="btn-alt text-sm" submit="ลบ" /> : <details><summary className="cursor-pointer text-sm text-bad">รายงาน</summary><ActionForm action={report} className="mt-2 grid gap-2" fields={{ commentId: m.id, next }} tone="btn-bad" submit="ส่งรายงาน"><Reasons /></ActionForm></details>}</li>)}</ul>
        <ActionForm action={addComment} fields={{ id: d.id, next }} submit="โพสต์"><label>ความคิดเห็น<input name="text" required maxLength={300} /></label></ActionForm></Panel></div>
      <details className="mt-6"><summary className="cursor-pointer text-bad">รายงานโพสต์นี้</summary><div className="panel mt-3"><ActionForm action={report} fields={{ designId: d.id, next }} tone="btn-bad" submit="ส่งรายงาน"><Reasons /><label>รายละเอียด<input name="detail" maxLength={300} /></label></ActionForm></div></details>
    </>
  );
}
