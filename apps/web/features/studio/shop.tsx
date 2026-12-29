import { doesPremium, PRODUCTION_FILE_STATUSES, type DesignCard, type DesignStatus, isProducer, SHOP_NEXT, type ShopPartner, type ShopProfile, type OptionCount } from '@printdrop/shared';
import Link from 'next/link';
import { Badge, DesignBadge, Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { ShopFields } from '@/features/shops/shop-fields';
import { typeText } from '@/features/shops/type-fields';
import { QuoteForm } from '@/features/shops/shop-actions';
import { advanceCampaign, togglePartner, updateShop } from '@/lib/actions';
import { OptionCounts } from '@/features/studio/option-counts';
import { api } from '@/lib/api';
import { premiumOn } from '@/lib/premium';

interface Job { id: string; options: OptionCount[]; goal: number; paid: number; toShip: number; shipped: number; design: { slug: string; name: string; status: DesignStatus } }
interface MyShop extends ShopProfile { id: string; name: string; types: string[]; verified: boolean }
export async function ShopStudio() {
  const shop = await api<MyShop>('/shops/mine'), producer = isProducer(shop.types);
  const [premium, jobs, partners, planning] = await Promise.all([premiumOn && shop.verified && doesPremium(shop.types) ? api<{ total: number; waiting: number }>('/premium/requests/received') : null, api<Job[]>('/campaigns/mine'), api<ShopPartner[]>('/shops/mine/partners'), api<{ items: DesignCard[] }>('/designs?status=PLANNING&sort=interests')]);
  const wanted = planning.items.filter((d) => d.viewerShop?.makes);
  return (
    <>
      {premium && <Panel title="ของพรีเมียม"><p className="mb-4 text-gray">{premium.waiting ? <b className="text-ink">มีคำขอรอตอบ {premium.waiting} รายการ</b> : 'ไม่มีคำขอรอตอบ'} ลงผลงาน ตั้งแบบฟอร์ม และตอบราคาลูกค้าได้ที่นี่</p><Link className={premium.waiting ? 'btn' : 'btn-alt'} href="/studio/premium">จัดการของพรีเมียม</Link></Panel>}
      {producer && <>
      <Panel title="งานของร้าน"><ul className="divide-y divide-line">{jobs.map((j) => { const next = SHOP_NEXT[j.design.status]; return <li key={j.id} className="flex flex-wrap items-center gap-3 py-3"><Link className="link flex-1 font-semibold" href={`/designs/${j.design.slug}`}>{j.design.name}</Link><span>จ่ายแล้ว {j.paid}/{j.goal} ชิ้น</span><DesignBadge status={j.design.status} />{(PRODUCTION_FILE_STATUSES as readonly DesignStatus[]).includes(j.design.status) && <Link className="link" href={`/designs/${j.design.slug}#production`} aria-label={`ไฟล์สำหรับผลิต ${j.design.name}`}>ไฟล์ผลิต</Link>}{['PRODUCTION', 'SHIPPING', 'COMPLETED'].includes(j.design.status) && <Link className="link" href={`/studio/jobs/${j.id}`} aria-label={`รายการจัดส่ง ${j.design.name}`}>รายการจัดส่ง ({j.shipped}/{j.toShip})</Link>}{next && <ActionForm action={advanceCampaign} className="" fields={{ id: j.id }} tone="btn-alt" submit={next === 'SHIPPING' ? 'เริ่มจัดส่ง' : 'ยืนยันส่งมอบ'} />}<OptionCounts items={j.options} /></li>; })}</ul>{!jobs.length && <p className="text-gray">ยังไม่มีงาน</p>}</Panel>
      <Panel title="ผลงานที่กำลังหาร้านผลิต">{wanted.map((d) => <details key={d.id} className="border-b border-line py-3"><summary className="cursor-pointer font-semibold">{d.name} <span className="font-normal text-gray">โดย {d.designer.name} · สนใจซื้อ {d.interests}</span> {d.viewerShop?.quoted ? <Badge tone="ok">เสนอราคาแล้ว</Badge> : d.viewerShop?.interested && <Badge tone="info">ร้านคุณสนใจ</Badge>}</summary><div className="mt-4">{d.viewerShop?.quoted ? <p className="text-gray">{d.viewerShop.files ? <>ดีไซเนอร์เปิดไฟล์ให้ทำตัวอย่างแล้ว <Link className="link" href={`/designs/${d.slug}#production`}>ดูไฟล์ผลิต</Link></> : 'เสนอราคาแล้ว รอดีไซเนอร์เลือกร้าน'}</p> : <QuoteForm id={d.id} />}</div></details>)}{!wanted.length && <p className="text-gray">ยังไม่มีผลงานที่ร้านคุณรับผลิตได้</p>}</Panel>
      <Panel title="ดีไซเนอร์ที่ร่วมงาน"><p className="mb-2 text-sm text-gray">ยืนยันแล้วชื่อร้านจะขึ้นบนโปรไฟล์ของดีไซเนอร์ ถอนได้ทุกเมื่อ</p><ul className="divide-y divide-line">{partners.map((p) => <li key={p.id} className="flex flex-wrap items-center gap-3 py-3"><Link className="link font-semibold" href={`/designers/${p.id}`}>{p.name}</Link><span className="flex-1 text-gray">ส่งสำเร็จ {p.projects} งาน</span>{p.confirmed && <Badge tone="ok">✓ ยืนยันแล้ว</Badge>}<ActionForm action={togglePartner} className="" fields={{ id: p.id, on: p.confirmed ? '1' : '0', next: '/studio' }} tone={p.confirmed ? 'link' : 'btn-alt'} submit={p.confirmed ? 'ถอนการยืนยัน' : 'ยืนยันการร่วมงาน'} label={`${p.confirmed ? 'ถอนการยืนยัน' : 'ยืนยันการร่วมงานกับ'} ${p.name}`} /></li>)}</ul>{!partners.length && <p className="text-gray">ดีไซเนอร์จะขึ้นที่นี่หลังร้านส่งมอบงานสำเร็จ</p>}</Panel>
      </>}
      <div id="shop-profile"><Panel title="ข้อมูลหน้าร้าน">
        <p className="mb-4 text-sm text-gray">{shop.verified ? <Link className="link" href={`/shops/${shop.id}`}>ดูหน้าร้านที่ทุกคนเห็น</Link> : 'หน้าร้านจะเปิดให้คนอื่นเห็นหลังทีมงานยืนยันร้าน'} · ชื่อร้าน ({shop.name}) และประเภทร้าน ({typeText(shop.types)}) ต้องให้ทีมงานแก้ ถ้าร้านรับงานแบบอื่นด้วย แจ้งทีมงานให้เพิ่มประเภทได้</p>
        <ActionForm action={updateShop} submit="บันทึกข้อมูลร้าน">
          <ShopFields shop={shop} contactNote="ช่องทางติดต่อ (เว้นว่างได้ ทุกคนมองเห็น)" />
        </ActionForm></Panel></div>
    </>
  );
}
