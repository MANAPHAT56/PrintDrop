import { CATEGORIES, DESIGN_STATUS_LABEL, DESIGN_STATUSES, type DesignCard as Design } from '@printdrop/shared';
import Link from 'next/link';
import { DesignCard } from '@/features/designs/design-card';
import { api, getMe, orNull, requireMe } from '@/lib/api';

const SORTS = { trending: 'กำลังมาแรง', likes: 'ยอดนิยม', interests: 'สนใจซื้อมากสุด', latest: 'ล่าสุด' };
export default async function Feed({ searchParams }: PageProps<'/'>) {
  const sp = await searchParams, q = new URLSearchParams();
  for (const k of ['category', 'status', 'following', 'sort', 'page']) if (typeof sp[k] === 'string' && sp[k]) q.set(k, sp[k]);
  const me = q.has('following') ? await requireMe(`/?${q}`) : await getMe();
  const data = (await orNull(api<{ items: Design[]; hasMore: boolean }>(`/designs?${q}`))) ?? { items: [], hasMore: false }, page = Number(q.get('page') ?? 1), next = `/?${q}`;
  const pageLink = (n: number) => { const p = new URLSearchParams(q); p.set('page', String(n)); return `/?${p}`; };
  return (
    <>
      <section className="py-8"><h1>จองก่อน ผลิตจริง เมื่อคนอยากได้มากพอ</h1><p className="mt-2 text-gray">ฟิกเกอร์และของสะสมพิมพ์ 3D จากดีไซเนอร์อิสระ ถ้ายอดไม่ถึงเป้า คุณได้เงินคืน</p></section>
      <form key={next} className="mb-6 flex flex-wrap items-end gap-3 [&_label]:min-w-36 [&_label]:flex-1">
        <label>หมวดหมู่<select name="category" defaultValue={q.get('category') ?? ''}><option value="">ทั้งหมด</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>สถานะ<select name="status" defaultValue={q.get('status') ?? ''}><option value="">ทุกสถานะ</option>{DESIGN_STATUSES.map((s) => <option key={s} value={s}>{DESIGN_STATUS_LABEL[s]}</option>)}</select></label>
        <label>เรียงตาม<select name="sort" defaultValue={q.get('sort') ?? 'trending'}>{Object.entries(SORTS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
        {me && <label className="flex items-center gap-2 py-2.5"><input type="checkbox" name="following" value="1" defaultChecked={q.has('following')} />เฉพาะที่ติดตาม</label>}
        <button className="btn-alt">แสดงผล</button>
      </form>
      {data.items.length ? <div className="grid-cards">{data.items.map((d) => <DesignCard key={d.id} d={d} next={next} />)}</div> : <p className="panel">{q.has('following') ? <>ไม่มีผลงานจากดีไซเนอร์ที่คุณติดตามตามตัวกรองนี้ <Link className="link" href="/">ดูผลงานทั้งหมด</Link></> : 'ไม่มีผลงานตามตัวกรองนี้'}</p>}
      <nav className="mt-8 flex justify-center gap-4" aria-label="เปลี่ยนหน้า">{page > 1 && <Link className="btn-alt" href={pageLink(page - 1)}>ก่อนหน้า</Link>}{data.hasMore && <Link className="btn-alt" href={pageLink(page + 1)}>ถัดไป</Link>}</nav>
    </>
  );
}
