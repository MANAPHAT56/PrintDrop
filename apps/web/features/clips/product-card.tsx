import { canShowInterest, type DesignCard } from '@printdrop/shared';
import Link from 'next/link';
import { baht, thaiDate } from '@/lib/format';

/** สินค้าที่ผูกกับวิดีโอ กดไปจองสินค้าตัวเดียวกับในฟีด */
export function ProductCard({ d }: { d: DesignCard }) {
  const c = d.campaign, href = `/designs/${d.slug}`, canBook = c?.open && !d.mine && !c.producing && !c.staff;
  return (
    <div className="flex items-center gap-3 rounded-field bg-white p-2 text-ink">
      <img src={d.imageUrl} alt="" className="size-12 shrink-0 rounded-field bg-line object-cover" />
      <Link href={href} className="min-w-0 flex-1 leading-snug"><b className="block truncate">{d.name}</b><small className="block truncate text-gray">{c?.open ? `จองแล้ว ${c.paid}/${c.goal} ชิ้น` : canShowInterest(d.status) ? (d.opensAt ? `คาดว่าเปิดจอง ${thaiDate(d.opensAt)}` : 'ยังไม่เปิดจอง') : 'ปิดจองแล้ว'}</small></Link>
      <Link href={canBook ? `/checkout/${d.slug}` : href} className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white">{canBook ? `จอง ${baht(c.priceSatang)}` : 'ดูสินค้า'}</Link>
    </div>
  );
}
