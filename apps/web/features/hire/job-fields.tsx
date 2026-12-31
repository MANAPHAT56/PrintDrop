import { HIRE_CATEGORIES, HIRE_OPEN_DAYS, type HireJobView, MAX_QUANTITY } from '@printdrop/shared';
import { dateInput } from '@/lib/format';
import { HireImages } from './image-field';
import { NO_PROTECTION } from './parts';

export const JobFields = ({ value }: { value?: HireJobView }) => (
  <>
    <label>ชื่องาน<input name="title" required maxLength={60} defaultValue={value?.title} placeholder="เช่น ขาตั้งมือถือลายแมว" /></label>
    <label>หมวด<select name="category" required defaultValue={value?.category ?? ''}><option value="" disabled>เลือกหมวด</option>{HIRE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
    <label>รายละเอียด<textarea name="description" required maxLength={1000} rows={5} defaultValue={value?.description} placeholder="ขนาด วัสดุ สี งานเก็บผิว และสถานที่จัดส่ง" /></label>
    <HireImages initial={value?.images} />
    <div className="grid gap-4 sm:grid-cols-2"><label>จำนวน (ชิ้น)<input name="quantity" type="number" min="1" max={MAX_QUANTITY} required defaultValue={value?.quantity} /></label><label>วันที่ต้องใช้<input name="neededBy" type="date" required min={dateInput(new Date(Date.now() + 86_400_000).toISOString())} defaultValue={value?.neededBy} /></label></div>
    <label>งบรวมทั้งงาน (บาท ไม่บังคับ)<input name="budget" type="number" min="1" max="20000000" step="0.01" defaultValue={value?.budgetSatang ? value.budgetSatang / 100 : undefined} /></label>
    <label>ช่องทางติดต่อ (ร้านที่คุณเลือกเห็นเท่านั้น)<input name="contact" required maxLength={100} defaultValue={value?.contact ?? undefined} placeholder="เช่น LINE ID หรือเบอร์โทร" /></label>
    <label className="flex items-baseline gap-3"><input type="checkbox" name="ownsRights" required />ฉันเป็นเจ้าของแบบนี้ หรือได้รับอนุญาตให้ผลิตแล้ว</label>
    <p className="text-sm text-gray">ทีมงานตรวจก่อนร้านเห็น จากนั้นเปิดรับราคา {HIRE_OPEN_DAYS} วัน {NO_PROTECTION}</p>
  </>
);
