import type { PremiumRequestView } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { ContactLinks } from '@/features/premium/contact-links';
import { PremiumBadge } from '@/features/premium/status-badge';
import { cancelPremium, declinePremium, quotePremium } from '@/lib/actions';
import { api, orNull, requireMe } from '@/lib/api';
import { baht, thaiDate } from '@/lib/format';

export const metadata: Metadata = { title: 'คำขอใบเสนอราคา' };
export default async function RequestPage({ params }: PageProps<'/premium/requests/[id]'>) {
  const id = encodeURIComponent((await params).id); if ((await requireMe(`/premium/requests/${id}`)).role === 'ADMIN') redirect('/studio');
  const r = await orNull(api<PremiumRequestView>(`/premium/requests/${id}`)); if (!r) notFound();
  const active = r.status === 'SENT' || r.status === 'QUOTED', row = 'grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4';
  return (
    <>
      <p className="pt-4"><Link className="link" href={r.asShop ? '/studio/premium' : '/premium/requests'}>{r.asShop ? 'ของพรีเมียมของร้าน' : 'คำขอของฉัน'}</Link></p>
      <div className="mt-2 flex flex-wrap items-center gap-3"><h1>คำขอ PM-{r.number}</h1><PremiumBadge status={r.status} asShop={r.asShop} /></div>
      <p className="mt-1 text-gray">{r.asShop ? `จาก ${r.buyer}` : <>ส่งถึง <Link className="link" href={`/shops/${r.shop.id}`}>{r.shop.name}</Link></>} เมื่อ {thaiDate(r.createdAt)}</p>
      {r.repliedAt && r.status !== 'CANCELLED' && <Panel title={r.status === 'QUOTED' ? 'ราคาที่ร้านเสนอ' : 'ร้านไม่รับงานนี้'}>{r.totalSatang !== null && <><p className="font-display text-3xl font-bold">{baht(r.totalSatang)}</p><p className="text-gray">รวม {r.quantity.toLocaleString('en-US')} ชิ้น เฉลี่ยชิ้นละ {baht(Math.round(r.totalSatang / r.quantity))} · ผลิตประมาณ {r.leadDays} วัน</p></>}{r.reply && <p className="mt-3 whitespace-pre-line wrap-anywhere">{r.reply}</p>}</Panel>}
      {!r.asShop && r.status !== 'CANCELLED' && <Panel title={r.status === 'QUOTED' ? 'สนใจราคานี้ ติดต่อร้านได้เลย' : 'ติดต่อร้าน'}><ContactLinks shopId={r.shop.id} contacts={r.shop.contacts} /><p className="mt-4 text-sm text-gray">แจ้งหมายเลข PM-{r.number} กับร้าน การจ่ายเงินทำกับร้านเอง PrintDrop คืนเงินให้ไม่ได้ เก็บใบเสนอราคาและหลักฐานการโอนไว้</p></Panel>}
      <Panel title="รายละเอียดคำขอ"><dl className="divide-y divide-line">
        {r.post && <div className={row}><dt className="text-gray">อ้างอิงผลงาน</dt><dd className="wrap-anywhere"><Link className="link" href={`/premium/posts/${r.post.id}`}>{r.post.title}</Link></dd></div>}
        <div className={row}><dt className="text-gray">จำนวน</dt><dd>{r.quantity.toLocaleString('en-US')} ชิ้น</dd></div>
        {r.answers.map((a, i) => <div key={i} className={row}><dt className="text-gray wrap-anywhere">{a.label}</dt><dd className="min-w-0 whitespace-pre-line wrap-anywhere">{a.fileId ? <a className="link" href={`/attachments/${a.fileId}`} download>ดาวน์โหลด {a.value}</a> : a.type === 'DATE' ? thaiDate(a.value) : a.value}</dd></div>)}
        {r.contact && <div className={row}><dt className="text-gray">ช่องทางติดต่อกลับ</dt><dd className="wrap-anywhere">{r.contact}</dd></div>}</dl></Panel>
      {r.asShop && active && <Panel title={r.status === 'QUOTED' ? 'แก้ราคา' : 'ตอบราคา'}><ActionForm key={r.repliedAt} action={quotePremium} fields={{ id: r.id }} submit={r.status === 'QUOTED' ? 'ส่งราคาใหม่' : 'ส่งราคา'}>
        <label>ราคารวมทั้งหมด (บาท)<input name="total" type="number" min="1" max="20000000" step="0.01" required defaultValue={r.totalSatang === null ? undefined : r.totalSatang / 100} /></label><label>ระยะเวลาผลิต (วัน)<input name="leadDays" type="number" min="1" max="365" required defaultValue={r.leadDays ?? undefined} /></label><label>ข้อความถึงลูกค้า (ไม่บังคับ)<textarea name="message" rows={3} maxLength={500} defaultValue={r.reply ?? ''} placeholder="เช่น รวมค่าส่งแล้ว ราคานี้ใช้ได้ถึงวันที่..." /></label></ActionForm>
        <details className="mt-5"><summary className="cursor-pointer text-bad">ไม่รับงานนี้</summary><div className="mt-3"><ActionForm action={declinePremium} fields={{ id: r.id }} tone="btn-bad" submit="แจ้งว่าไม่รับงาน"><label>เหตุผล (ลูกค้าจะเห็นข้อความนี้)<input name="reason" required maxLength={300} /></label></ActionForm></div></details></Panel>}
      {!r.asShop && active && <div className="mt-6"><ActionForm action={cancelPremium} className="" fields={{ id: r.id }} tone="btn-bad" submit="ยกเลิกคำขอ" confirm="ยกเลิกคำขอนี้? ร้านจะตอบราคาไม่ได้อีก" /></div>}
    </>
  );
}
