import { type AttachedFile, CATEGORIES } from '@printdrop/shared';
import { AttachmentFields } from './attachment-fields';
import { ImagePicker } from './image-picker';

/** ช่องกรอกที่ใช้ร่วมกันระหว่างโพสต์ใหม่กับแก้ไข */
export const DesignFields = ({ value }: { value?: { name: string; category: string; description: string; images: string[]; files: AttachedFile[]; links: string[] } }) => (
  <>
    <label>ชื่อผลงาน<input name="name" required maxLength={60} defaultValue={value?.name} /></label>
    <label>หมวดหมู่<select name="category" required defaultValue={value?.category ?? ''}><option value="" disabled>เลือกหมวดหมู่</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
    <label>รายละเอียด วัสดุ และขนาด<textarea name="description" required maxLength={500} rows={3} defaultValue={value?.description} /></label>
    <AttachmentFields files={value?.files} links={value?.links} />
    <ImagePicker initial={value?.images} />
    <label className="flex items-baseline gap-3"><input type="checkbox" name="ownsRights" required />ฉันเป็นเจ้าของสิทธิ์ในผลงานนี้</label>
  </>
);
