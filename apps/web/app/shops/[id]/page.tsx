import type { ShopDetail } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Badge, Panel } from '@/components/ui';
import { PartnerList } from '@/features/designs/partner-list';
import { ShopScore } from '@/features/shops/shop-score';
import { api, getMe, orNull } from '@/lib/api';

const load = cache((id: string) => orNull(api<ShopDetail>(`/shops/${encodeURIComponent(id)}`)));
export async function generateMetadata({ params }: PageProps<'/shops/[id]'>): Promise<Metadata> { const s = await load((await params).id); return s ? { title: s.name, description: s.description } : {}; }

/** หน้าสาธารณะ ทุกคนเห็นข้อมูลเดียวกัน เจ้าของร้านมีปุ่มแก้ไขเพิ่ม */
export default async function ShopPage({ params }: PageProps<'/shops/[id]'>) {
  const s = await load((await params).id); if (!s) notFound();
  const mine = (await getMe())?.role === 'SHOP' && (await orNull(api<{ id: string }>('/shops/mine')))?.id === s.id;
  const links = ([['Facebook', s.facebook], ['Instagram', s.instagram], ['LINE', s.line], ['เว็บไซต์', s.website]] as const).filter(([, url]) => url);
  return (
    <>
      <p className="pt-4"><Link className="link" href="/shops">ร้านผลิตทั้งหมด</Link></p>
      <section className="panel mt-4 flex flex-wrap items-center gap-5"><span aria-hidden className="grid size-20 place-items-center rounded-card bg-soft font-display text-3xl font-bold text-info">{s.name[0]}</span><div className="min-w-0 flex-1"><h1 className="wrap-anywhere">{s.name}</h1><p><Badge tone="ok">✓ ยืนยันร้านแล้ว</Badge></p><ShopScore shop={s} /></div>{mine && <Link className="btn-alt w-full sm:w-auto" href="/studio#shop-profile">แก้ไขข้อมูลร้าน</Link>}</section>
      {mine && <p className="mt-3 text-sm text-gray">นี่คือหน้าที่คนอื่นเห็น</p>}
      <Panel title="รายละเอียดร้าน">
        <p className="mb-4 whitespace-pre-line wrap-anywhere">{s.description || 'ร้านยังไม่ได้เขียนรายละเอียด'}</p>
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">{[['ระบบพิมพ์', s.type], ['วัสดุ', s.material], ['ผลิตประมาณ', `${s.leadDays} วัน`], ['งานสำเร็จ', `${s.jobs} งาน`]].map(([k, v]) => <div key={k}><dt className="text-sm text-gray">{k}</dt><dd className="font-semibold wrap-anywhere">{v}</dd></div>)}</dl>
      </Panel>
      {s.partners.length > 0 && <Panel title={`ดีไซเนอร์ที่ร่วมงาน (${s.partners.length})`}><PartnerList items={s.partners} href={(id) => `/designers/${id}/partners/${s.id}`} /></Panel>}
      <Panel title="ช่องทางติดต่อ">
        {links.length || s.phone ? <div className="flex flex-wrap gap-3">{links.map(([label, url]) => <a key={label} className="btn-alt" href={url} target="_blank" rel="noopener noreferrer nofollow ugc">{label}</a>)}{s.phone && <a className="btn-alt" href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>โทร {s.phone}</a>}</div> : <p className="text-gray">ร้านยังไม่ได้ใส่ช่องทางติดต่อ</p>}
        <p className="mt-4 text-sm text-gray">ใช้สอบถามข้อมูลเท่านั้น การจองและชำระเงินต้องทำใน PrintDrop รายการที่โอนตรงให้ร้านจะไม่อยู่ในระบบคืนเงิน</p>
      </Panel>
      <Panel title={`รีวิวร้าน (${s.reviews})`}>{s.reviewList.length ? <ul className="divide-y divide-line">{s.reviewList.map((r) => <li key={r.id} className="py-3 wrap-anywhere"><b>{r.author}</b> <span className="text-accent" aria-hidden>★</span> {r.score}/5 <span className="text-sm text-gray">{r.design}</span><br />{r.text}</li>)}</ul> : <p className="text-gray">รีวิวจะขึ้นหลังส่งมอบงานแล้ว</p>}</Panel>
    </>
  );
}
