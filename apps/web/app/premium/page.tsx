import { doesPremium, PREMIUM_CATEGORIES, PREMIUM_TECHNIQUES, type PremiumPostView } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PremiumCard } from '@/features/premium/premium-card';
import { pageOf } from '@/features/premium/status-badge';
import { api, getMe } from '@/lib/api';

export const metadata: Metadata = { title: 'ของพรีเมียม', description: 'สั่งทำเสื้อ ของแจกงานแต่ง งานอีเวนต์ และของขวัญองค์กรกับร้านที่ผ่านการตรวจ' };
interface OpenShop { id: string; name: string; material: string; leadDays: number; minQuantity: number }
const Bar = ({ children, actions }: { children: ReactNode; actions?: ReactNode }) => <section className="panel mb-8 flex flex-wrap items-center gap-4"><p className="min-w-60 flex-1">{children}</p>{actions}</section>;

/** ส่วนบนของหน้าต่างกันตามหน้าที่ของบัญชี ผลงานด้านล่างเหมือนกันทุกคน */
async function RoleBar({ role, shop }: { role?: string; shop: { name: string; premium: boolean } | null }) {
  if (role === 'ADMIN') {
    const waiting = (await api<PremiumPostView[]>('/premium/posts/pending')).length;
    return <Bar actions={<Link className={waiting ? 'btn' : 'btn-alt'} href="/studio#premium">ไปตรวจผลงาน</Link>}><b>ผลงานรอตรวจ {waiting} รายการ</b><br /><span className="text-sm text-gray">เปิดผลงานที่ขึ้นแล้วเพื่อซ่อนพร้อมเหตุผลได้</span></Bar>;
  }
  if (shop?.premium) {
    const { waiting } = await api<{ waiting: number }>('/premium/requests/received');
    return <Bar actions={<><Link className={waiting ? 'btn' : 'btn-alt'} href="/studio/premium">{waiting ? 'ตอบคำขอ' : 'จัดการของร้าน'}</Link><Link className="btn-alt" href="/premium/requests">คำขอที่ฉันส่ง</Link></>}><b>{waiting ? `ลูกค้ารอราคาจาก ${shop.name} ${waiting} รายการ` : `${shop.name} ไม่มีคำขอรอตอบ`}</b><br /><span className="text-sm text-gray">ลงผลงานและแก้แบบฟอร์มได้ในหลังบ้าน</span></Bar>;
  }
  if (shop) return <Bar actions={<Link className="btn-alt" href="/premium/requests">คำขอที่ฉันส่ง</Link>}>{shop.name} ยังไม่ได้ลงประเภทของพรีเมียม<br /><span className="text-sm text-gray">ขอราคาจากร้านอื่นได้ตามปกติ ถ้าร้านคุณรับทำด้วย แจ้งทีมงานให้เพิ่มประเภท</span></Bar>;
  return null;
}
const Pills = ({ label, all, items, current, href }: { label: string; all: string; items: readonly string[]; current?: string; href: (v?: string) => string }) => <nav aria-label={label} className="flex flex-wrap items-center gap-2"><span className="w-20 text-sm text-gray">{label}</span>{[undefined, ...items].map((v) => <Link key={v ?? ''} href={href(v)} scroll={false} aria-current={v === current ? 'page' : undefined} className={`rounded-full px-4 py-1.5 font-semibold ${v === current ? 'bg-accent text-white' : 'bg-soft hover:brightness-97'}`}>{v ?? all}</Link>)}</nav>;

