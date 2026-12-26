import type { Metadata } from 'next';
import { api } from '@/lib/api';

export const metadata: Metadata = { title: 'ร้านผลิต' };
interface Shop { id: string; name: string; type: string; material: string; leadDays: number; average: number; reviews: number; jobs: number; rankScore: number }
const sorts = { jobs: ['ยอดนิยม', (s: Shop) => s.jobs], score: ['คะแนนสูงสุด', (s: Shop) => s.rankScore], fast: ['ผลิตเร็วสุด', (s: Shop) => -s.leadDays] } as const;
export default async function Shops({ searchParams }: PageProps<'/shops'>) {
  const v = (await searchParams).sort, sort = v === 'score' || v === 'fast' ? v : 'jobs', key = sorts[sort][1], shops = (await api<Shop[]>('/shops')).sort((a, b) => key(b) - key(a));
  return (
    <>
      <h1 className="pt-4">ร้านผลิต</h1><p className="mb-4 text-gray">คะแนนมาจากงานที่ส่งมอบแล้วเท่านั้น</p>
      <form className="mb-6 flex max-w-sm items-end gap-3"><label className="flex-1">เรียงตาม<select name="sort" defaultValue={sort}>{Object.entries(sorts).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></label><button className="btn-alt">แสดงผล</button></form>
      <div className="grid-cards">{shops.map((s) => <article key={s.id} className="panel"><h3>{s.name}</h3><p>{s.reviews ? <><span className="text-warn-solid" aria-hidden>★</span> <b>{s.average.toFixed(1)}</b> ({s.reviews} รีวิว)</> : 'ร้านใหม่ ยังไม่มีรีวิว'}</p><p className="text-sm text-gray">{s.type} · {s.material}<br />งานสำเร็จ {s.jobs} งาน · ผลิตประมาณ {s.leadDays} วัน</p></article>)}</div>
    </>
  );
}
