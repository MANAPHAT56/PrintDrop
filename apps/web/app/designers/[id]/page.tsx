import type { DesignCard as Design, Rank } from '@printdrop/shared';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Panel, RankBadge } from '@/components/ui';
import { DesignCard, FollowButton } from '@/features/designs/design-card';
import { api, getMe, orNull } from '@/lib/api';

interface Profile { id: string; name: string; bio: string; rank: Rank; followers: number; following: boolean; designs: Design[]; reviews: { id: string; score: number; text: string; author: string; design: string }[] }
export default async function DesignerPage({ params }: PageProps<'/designers/[id]'>) {
  const p = await orNull(api<Profile>(`/designers/${encodeURIComponent((await params).id)}`)); if (!p) notFound();
  const mine = (await getMe())?.id === p.id, next = `/designers/${p.id}`, average = p.reviews.length ? (p.reviews.reduce((n, r) => n + r.score, 0) / p.reviews.length).toFixed(1) : null;
  return (
    <>
      <section className="panel mt-4 flex flex-wrap items-center gap-5"><span aria-hidden className="grid size-20 place-items-center rounded-full bg-soft font-display text-3xl font-bold text-info">{p.name[0]}</span><div className="flex-1"><h1>{p.name}</h1><p><RankBadge rank={p.rank} /> {p.bio}</p><p className="text-sm text-gray">ผู้ติดตาม {p.followers} · {average ? `รีวิวเฉลี่ย ${average}` : 'ยังไม่มีรีวิว'}</p></div>{mine ? <Link className="btn-alt" href="/studio">จัดการดีไซน์</Link> : <FollowButton id={p.id} following={p.following} next={next} />}</section>
      {mine && <p className="mt-3 text-sm text-gray">นี่คือหน้าที่คนอื่นเห็น ผลงานที่รอตรวจหรือไม่ผ่านดูได้ในดีไซน์ของฉัน</p>}
      <h2 className="mb-4 mt-8">ผลงาน ({p.designs.length})</h2>{p.designs.length ? <div className="grid-cards">{p.designs.map((d) => <DesignCard key={d.id} d={d} next={next} />)}</div> : <p className="panel text-gray">ยังไม่มีผลงานที่เผยแพร่</p>}
      <Panel title={`รีวิวจากผู้ซื้อ (${p.reviews.length})`}>{p.reviews.length ? <ul className="divide-y divide-line">{p.reviews.map((r) => <li key={r.id} className="py-3 wrap-anywhere"><b>{r.author}</b> <span className="text-accent" aria-hidden>★</span> {r.score}/5 <span className="text-sm text-gray">{r.design}</span><br />{r.text}</li>)}</ul> : <p className="text-gray">รีวิวจะขึ้นหลังส่งมอบงานแล้ว</p>}</Panel>
    </>
  );
}
