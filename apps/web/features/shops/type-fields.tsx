import { PREMIUM_SHOP, SHOP_TYPE_LABEL, SHOP_TYPES } from '@printdrop/shared';
import { premiumOn } from '@/lib/premium';

const shown = (t: string) => premiumOn || t !== PREMIUM_SHOP;
export const typeText = (types: string[]) => types.filter(shown).join(' / ') || 'ยังไม่ระบุ';
/** เลือกได้หลายประเภท API ตรวจว่าต้องมีอย่างน้อยหนึ่งแบบ */
export const TypeFields = ({ value = [], legend = 'ประเภทร้าน (เลือกได้หลายแบบ)' }: { value?: string[]; legend?: string }) => (
  <fieldset key={value.join()} className="grid gap-2"><legend className="mb-1 font-semibold">{legend}</legend>{SHOP_TYPES.filter(shown).map((t) => <label key={t} className="flex items-baseline gap-3 font-normal"><input type="checkbox" name="types" value={t} defaultChecked={value.includes(t)} />{SHOP_TYPE_LABEL[t]}</label>)}</fieldset>
);
