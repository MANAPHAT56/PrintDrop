import { PREMIUM_CATEGORIES, PREMIUM_TECHNIQUES, type PremiumPostView } from '@printdrop/shared';
import { AttachmentFields } from '@/features/studio/attachment-fields';
import { ImagePicker } from '@/features/studio/image-picker';

export const PremiumPostFields = ({ value }: { value?: PremiumPostView }) => (
  <>
    <label>ชื่อผลงาน<input name="title" required maxLength={60} defaultValue={value?.title} /></label>
    <label>หมวดหมู่<select name="category" required defaultValue={value?.category ?? ''}><option value="" disabled>เลือกหมวดหมู่</option>{PREMIUM_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
    <label>เทคนิค<select name="technique" required defaultValue={value?.technique ?? ''}><option value="" disabled>เลือกเทคนิค</option>{PREMIUM_TECHNIQUES.map((t) => <option key={t}>{t}</option>)}</select></label>
    <label>รายละเอียด วัสดุ และราคาเริ่มต้น<textarea name="description" required maxLength={500} rows={3} defaultValue={value?.description} /></label>
    <AttachmentFields files={value?.files} links={value?.links} />
    <ImagePicker initial={value?.images} label="ภาพผลงาน" />
    <label className="flex items-baseline gap-3"><input type="checkbox" name="ownsRights" required />ร้านเป็นผู้ผลิตงานในภาพ และเจ้าของโลโก้อนุญาตให้แสดง</label>
  </>
);
