import { SHOP_TYPE_LABEL, SHOP_TYPES } from '@printdrop/shared';

export const typeText = (types: string[]) => types.join(' / ');
/** เลือกได้หลายประเภท API ตรวจว่าต้องมีอย่างน้อยหนึ่งแบบ */
export const TypeFields = ({ value = [], legend = 'ประเภทร้าน (เลือกได้หลายแบบ)' }: { value?: string[]; legend?: string }) => (
  <fieldset key={value.join()} className="grid gap-2"><legend className="mb-1 font-semibold">{legend}</legend>{SHOP_TYPES.map((t) => <label key={t} className="flex items-baseline gap-3 font-normal"><input type="checkbox" name="types" value={t} defaultChecked={value.includes(t)} />{SHOP_TYPE_LABEL[t]}</label>)}</fieldset>
);
