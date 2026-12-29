import { ActionForm } from '@/components/ui/action-form';
import { becomeDesigner } from '@/lib/actions';

export const BecomeDesigner = ({ name }: { name: string }) => (
  <section className="panel mt-4">
    <h1 className="mb-2">เริ่มเป็นดีไซเนอร์</h1>
    <p>โพสต์ผลงานของคุณ ดูว่ามีคนอยากได้กี่คน แล้วเปิดจองเมื่อพร้อม ใช้บัญชีเดิม คำสั่งซื้อเดิมยังอยู่ และยังซื้อของได้ตามปกติ</p>
    <ul className="my-4 list-disc pl-6 text-gray"><li>ชื่อ {name} และคำแนะนำตัวจะแสดงในหน้าโปรไฟล์สาธารณะ</li><li>ทีมงานตรวจทุกผลงานก่อนขึ้นฟีด</li><li>โพสต์ได้เฉพาะผลงานที่คุณเป็นเจ้าของสิทธิ์</li></ul>
    <ActionForm action={becomeDesigner} submit="เริ่มเป็นดีไซเนอร์"><label>แนะนำตัวสั้นๆ (ไม่บังคับ)<textarea name="bio" maxLength={300} rows={3} /></label></ActionForm>
  </section>
);