export default async function Premium({ searchParams }: PageProps<'/premium'>) {
  const q = await searchParams, category = PREMIUM_CATEGORIES.find((c) => c === q.category), technique = PREMIUM_TECHNIQUES.find((t) => t === q.technique), page = pageOf(q.page);
  const link = (f: { category?: string; technique?: string }, n = 1) => { const p = new URLSearchParams({ ...(f.category ? { category: f.category } : {}), ...(f.technique ? { technique: f.technique } : {}), ...(n > 1 ? { page: String(n) } : {}) }); return p.size ? `/premium?${p}` : '/premium'; };
  const me = await getMe(), staff = me?.role === 'ADMIN', filter = new URLSearchParams({ ...(category ? { category } : {}), ...(technique ? { technique } : {}), page: String(page) });
  const [{ items, hasMore }, open, own] = await Promise.all([api<{ items: PremiumPostView[]; hasMore: boolean }>(`/premium/posts?${filter}`), api<OpenShop[]>('/premium/shops'), me?.role === 'SHOP' ? api<{ id: string; name: string; types: string[]; verified: boolean }>('/shops/mine') : null]);
  const shops = open.filter((s) => s.id !== own?.id);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 pt-4"><div><h1>ของพรีเมียม</h1><p className="mt-1 text-gray">{staff ? 'ตรวจผลงานของร้านและดูสิ่งที่ลูกค้าเห็น' : 'เสื้อ ของแจกงานแต่ง งานอีเวนต์ และของขวัญองค์กร ขอราคาจากร้าน แล้วตกลงและจ่ายกับร้านเอง'}</p></div>
        {(me?.role === 'BUYER' || me?.role === 'DESIGNER') && <Link className="btn-alt" href="/premium/requests">คำขอของฉัน</Link>}</div>
      <RoleBar role={me?.role} shop={own && { name: own.name, premium: own.verified && doesPremium(own.types) }} />
      {shops.length > 0 && <section className="mb-10"><h2 className="mb-3">{own ? 'ร้านอื่นที่รับทำตอนนี้' : 'ร้านที่รับทำตอนนี้'}</h2><ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shops.map((s) => <li key={s.id} className="panel flex flex-col gap-1"><h3><Link href={`/shops/${s.id}`}>{s.name}</Link></h3><p className="text-sm text-gray wrap-anywhere">{s.material}<br />ขั้นต่ำ {s.minQuantity.toLocaleString('en-US')} ชิ้น · ประมาณ {s.leadDays} วัน</p><div className="mt-auto flex flex-wrap gap-2 pt-3">{staff ? <Link className="btn-alt" href={`/shops/${s.id}`} aria-label={`ดูร้าน ${s.name}`}>ดูร้าน</Link> : <><Link className={own ? 'btn-alt' : 'btn'} href={`/premium/request/${s.id}`} aria-label={`ขอใบเสนอราคาจาก ${s.name}`}>ขอใบเสนอราคา</Link><Link className="btn-alt py-2.5" href={`/shops/${s.id}#contact`} aria-label={`ติดต่อ ${s.name}`}>ติดต่อร้าน</Link></>}</div></li>)}</ul></section>}
      <h2 className="mb-3">ผลงานของร้าน</h2>
      <div className="mb-6 grid gap-3"><Pills label="หมวดหมู่" all="ทั้งหมด" items={PREMIUM_CATEGORIES} current={category} href={(v) => link({ category: v, technique })} /><Pills label="เทคนิค" all="ทุกเทคนิค" items={PREMIUM_TECHNIQUES} current={technique} href={(v) => link({ category, technique: v })} /></div>
      {items.length ? <ul className="grid-cards">{items.map((p) => <li key={p.id}><PremiumCard p={p} staff={staff} /></li>)}</ul> : <div className="panel flex flex-wrap items-center gap-4"><p className="flex-1 text-gray">ยังไม่มีผลงาน{category && `หมวด${category}`}{technique && ` เทคนิค${technique}`}</p>{(category || technique) && <Link className="btn-alt" href="/premium" scroll={false}>ล้างตัวกรอง</Link>}</div>}
      {(page > 1 || hasMore) && <nav aria-label="หน้า" className="mt-10 flex justify-center gap-4">{page > 1 && <Link className="btn-alt" href={link({ category, technique }, page - 1)}>ก่อนหน้า</Link>}{hasMore && <Link className="btn-alt" href={link({ category, technique }, page + 1)}>ถัดไป</Link>}</nav>}
    </>
  );
}
