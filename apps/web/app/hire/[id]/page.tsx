import type { HireJobView, HireOfferView } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { Gallery } from '@/components/ui/gallery';
import { HireFiles } from '@/features/hire/file-panel';
import { ModerateJob } from '@/features/hire/moderate-job';
import { HireBadge, NO_PROTECTION } from '@/features/hire/parts';
import { ContactLinks } from '@/features/premium/contact-links';
import { chooseHireOffer, closeHireJob, sendHireOffer, withdrawHireOffer } from '@/lib/actions';
import { api, orNull, requireMe } from '@/lib/api';
import { baht, thaiDate, thaiDateTime } from '@/lib/format';

export const metadata: Metadata = { title: 'งานจ้างผลิต' };
const Price = ({ o, quantity }: { o: HireOfferView; quantity: number }) => <><p className="font-display text-2xl font-bold">{baht(o.totalSatang)}</p><p className="text-gray">เฉลี่ยชิ้นละ {baht(Math.round(o.totalSatang / quantity))} · ผลิตประมาณ {o.leadDays} วัน</p>{o.message && <p className="mt-2 whitespace-pre-line wrap-anywhere">{o.message}</p>}</>;

function OwnerOffers({ j }: { j: HireJobView }) {
  const chosen = j.offerList.find((o) => o.chosen), others = j.offerList.filter((o) => !o.chosen), canChoose = j.state === 'OPEN' || j.state === 'EXPIRED';
  return (
    <>
      {chosen && <Panel title={`ร้านที่เลือก: ${chosen.shop.name}`}><Price o={chosen} quantity={j.quantity} /><p className="mb-3 mt-5">ร้านเห็นช่องทางติดต่อของคุณแล้ว ช่องทางของร้าน:</p>{chosen.shop.contacts && <ContactLinks shopId={chosen.shop.id} contacts={chosen.shop.contacts} />}<p className="mt-4 text-sm text-gray">แจ้งหมายเลข HJ-{j.number} กับร้าน {NO_PROTECTION} เก็บใบเสนอราคาและหลักฐานการโอนไว้</p></Panel>}
      {(canChoose || others.length > 0) && <Panel title={chosen ? 'ราคาจากร้านอื่น' : `ราคาที่ร้านเสนอ (${others.length})`}>
        {canChoose && others.length > 0 && <p className="mb-4 text-sm text-gray">เลือกได้ร้านเดียวและเปลี่ยนไม่ได้ ดูรีวิวในหน้าร้านก่อนเลือก {NO_PROTECTION}</p>}
        {others.length ? <ul className="grid gap-4 md:grid-cols-2">{others.map((o) => <li key={o.id} className="flex flex-col gap-3 rounded-card bg-white p-5"><h3 className="wrap-anywhere">{o.shop.name}</h3><div><Price o={o} quantity={j.quantity} /></div><p className="text-sm text-gray">อัปเดต {thaiDateTime(o.updatedAt)}</p><div className="mt-auto flex flex-wrap items-start gap-3">{canChoose && <ActionForm action={chooseHireOffer} className="" fields={{ id: j.id, offerId: o.id, revision: String(o.revision) }} submit="เลือกร้านนี้" label={`เลือกร้าน ${o.shop.name}`} confirm={`เลือก ${o.shop.name} ราคา ${baht(o.totalSatang)}? ร้านจะเห็นช่องทางติดต่อของคุณ และเปลี่ยนร้านไม่ได้`} />}<Link className="btn-alt py-2.5" href={`/shops/${o.shop.id}`} aria-label={`ดูร้าน ${o.shop.name}`}>ดูร้านและรีวิว</Link></div></li>)}</ul>
          : <p className="text-gray">ยังไม่มีร้านเสนอราคา{j.state === 'EXPIRED' && ' ปิดงานนี้แล้วโพสต์ใหม่ได้'}</p>}</Panel>}
    </>
  );
}
function ShopOffer({ j }: { j: HireJobView }) {
  const own = j.offerList[0];
  if (j.state === 'CHOSEN') return <Panel title="ลูกค้าเลือกร้านคุณ">{own && <Price o={own} quantity={j.quantity} />}<p className="mt-4 wrap-anywhere">ติดต่อ {j.owner}: <b>{j.contact}</b></p><p className="mt-2 text-sm text-gray">แจ้งหมายเลข HJ-{j.number} กับลูกค้า ตกลงรายละเอียดและรับเงินกันเอง</p></Panel>;
  return (
    <Panel title={own ? 'ราคาที่ร้านคุณเสนอ' : 'เสนอราคา'}>
      {own && <div className="mb-5"><Price o={own} quantity={j.quantity} /></div>}
      {j.state === 'OPEN' ? <ActionForm key={own?.revision} action={sendHireOffer} fields={{ id: j.id, revision: String(j.revision) }} submit={own ? 'ส่งราคาใหม่' : 'ส่งราคา'}>
        <label>ราคารวมทั้งงาน (บาท)<input name="total" type="number" min="1" max="20000000" step="0.01" required defaultValue={own ? own.totalSatang / 100 : undefined} /></label><label>ระยะเวลาผลิต (วัน)<input name="leadDays" type="number" min="1" max="365" required defaultValue={own?.leadDays} /></label><label>ข้อความถึงลูกค้า (ไม่บังคับ)<textarea name="message" rows={3} maxLength={500} defaultValue={own?.message} placeholder="เช่น วัสดุที่ใช้ รวมค่าส่งหรือยัง" /></label>
        <p className="text-sm text-gray">ร้านอื่นไม่เห็นราคานี้ ช่องทางติดต่อของลูกค้าจะแสดงเมื่อลูกค้าเลือกร้านคุณ</p></ActionForm> : <p className="text-gray">ปิดรับราคาแล้ว ลูกค้ายังเลือกราคาที่เสนอไว้ได้</p>}
      {own && <div className="mt-5"><ActionForm action={withdrawHireOffer} className="" fields={{ id: j.id }} tone="btn-bad" submit="ถอนราคา" confirm="ถอนราคานี้? ลูกค้าจะเลือกร้านคุณไม่ได้" /></div>}
    </Panel>
  );
}
export default async function JobPage({ params }: PageProps<'/hire/[id]'>) {
  const id = encodeURIComponent((await params).id); await requireMe(`/hire/${id}`);
  const j = await orNull(api<HireJobView>(`/hire/jobs/${id}`)); if (!j) notFound();
  const owner = j.as === 'OWNER', row = 'grid gap-1 py-3 grid-cols-[8rem_1fr] sm:gap-4';
  return (
    <>
      <p className="pt-4"><Link className="link" href="/hire">จ้างผลิต</Link></p>
      <section className="grid items-start gap-8 py-6 md:grid-cols-2">
        <Gallery images={j.images.map((x) => `/hire/images/${x}`)} name={j.title} className="aspect-square rounded-card md:aspect-4/3" />
        <div className="grid min-w-0 gap-3"><h1 className="wrap-anywhere">{j.title}</h1><p className="flex flex-wrap items-center gap-2"><HireBadge state={j.state} /><Badge tone="info">{j.category}</Badge><span className="text-sm text-gray">HJ-{j.number}</span></p>
          {j.rejection && j.state === 'REJECTED' && <p role="status" className="rounded-field bg-bad-bg p-4 text-bad wrap-anywhere">เหตุผลจากทีมงาน: {j.rejection}</p>}
          <dl className="divide-y divide-line">
            <div className={row}><dt className="text-gray">จำนวน</dt><dd>{j.quantity.toLocaleString('en-US')} ชิ้น</dd></div>
            <div className={row}><dt className="text-gray">วันที่ต้องใช้</dt><dd>{thaiDate(j.neededBy)}</dd></div>
            <div className={row}><dt className="text-gray">งบรวม</dt><dd>{j.budgetSatang === null ? 'ไม่ได้ระบุ' : baht(j.budgetSatang)}</dd></div>
            {j.state === 'OPEN' && j.closesAt && <div className={row}><dt className="text-gray">รับราคาถึง</dt><dd>{thaiDate(j.closesAt)}</dd></div>}
            {j.as === 'ADMIN' && <div className={row}><dt className="text-gray">ผู้โพสต์</dt><dd>{j.owner}</dd></div>}
            {owner && <div className={row}><dt className="text-gray">ช่องทางติดต่อ</dt><dd className="wrap-anywhere">{j.contact}<br /><small className="text-gray">ร้านที่คุณเลือกเห็นเท่านั้น</small></dd></div>}</dl>
          <p className="whitespace-pre-line wrap-anywhere">{j.description}</p>
          {owner && j.editable && <Link className="btn-alt justify-self-start" href={`/hire/${j.id}/edit`}>แก้รายละเอียด</Link>}</div>
      </section>
      {j.as === 'ADMIN' && ['PENDING', 'OPEN', 'EXPIRED', 'CHOSEN'].includes(j.state) && <Panel title="ทีมงาน"><p className="mb-4 text-gray">{j.state === 'PENDING' ? 'ตรวจภาพ รายละเอียด และสิทธิ์ในแบบก่อนให้ร้านเห็น' : `ร้านเสนอราคาแล้ว ${j.offers} ร้าน`}</p><ModerateJob j={j} /></Panel>}
      {owner && <OwnerOffers j={j} />}
      {j.as === 'SHOP' && <ShopOffer j={j} />}
      {j.as !== 'ADMIN' && <HireFiles j={j} />}
      {owner && j.state !== 'CLOSED' && <div className="mt-6"><ActionForm action={closeHireJob} className="" fields={{ id: j.id }} tone="btn-bad" submit="ปิดงานนี้" confirm={j.state === 'CHOSEN' ? 'ปิดงานนี้? ร้านจะเปิดงานและโหลดไฟล์ไม่ได้อีก' : 'ปิดงานนี้? ร้านจะเสนอราคาไม่ได้อีก และเปิดงานเดิมคืนไม่ได้'} /></div>}
    </>
  );
}
