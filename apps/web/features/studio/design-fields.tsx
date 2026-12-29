import { type AttachedFile, CATEGORIES, needsSize, SIZES, type Variant } from '@printdrop/shared';
import { AttachmentFields } from './attachment-fields';
import { ImagePicker } from './image-picker';
import { VariantFields } from './variant-fields';

/** ช่องกรอกที่ใช้ร่วมกันระหว่างโพสต์ใหม่กับแก้ไข */
export const DesignFields = ({ value }: { value?: { name: string; category: string; description: string; images: string[]; sizes: string[]; variants: Variant[]; files: AttachedFile[]; links: string[] } }) => (
  <>
    <label>ชื่อผลงาน<input name="name" required maxLength={60} defaultValue={value?.name} /></label>
    {/* ช่องไซซ์แสดงเฉพาะเมื่อเลือกหมวดเสื้อผ้า API ตรวจว่าเลือกอย่างน้อยหนึ่งไซซ์ */}
    <div className="group grid gap-4"><label>หมวดหมู่<select name="category" required defaultValue={value?.category ?? ''}><option value="" disabled>เลือกหมวดหมู่</option>{CATEGORIES.map((c) => <option key={c} data-sized={needsSize(c) || undefined}>{c}</option>)}</select></label>
      <fieldset className="hidden gap-2 group-has-[option[data-sized]:checked]:grid"><legend className="mb-1 font-semibold">ไซซ์ที่เปิดขาย (อย่างน้อยหนึ่งไซซ์)</legend><div className="flex flex-wrap gap-2">{SIZES.map((s) => <label key={s} className="flex items-center gap-2 rounded-field border border-line bg-white px-3 py-2"><input type="checkbox" name="sizes" value={s} defaultChecked={value?.sizes.includes(s)} />{s}</label>)}</div><p className="text-sm text-gray">ทุกไซซ์ราคาเดียวกัน แนบตารางไซซ์เป็นไฟล์ด้านล่างได้</p></fieldset></div>
    <label>รายละเอียด วัสดุ และขนาด<textarea name="description" required maxLength={500} rows={3} defaultValue={value?.description} /></label>
    <AttachmentFields files={value?.files} links={value?.links} />
    <ImagePicker initial={value?.images} />
    <VariantFields initial={value?.variants} />
    <label className="flex items-baseline gap-3"><input type="checkbox" name="ownsRights" required />ฉันเป็นเจ้าของสิทธิ์ในผลงานนี้</label>
  </>
);
