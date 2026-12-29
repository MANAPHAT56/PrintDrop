import type { PremiumShop, ShopDetail } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Badge, Panel } from '@/components/ui';
import { PartnerList } from '@/features/designs/partner-list';
import { ContactLinks } from '@/features/premium/contact-links';
import { PremiumCard } from '@/features/premium/premium-card';
import { premiumOn } from '@/lib/premium';
import { ShopScore } from '@/features/shops/shop-score';
import { typeText } from '@/features/shops/type-fields';
import { api, getMe, orNull } from '@/lib/api';

const load = cache((id: string) => orNull(api<ShopDetail>(`/shops/${encodeURIComponent(id)}`)));
export async function generateMetadata({ params }: PageProps<'/shops/[id]'>): Promise<Metadata> { const s = await load((await params).id); return s ? { title: s.name, description: s.description } : {}; }

/** หน้าสาธารณะ ทุกคนเห็นข้อมูลเดียวกัน เจ้าของร้านมีปุ่มแก้ไขเพิ่ม */
export default async function ShopPage({ params }: PageProps<'/shops/[id]'>) {
  const s = await load((await params).id); if (!s) notFound();
  const premium = premiumOn ? await orNull(api<PremiumShop>(`/premium/shops/${s.id}`)) : null;
  const role = (await getMe())?.role, staff = role === 'ADMIN', mine = role === 'SHOP' && (await orNull(api<{ id: string }>('/shops/mine')))?.id === s.id;
  return (
    <>
      <p className="pt-4"><Link className="link" href="/shops">ร้านผลิตทั้งหมด</Link></p>
      <section className="panel mt-4 flex flex-wrap items-center gap-5"><span aria-hidden className="grid size-20 place-items-center rounded-card bg-soft font-display text-3xl font-bold text-info">{s.name[0]}</span><div className="min-w-0 flex-1"><h1 className="wrap-anywhere">{s.name}</h1><p><Badge tone="ok">✓ ยืนยันร้านแล้ว</Badge></p><ShopScore shop={s} /></div>{mine && <Link className="btn-alt w-full sm:w-auto" href="/studio#shop-profile">แก้ไขข้อมูลร้าน</Link>}</section>
      {mine && <p className="mt-3 text-sm text-gray">นี่คือหน้าที่คนอื่นเห็น</p>}
      <Panel title="รายละเอียดร้าน">
        <p className="mb-4 whitespace-pre-line wrap-anywhere">{s.description || 'ร้านยังไม่ได้เขียนรายละเอียด'}</p>
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">{[['ประเภทร้าน', typeText(s.types)], ['วัสดุ', s.material], ['ผลิตประมาณ', `${s.leadDays} วัน`], ['งานสำเร็จ', `${s.jobs} งาน`]].map(([k, v]) => <div key={k}><dt className="text-sm text-gray">{k}</dt><dd className="font-semibold wrap-anywhere">{v}</dd></div>)}</dl>
      </Panel>
      {s.partners.length > 0 && <Panel title={`ดีไซเนอร์ที่ร่วมงาน (${s.partners.length})`}><PartnerList items={s.partners} href={(id) => `/designers/${id}/partners/${s.id}`} /></Panel>}
      {premium && (premium.posts.length > 0 || premium.template?.open) && <Panel title="ของพรีเมียม">{premium.posts.length > 0 && <ul className="grid-cards mb-5">{premium.posts.slice(0, 6).map((x) => <li key={x.id}><PremiumCard p={x} staff={staff} /></li>)}</ul>}{!mine && !staff && premium.template?.open && <Link className={premium.posts.length ? 'btn-alt' : 'btn'} href={`/premium/request/${s.id}`}>{premium.posts.length ? 'ขอราคางานแบบอื่น' : 'ขอใบเสนอราคา'}</Link>}</Panel>}
      <div id="contact"><Panel title="ช่องทางติดต่อ">
        <ContactLinks shopId={s.id} contacts={s} />
        <p className="mt-4 text-sm text-gray">การจองผลงานของดีไซเนอร์ต้องจ่ายใน PrintDrop เท่านั้น{premiumOn && ' ส่วนของพรีเมียมตกลงและจ่ายกับร้านเอง'} เงินที่โอนตรงให้ร้านไม่อยู่ในระบบคืนเงิน</p>
      </Panel></div>
      <Panel title={`รีวิวร้าน (${s.reviews})`}>{s.reviewList.length ? <ul className="divide-y divide-line">{s.reviewList.map((r) => <li key={r.id} className="py-3 wrap-anywhere"><b>{r.author}</b> <span className="text-accent" aria-hidden>★</span> {r.score}/5 <span className="text-sm text-gray">{r.design}</span><br />{r.text}</li>)}</ul> : <p className="text-gray">รีวิวจะขึ้นหลังส่งมอบงานแล้ว</p>}</Panel>
    </>
  );
}
