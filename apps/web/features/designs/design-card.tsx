import { canShowInterest, type DesignCard as Design } from '@printdrop/shared';
import Link from 'next/link';
import { ActionForm } from '@/components/ui/action-form';
import { DesignBadge, RankBadge } from '@/components/ui';
import { ShopAction } from '@/features/shops/shop-actions';
import { toggleFollow, toggleInterest, toggleLike } from '@/lib/actions';
import { baht } from '@/lib/format';

const on = (v: boolean) => (v ? '1' : '0');
export const LikeButton = ({ d, next }: { d: Design; next: string }) => <ActionForm action={toggleLike} className="" fields={{ id: d.id, on: on(d.liked), next }} pressed={d.liked} label={`ถูกใจ ${d.likes}`} tone={`font-semibold ${d.liked ? 'text-like' : ''}`} submit={`♥ ${d.likes}`} />;
export const InterestButton = ({ d, next, tone = 'btn' }: { d: Design; next: string; tone?: string }) => <ActionForm action={toggleInterest} className="" fields={{ id: d.id, on: on(d.interested), next }} pressed={d.interested} tone={`${tone} ${d.interested ? 'border-ok bg-ok' : ''}`} submit={`${d.interested ? '✓ ' : ''}สนใจซื้อ ${d.interests}`} />;
export const FollowButton = ({ id, following, next }: { id: string; following: boolean; next: string }) => <ActionForm action={toggleFollow} className="" fields={{ id, on: on(following), next }} pressed={following} tone={`btn-alt text-sm ${following ? 'bg-ink text-white hover:bg-ink' : ''}`} submit={following ? 'กำลังติดตาม' : 'ติดตาม'} />;

export function DesignCard({ d, next }: { d: Design; next: string }) {
  const href = `/designs/${d.slug}`;
  return (
    <article className="flex flex-col overflow-hidden rounded-l bg-white">
      <header className="flex items-center gap-3 px-4 py-3"><div className="min-w-0 flex-1"><Link href={`/designers/${d.designer.id}`} className="block truncate font-semibold">{d.designer.name}</Link><RankBadge rank={d.designer.rank} /></div>{!d.mine && <FollowButton id={d.designer.id} following={d.following} next={next} />}</header>
      <Link href={href}><img src={d.imageUrl} alt={d.name} className="aspect-4/3 w-full bg-line object-cover" loading="lazy" /></Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3><Link href={href}>{d.name}</Link></h3><p className="text-sm text-gray"><DesignBadge status={d.status} /> {d.category}</p>
        <div className="mt-auto flex gap-5 py-1 text-sm font-semibold"><LikeButton d={d} next={next} /><Link href={`${href}#comments`}>ความคิดเห็น {d.comments}</Link><Link href={`${href}#share`}>แชร์</Link></div>
        {d.campaign?.open && d.mine ? <Link className="btn-alt rounded-full" href={href}>ดูยอดจองของคุณ</Link> : d.campaign?.open && d.campaign.producing ? <Link className="btn-alt rounded-full" href={href}>ดูงานที่ร้านคุณผลิต</Link> : d.campaign?.open ? <Link className="btn rounded-full" href={`/checkout/${d.slug}`}>จอง {baht(d.campaign.priceSatang)}</Link> : canShowInterest(d.status) && d.viewerShop ? <ShopAction d={d} shop={d.viewerShop} next={next} className="w-full rounded-full" /> : canShowInterest(d.status) ? <InterestButton d={d} next={next} tone="btn w-full rounded-full" /> : <Link className="btn-alt rounded-full" href={href}>ดูผลงาน</Link>}
      </div>
    </article>
  );
}
