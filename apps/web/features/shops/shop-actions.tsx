import { canShowProductionInterest, type DesignCard } from '@printdrop/shared';
import Link from 'next/link';
import { ActionForm } from '@/components/ui/action-form';
import { quote, toggleProduction } from '@/lib/actions';

type Viewer = NonNullable<DesignCard['viewerShop']>;
const tone = 'btn border-ink bg-ink text-white';
/** ปุ่มก่อนเปิดจองที่บัญชีร้านเห็นแทน "สนใจซื้อ" */
export function ShopAction({ d, shop, next, className = '' }: { d: DesignCard; shop: Viewer; next: string; className?: string }) {
  const href = `/designs/${d.slug}`;
  if (!shop.verified || !shop.prints) return <Link className={`btn-alt ${className}`} href={href}>ดูผลงาน</Link>;
  if (canShowProductionInterest(d.status)) return <ActionForm action={toggleProduction} className="" fields={{ id: d.id, on: shop.interested ? '1' : '0', next }} pressed={shop.interested} tone={`${shop.interested ? 'btn border-ok bg-ok text-white' : tone} ${className}`} submit={shop.interested ? '✓ สนใจผลิต' : 'สนใจผลิต'} />;
  return shop.quoted ? <Link className={`btn-alt ${className}`} href={href}>✓ เสนอราคาแล้ว</Link> : <Link className={`${tone} ${className}`} href={`${href}#quote`}>เสนอราคา</Link>;
}
export const QuoteForm = ({ id }: { id: string }) => (
  <ActionForm action={quote} fields={{ id }} submit="ส่งใบเสนอราคา">
    <label>ต้นทุนต่อชิ้น (บาท)<input name="cost" type="number" min="1" step="0.01" required /></label><label>จำนวนขั้นต่ำ<input name="moq" type="number" min="1" required /></label><label>ระยะเวลาผลิต (วัน)<input name="leadDays" type="number" min="1" max="365" required /></label><label>เงื่อนไข<input name="terms" required maxLength={500} /></label>
  </ActionForm>
);
