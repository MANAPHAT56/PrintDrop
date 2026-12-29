import type { DesignCard as Design } from '@printdrop/shared';
import Link from 'next/link';
import { Drip, DripShape } from '@/components/ui/drip';
import { DesignCard } from '@/features/designs/design-card';
import { FeedFilters } from '@/features/designs/feed-filters';
import { api, orNull, requireMe } from '@/lib/api';

export default async function Feed({ searchParams }: PageProps<'/'>) {
  const sp = await searchParams, q = new URLSearchParams();
  for (const k of ['category', 'status', 'following', 'sort', 'page']) if (typeof sp[k] === 'string' && sp[k]) q.set(k, sp[k]);
  const following = q.has('following'); if (following) await requireMe(`/?${q}`);
  // ฟีดที่ติดตามเรียงโพสต์ใหม่ก่อน ฟีดแนะนำเรียงตามกระแส
  const defaultSort = following ? 'latest' : 'trending', sort = q.get('sort') ?? defaultSort, category = q.get('category') ?? '', status = q.get('status') ?? '';
  const data = (await orNull(api<{ items: Design[]; hasMore: boolean }>(`/designs?${new URLSearchParams([...q].filter(([k]) => k !== 'sort').concat([['sort', sort]]))}`))) ?? { items: [], hasMore: false }, page = Number(q.get('page') ?? 1), next = `/?${q}`;
  const pageLink = (n: number) => { const p = new URLSearchParams(q); p.set('page', String(n)); return `/?${p}`; };
  const tab = (on: boolean) => { const p = new URLSearchParams(q); p.delete('page'); p.delete('following'); if (on) p.set('following', '1'); return p.size ? `/?${p}` : '/'; };
  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-6 py-8"><div className="max-w-2xl flex-1 basis-80"><h1>จองก่อน ผลิตจริง เมื่อคนอยากได้มากพอ</h1><p className="mt-2 text-gray">ฟิกเกอร์และของสะสมพิมพ์ 3D จากดีไซเนอร์อิสระ ถ้ายอดไม่ถึงเป้า คุณได้เงินคืน</p></div>
        <svg aria-hidden viewBox="0 0 150 116" className="hidden w-44 text-accent md:block"><g className="fill-soft"><rect x="33" y="78" width="84" height="10" rx="5" /><rect x="20" y="91" width="110" height="10" rx="5" /><rect x="6" y="104" width="138" height="10" rx="5" /></g><g transform="translate(41 0) scale(1.42)"><g className="drip-land"><DripShape mood="happy" /></g></g></svg></section>
      <nav className="mb-5 flex gap-6 border-b border-line" aria-label="เลือกฟีด">{([[false, 'แนะนำ'], [true, 'กำลังติดตาม']] as const).map(([on, label]) => <Link key={label} href={tab(on)} scroll={false} aria-current={on === following ? 'page' : undefined} className={`-mb-px border-b-3 px-1 py-2.5 font-display text-lg font-bold ${on === following ? 'border-accent text-ink' : 'border-transparent text-gray hover:text-ink'}`}>{label}</Link>)}</nav>
      <FeedFilters following={following} category={category} status={status} sort={sort} defaultSort={defaultSort} />
      {data.items.length ? <div className="grid-cards">{data.items.map((d) => <DesignCard key={d.id} d={d} next={next} />)}</div> : <div className="panel flex flex-wrap items-center gap-4"><Drip mood="sleepy" className="w-12 shrink-0 text-accent" />{category || status ? <><p className="flex-1">ไม่มีผลงานตามตัวกรองนี้</p><Link className="btn-alt" href={following ? '/?following=1' : '/'} scroll={false}>ล้างตัวกรอง</Link></> : following ? <><p className="flex-1">ยังไม่มีผลงานจากดีไซเนอร์ที่คุณติดตาม กดติดตามจากโพสต์หรือโปรไฟล์ได้เลย</p><Link className="btn" href="/" scroll={false}>ดูฟีดแนะนำ</Link></> : <p>ยังไม่มีผลงาน</p>}</div>}
      <nav className="mt-8 flex justify-center gap-4" aria-label="เปลี่ยนหน้า">{page > 1 && <Link className="btn-alt" href={pageLink(page - 1)}>ก่อนหน้า</Link>}{data.hasMore && <Link className="btn-alt" href={pageLink(page + 1)}>ถัดไป</Link>}</nav>
    </>
  );
}
