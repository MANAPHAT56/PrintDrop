import { canShowInterest, type DesignCard as Design, type DesignStatus } from '@printdrop/shared';
import Link from 'next/link';
import { ActionForm } from '@/components/ui/action-form';
import { DesignBadge, RankBadge } from '@/components/ui';
import { Gallery } from '@/components/ui/gallery';
import { ShopAction } from '@/features/shops/shop-actions';
import { toggleFollow, toggleInterest, toggleLike } from '@/lib/actions';
import { baht, thaiDate } from '@/lib/format';

const on = (v: boolean) => (v ? '1' : '0');
export const LikeButton = ({ d, next }: { d: Design; next: string }) => <ActionForm action={toggleLike} className="" fields={{ id: d.id, on: on(d.liked), next }} pressed={d.liked} label={`ถูกใจ ${d.likes}`} tone={`whitespace-nowrap font-semibold ${d.liked ? 'text-like' : ''}`} submit={`♥ ${d.likes}`} />;
export const InterestButton = ({ d, next, tone = 'btn' }: { d: Design; next: string; tone?: string }) => <ActionForm action={toggleInterest} className="" fields={{ id: d.id, on: on(d.interested), next }} pressed={d.interested} tone={`${tone} ${d.interested ? 'border-ok bg-ok text-white' : ''}`} submit={`${d.interested ? '✓ ' : ''}สนใจซื้อ ${d.interests}`} />;
export const FollowButton = ({ id, following, next }: { id: string; following: boolean; next: string }) => <ActionForm action={toggleFollow} className="" fields={{ id, on: on(following), next }} pressed={following} tone={`rounded-full px-3 py-1 text-sm font-semibold ${following ? 'bg-soft text-ink' : 'text-info hover:bg-soft'}`} submit={following ? '✓ กำลังติดตาม' : 'ติดตาม'} />;

/** ขั้นหลังปิดจองไม่ต้องมีป้ายบนการ์ด คนที่จองติดตามได้ในคำสั่งซื้อของฉัน */
const NO_BADGE: DesignStatus[] = ['PRODUCTION', 'SHIPPING', 'COMPLETED'];
export const OpenDate = ({ d }: { d: Design }) => <p className="text-sm text-gray">{d.opensAt ? <>คาดว่าเปิดจอง <b className="text-ink">{thaiDate(d.opensAt)}</b></> : 'ยังไม่กำหนดวันเปิดจอง'}</p>;
/** ร้านกดสนใจซื้อไม่ได้ จึงไม่เห็นยอดบนปุ่ม แสดงแยกไว้ให้ใช้ตัดสินใจเสนอราคา */
export const ShopInterestCount = ({ d }: { d: Design }) => <p className="text-sm text-gray">สนใจซื้อ <b className="text-base text-info">{d.interests}</b> คน</p>;

export function DesignCard({ d, next }: { d: Design; next: string }) {
  const href = `/designs/${d.slug}`;
  return (
    <article className="flex flex-col gap-3">
      <div className="relative"><Gallery images={d.images} name={d.name} href={href} />{!NO_BADGE.includes(d.status) && <span className="pointer-events-none absolute left-4 top-4"><DesignBadge status={d.status} /></span>}</div>
      <div className="flex flex-1 flex-col gap-2 px-1">
        <h3><Link href={href}>{d.name}</Link></h3>
        <div className="flex items-center gap-2 text-sm"><Link href={`/designers/${d.designer.id}`} className="truncate text-gray">{d.designer.name}</Link><RankBadge rank={d.designer.rank} /><div className="ml-auto shrink-0">{!d.mine && <FollowButton id={d.designer.id} following={d.following} next={next} />}</div></div>
        {canShowInterest(d.status) && <OpenDate d={d} />}
        {canShowInterest(d.status) && d.viewerShop && <ShopInterestCount d={d} />}
        <div className="mt-auto flex gap-5 py-1 text-sm font-semibold"><LikeButton d={d} next={next} /><Link href={`${href}#comments`}>ความคิดเห็น {d.comments}</Link><Link href={`${href}#share`}>แชร์</Link></div>
        {d.campaign?.open && d.mine ? <Link className="btn-alt rounded-full" href={href}>ดูยอดจองของคุณ</Link> : d.campaign?.open && d.campaign.producing ? <Link className="btn-alt rounded-full" href={href}>ดูงานที่ร้านคุณผลิต</Link> : d.campaign?.open && d.campaign.staff ? <Link className="btn-alt rounded-full" href={href}>ดูยอดจอง</Link> : d.campaign?.open ? <Link className="btn rounded-full" href={`/checkout/${d.slug}`}>จอง {baht(d.campaign.priceSatang)}</Link> : canShowInterest(d.status) && d.viewerShop ? <ShopAction d={d} shop={d.viewerShop} next={next} className="w-full rounded-full" /> : canShowInterest(d.status) ? <InterestButton d={d} next={next} tone="btn w-full rounded-full" /> : <Link className="btn-alt rounded-full" href={href}>ดูผลงาน</Link>}
      </div>
    </article>
  );
}
