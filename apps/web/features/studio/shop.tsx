import { type DesignCard, type DesignStatus, SHOP_NEXT } from '@printdrop/shared';
import Link from 'next/link';
import { DesignBadge, Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { advanceCampaign, quote } from '@/lib/actions';
import { api } from '@/lib/api';

interface Job { id: string; goal: number; paid: number; design: { slug: string; name: string; status: DesignStatus } }
export async function ShopStudio() {
  const [jobs, wanted] = await Promise.all([api<Job[]>('/campaigns/mine'), api<{ items: DesignCard[] }>('/designs?status=PLANNING&sort=interests')]);
  return (
    <>
      <Panel title="งานของร้าน"><ul className="divide-y divide-line">{jobs.map((j) => { const next = SHOP_NEXT[j.design.status]; return <li key={j.id} className="flex flex-wrap items-center gap-3 py-3"><Link className="link flex-1 font-semibold" href={`/designs/${j.design.slug}`}>{j.design.name}</Link><span>จ่ายแล้ว {j.paid}/{j.goal} ชิ้น</span><DesignBadge status={j.design.status} />{next && <ActionForm action={advanceCampaign} className="" fields={{ id: j.id }} tone="btn-alt" submit={next === 'SHIPPING' ? 'เริ่มจัดส่ง' : 'ยืนยันส่งมอบ'} />}</li>; })}</ul>{!jobs.length && <p className="text-gray">ยังไม่มีงาน</p>}</Panel>
      <Panel title="ผลงานที่กำลังหาร้านผลิต">{wanted.items.map((d) => <details key={d.id} className="border-b border-line py-3"><summary className="cursor-pointer font-semibold">{d.name} <span className="font-normal text-gray">โดย {d.designer.name} · สนใจซื้อ {d.interests}</span></summary><div className="mt-4"><ActionForm action={quote} fields={{ id: d.id }} submit="ส่งใบเสนอราคา">
        <label>ต้นทุนต่อชิ้น (บาท)<input name="cost" type="number" min="1" step="0.01" required /></label><label>จำนวนขั้นต่ำ<input name="moq" type="number" min="1" required /></label><label>ระยะเวลาผลิต (วัน)<input name="leadDays" type="number" min="1" max="365" required /></label><label>เงื่อนไข<input name="terms" required maxLength={500} /></label></ActionForm></div></details>)}{!wanted.items.length && <p className="text-gray">ยังไม่มีผลงานที่หาร้านผลิต</p>}</Panel>
    </>
  );
}
