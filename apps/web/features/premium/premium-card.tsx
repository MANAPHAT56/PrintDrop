import type { PremiumPostView } from '@printdrop/shared';
import Link from 'next/link';
import { Gallery } from '@/components/ui/gallery';

export function PremiumCard({ p, staff }: { p: PremiumPostView; staff?: boolean }) {
  const href = `/premium/posts/${p.id}`;
  return (
    <article className="flex h-full flex-col gap-3">
      <Gallery images={p.images} name={p.title} href={href} />
      <div className="flex flex-1 flex-col gap-2 px-1">
        <h3 className="wrap-anywhere"><Link href={href}>{p.title}</Link></h3>
        <p className="text-sm text-gray"><Link href={`/shops/${p.shop.id}`}>{p.shop.name}</Link> · {p.category}</p>
        <div className="mt-auto">{staff ? <Link className="btn-alt w-full" href={href}>ตรวจผลงาน</Link> : p.mine ? <Link className="btn-alt w-full" href={`/studio/premium/posts/${p.id}`}>แก้ไขผลงาน</Link> : p.shop.accepting ? <Link className="btn w-full" href={`/premium/request/${p.shop.id}?post=${p.id}`}>ขอใบเสนอราคา</Link> : <Link className="btn-alt w-full" href={`/shops/${p.shop.id}#contact`}>ติดต่อร้าน</Link>}</div>
      </div>
    </article>
  );
}
