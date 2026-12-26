import { CATEGORIES } from '@printdrop/shared';

/** ช่องกรอกที่ใช้ร่วมกันระหว่างโพสต์ใหม่กับแก้ไข */
export const DesignFields = ({ value }: { value?: { name: string; category: string; description: string } }) => (
  <>
    <label>ชื่อผลงาน<input name="name" required maxLength={60} defaultValue={value?.name} /></label>
    <label>หมวดหมู่<select name="category" required defaultValue={value?.category ?? ''}><option value="" disabled>เลือกหมวดหมู่</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
    <label>รายละเอียด วัสดุ และขนาด<textarea name="description" required maxLength={500} rows={3} defaultValue={value?.description} /></label>
    <label>{value ? 'เปลี่ยนภาพ (ไม่เลือก = ใช้ภาพเดิม)' : 'ภาพดีไซน์ (PNG, JPG, WebP ไม่เกิน 5 MB)'}<input name="image" type="file" accept="image/png,image/jpeg,image/webp" required={!value} /></label>
    <label className="flex items-baseline gap-3"><input type="checkbox" name="ownsRights" required />ฉันเป็นเจ้าของสิทธิ์ในผลงานนี้</label>
  </>
);
