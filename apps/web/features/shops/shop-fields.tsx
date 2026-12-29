import type { ShopProfile } from '@printdrop/shared';

const contacts = [['facebook', 'Facebook', 'ลิงก์หรือชื่อเพจ'], ['instagram', 'Instagram', 'ลิงก์หรือ @ชื่อบัญชี'], ['line', 'LINE', 'ลิงก์ หรือ LINE ID เช่น @ชื่อร้าน'], ['website', 'เว็บไซต์', 'เช่น example.com'], ['phone', 'เบอร์โทร', 'เช่น 081-234-5678']] as const;
/** ช่องข้อมูลร้านที่ใบสมัครและหน้าแก้ไขร้านใช้ร่วมกัน */
export const ShopFields = ({ shop, contactNote }: { shop?: ShopProfile | null; contactNote: string }) => (
  <>
    <label>รายละเอียดร้าน<textarea name="description" maxLength={1000} rows={4} defaultValue={shop?.description} /></label><label>วัสดุ<input name="material" required maxLength={100} defaultValue={shop?.material} /></label><label>ระยะเวลาผลิตโดยประมาณ (วัน)<input name="leadDays" type="number" min="1" max="365" required defaultValue={shop?.leadDays} /></label>
    <fieldset className="grid gap-4"><legend className="mb-2 font-semibold">{contactNote}</legend>{contacts.map(([name, label, hint]) => <label key={name}>{label}<input name={name} type={name === 'phone' ? 'tel' : 'text'} maxLength={200} defaultValue={shop?.[name]} placeholder={hint} /></label>)}</fieldset>
  </>
);
