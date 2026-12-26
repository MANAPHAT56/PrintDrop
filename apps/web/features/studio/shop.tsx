import { type DesignCard, type DesignStatus, SHOP_NEXT, type ShopProfile } from '@printdrop/shared';
import Link from 'next/link';
import { DesignBadge, Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { advanceCampaign, quote, updateShop } from '@/lib/actions';
import { api } from '@/lib/api';

interface Job { id: string; goal: number; paid: number; design: { slug: string; name: string; status: DesignStatus } }
interface MyShop extends ShopProfile { id: string; name: string; type: string; verified: boolean }
const contacts = [['facebook', 'Facebook', 'ลิงก์หรือชื่อเพจ'], ['instagram', 'Instagram', 'ลิงก์หรือ @ชื่อบัญชี'], ['line', 'LINE', 'ลิงก์ หรือ LINE ID เช่น @ชื่อร้าน'], ['website', 'เว็บไซต์', 'เช่น example.com'], ['phone', 'เบอร์โทร', 'เช่น 081-234-5678']] as const;
export async function ShopStudio() {
  const [shop, jobs, wanted] = await Promise.all([api<MyShop>('/shops/mine'), api<Job[]>('/campaigns/mine'), api<{ items: DesignCard[] }>('/designs?status=PLANNING&sort=interests')]);
  return (
    <>
      <Panel title="งานของร้าน"><ul className="divide-y divide-line">{jobs.map((j) => { const next = SHOP_NEXT[j.design.status]; return <li key={j.id} className="flex flex-wrap items-center gap-3 py-3"><Link className="link flex-1 font-semibold" href={`/designs/${j.design.slug}`}>{j.design.name}</Link><span>จ่ายแล้ว {j.paid}/{j.goal} ชิ้น</span><DesignBadge status={j.design.status} />{next && <ActionForm action={advanceCampaign} className="" fields={{ id: j.id }} tone="btn-alt" submit={next === 'SHIPPING' ? 'เริ่มจัดส่ง' : 'ยืนยันส่งมอบ'} />}</li>; })}</ul>{!jobs.length && <p className="text-gray">ยังไม่มีงาน</p>}</Panel>
      <Panel title="ผลงานที่กำลังหาร้านผลิต">{wanted.items.map((d) => <details key={d.id} className="border-b border-line py-3"><summary className="cursor-pointer font-semibold">{d.name} <span className="font-normal text-gray">โดย {d.designer.name} · สนใจซื้อ {d.interests}</span></summary><div className="mt-4"><ActionForm action={quote} fields={{ id: d.id }} submit="ส่งใบเสนอราคา">
        <label>ต้นทุนต่อชิ้น (บาท)<input name="cost" type="number" min="1" step="0.01" required /></label><label>จำนวนขั้นต่ำ<input name="moq" type="number" min="1" required /></label><label>ระยะเวลาผลิต (วัน)<input name="leadDays" type="number" min="1" max="365" required /></label><label>เงื่อนไข<input name="terms" required maxLength={500} /></label></ActionForm></div></details>)}{!wanted.items.length && <p className="text-gray">ยังไม่มีผลงานที่หาร้านผลิต</p>}</Panel>
      <Panel title="ข้อมูลหน้าร้าน">
        <p className="mb-4 text-sm text-gray">{shop.verified ? <Link className="link" href={`/shops/${shop.id}`}>ดูหน้าร้านที่ทุกคนเห็น</Link> : 'หน้าร้านจะเปิดให้คนอื่นเห็นหลังทีมงานยืนยันร้าน'} · ชื่อร้าน ({shop.name}) และระบบพิมพ์ ({shop.type}) ต้องให้ทีมงานแก้</p>
        <ActionForm action={updateShop} submit="บันทึกข้อมูลร้าน">
          <label>รายละเอียดร้าน<textarea name="description" maxLength={1000} rows={4} defaultValue={shop.description} /></label><label>วัสดุ<input name="material" required maxLength={100} defaultValue={shop.material} /></label><label>ระยะเวลาผลิตโดยประมาณ (วัน)<input name="leadDays" type="number" min="1" max="365" required defaultValue={shop.leadDays} /></label>
          <fieldset className="grid gap-4"><legend className="mb-2 font-semibold">ช่องทางติดต่อ (เว้นว่างได้ ทุกคนมองเห็น)</legend>{contacts.map(([name, label, hint]) => <label key={name}>{label}<input name={name} type={name === 'phone' ? 'tel' : 'text'} maxLength={200} defaultValue={shop[name]} placeholder={hint} /></label>)}</fieldset>
        </ActionForm></Panel>
    </>
  );
}
