import type { ShopSummary as Shop } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ShopScore } from '@/features/shops/shop-score';
import { typeText } from '@/features/shops/type-fields';
import { api, getMe } from '@/lib/api';

export const metadata: Metadata = { title: 'ร้านผลิต' };
const sorts = { jobs: ['ยอดนิยม', (s: Shop) => s.jobs], score: ['คะแนนสูงสุด', (s: Shop) => s.rankScore], fast: ['ผลิตเร็วสุด', (s: Shop) => -s.leadDays] } as const;
export default async function Shops({ searchParams }: PageProps<'/shops'>) {
  const v = (await searchParams).sort, sort = v === 'score' || v === 'fast' ? v : 'jobs', key = sorts[sort][1], shops = (await api<Shop[]>('/shops')).sort((a, b) => key(b) - key(a)), role = (await getMe())?.role;
  return (
    <>
      <h1 className="pt-4">ร้านผลิต</h1><p className="mb-4 text-gray">คะแนนมาจากงานที่ส่งมอบแล้วเท่านั้น</p>
      <form className="mb-6 flex max-w-sm items-end gap-3"><label className="flex-1">เรียงตาม<select name="sort" defaultValue={sort}>{Object.entries(sorts).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></label><button className="btn-alt">แสดงผล</button></form>
      <div className="grid-cards">{shops.map((s) => <article key={s.id} className="panel"><h3><Link href={`/shops/${s.id}`}>{s.name}</Link></h3><ShopScore shop={s} /><p className="text-sm text-gray">{typeText(s.types)} · {s.material}<br />งานสำเร็จ {s.jobs} งาน · ผลิตประมาณ {s.leadDays} วัน</p><Link className="btn-alt mt-4" href={`/shops/${s.id}`} aria-label={`ดูร้าน ${s.name}`}>ดูร้าน</Link></article>)}</div>
      {(!role || role === 'BUYER') && <section className="panel mt-8 flex flex-wrap items-center gap-4"><div className="min-w-60 flex-1"><h2>เปิดร้านกับเรา</h2><p className="text-gray">รับพิมพ์ 3D หรือทำของพรีเมียม สมัครให้ทีมงานตรวจได้</p></div><Link className="btn" href="/shops/apply">สมัครเปิดร้าน</Link></section>}
    </>
  );
}
