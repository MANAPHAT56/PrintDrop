import type { ShopApplication } from '@printdrop/shared';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Badge } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { ShopFields } from '@/features/shops/shop-fields';
import { TypeFields } from '@/features/shops/type-fields';
import { applyShop } from '@/lib/actions';
import { api, orNull, requireMe } from '@/lib/api';
import { hireOn } from '@/lib/hire';
import { premiumOn } from '@/lib/premium';
import { thaiDate } from '@/lib/format';

export const metadata: Metadata = { title: 'เปิดร้านกับเรา' };
export default async function ApplyShop() {
  const { role } = await requireMe('/shops/apply');
  if (role === 'SHOP' || role === 'ADMIN') redirect('/studio');
  if (role === 'DESIGNER') return <section className="panel mt-4"><h1 className="mb-2">เปิดร้านกับเรา</h1><p>บัญชีดีไซเนอร์เปิดร้านในบัญชีเดียวกันไม่ได้ ใช้บัญชีผู้ซื้ออีกบัญชีเพื่อสมัครเปิดร้าน</p></section>;
  const a = await orNull(api<ShopApplication>('/shops/application'));
  return (
    <section className="panel mt-4">
      <h1 className="mb-2">เปิดร้านกับเรา</h1>
      <p>รับผลิตงานพิมพ์ 3D หรือเสื้อผ้าที่มียอดจองจ่ายแล้ว{premiumOn && ' หรือรับคำขอทำของพรีเมียม'} มีหน้าร้านของตัวเอง</p>
      <ul className="my-4 list-disc pl-6 text-gray"><li>ทีมงานตรวจร้านก่อนเปิด ระหว่างนี้คุณยังซื้อของได้ตามปกติ</li><li>อนุมัติแล้วบัญชีนี้จะเปลี่ยนเป็นบัญชีร้าน กดสนใจซื้อและโพสต์ผลงานไม่ได้ แต่ยังสั่งจองของร้านอื่นได้</li><li>ร้านรับผลิตงานของดีไซเนอร์ได้ตามประเภทที่เลือก{premiumOn && ' ส่วนร้านที่เลือกของพรีเมียมลงผลงานและรับคำขอใบเสนอราคาได้'}</li><li>ชื่อร้านและประเภทร้านแก้เองไม่ได้หลังอนุมัติ ให้ทีมงานแก้ให้</li></ul>
      {a && <div className="mb-5 rounded-field bg-white p-4 wrap-anywhere" role="status">{a.rejection ? <><Badge tone="bad">ไม่ผ่านการตรวจ</Badge><p className="mt-2"><b>เหตุผล:</b> {a.rejection}</p><p className="text-sm text-gray">แก้ข้อมูลแล้วส่งใหม่ได้</p></> : <><Badge tone="warn">รอทีมงานตรวจ</Badge><p className="mt-2 text-sm text-gray">ส่งเมื่อ {thaiDate(a.submittedAt)} ถ้าแก้ข้อมูล ให้ส่งใบสมัครใหม่อีกครั้ง</p></>}</div>}
      <ActionForm action={applyShop} submit={a ? 'ส่งใบสมัครใหม่' : 'ส่งใบสมัคร'}>
        <label>ชื่อร้าน<input name="name" required maxLength={60} defaultValue={a?.name} /></label>
        <TypeFields value={a?.types} />
        <ShopFields shop={a} contactNote="ช่องทางติดต่อ (อย่างน้อยหนึ่งช่อง ทุกคนมองเห็นหลังเปิดร้าน)" />
        <label className="flex items-baseline gap-3"><input type="checkbox" name="agreed" required />ยอมรับว่าจะไม่ผลิตหรือขายผลงานของดีไซเนอร์นอกระบบ และรับจองกับรับเงินของผลงานเหล่านั้นผ่าน PrintDrop เท่านั้น{hireOn && ' ยกเว้นงานที่เจ้าของโพสต์เองในแถบจ้างผลิต'}</label>
      </ActionForm>
    </section>
  );
}
