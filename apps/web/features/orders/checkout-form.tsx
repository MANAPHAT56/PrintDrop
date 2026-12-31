'use client';
import { DEPOSIT_ENABLED, DEPOSIT_PERCENT, orderAmount, type PayMethod, paymentFee, type Variant } from '@printdrop/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ActionForm } from '@/components/ui/action-form';
import { createOrder } from '@/lib/actions';
import { baht } from '@/lib/format';

const radio = 'flex items-center gap-3 rounded-field border border-line p-3';
export function CheckoutForm({ campaignId, priceSatang, remaining, sizes, variants, variant }: { campaignId: string; priceSatang: number; remaining: number | null; sizes: string[]; variants: Variant[]; variant?: string }) {
  const [quantity, setQuantity] = useState(1), [mode, setMode] = useState<'FULL' | 'DEPOSIT'>('FULL'), [method, setMethod] = useState<PayMethod>('PROMPTPAY'), router = useRouter();
  const amount = orderAmount(priceSatang, quantity, mode), fee = paymentFee(amount, method);
  return (
    <ActionForm action={createOrder} fields={DEPOSIT_ENABLED ? { campaignId } : { campaignId, payMode: 'FULL' }} submit={`ไปชำระเงิน ${baht(amount)}`}>
      {variants.length > 0 && <fieldset className="grid gap-2"><legend className="mb-1 font-semibold">รูปแบบ</legend><div className="flex flex-wrap gap-2">{variants.map((v) => <label key={v.name} className={`${radio} has-checked:border-accent has-checked:bg-soft`}><input type="radio" name="variant" value={v.name} required defaultChecked={v.name === variant} onChange={() => router.replace(`?variant=${encodeURIComponent(v.name)}`, { scroll: false })} />{v.imageUrl && <img src={v.imageUrl} alt="" className="size-14 rounded-field bg-line object-cover" />}{v.name}</label>)}</div><p className="text-sm text-gray">หนึ่งคำสั่งซื้อเลือกได้หนึ่งแบบ ถ้าต้องการหลายแบบให้จองแยก</p></fieldset>}
      {sizes.length > 0 && <fieldset className="grid gap-2"><legend className="mb-1 font-semibold">ไซซ์</legend><div className="flex flex-wrap gap-2">{sizes.map((s) => <label key={s} className={`${radio} has-checked:border-accent has-checked:bg-soft`}><input type="radio" name="size" value={s} required />{s}</label>)}</div><p className="text-sm text-gray">หนึ่งคำสั่งซื้อเลือกได้หนึ่งไซซ์ ถ้าต้องการหลายไซซ์ให้จองแยก</p></fieldset>}
      <label>จำนวน<select name="quantity" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>{Array.from({ length: Math.min(10, remaining ?? 10) }, (_, i) => <option key={i}>{i + 1}</option>)}</select>{remaining !== null && <small className="font-normal text-gray">จองได้อีก {remaining} ชิ้น ใครจ่ายสำเร็จก่อนได้ก่อน ถ้าเต็มก่อนคุณจ่ายเสร็จ ระบบคืนเงินเต็มจำนวน</small>}</label>
      <label>ชื่อผู้รับ ที่อยู่จัดส่ง และเบอร์โทร<textarea name="address" required maxLength={500} rows={3} aria-describedby="address-note" /><small id="address-note" className="text-gray">ร้านผลิตจะเห็นข้อมูลนี้เมื่อยอดจองถึงเป้า เพื่อใช้จัดส่ง</small></label>
      {DEPOSIT_ENABLED && <fieldset className="grid gap-2"><legend className="mb-1 font-semibold">รูปแบบการชำระ</legend>{([['FULL', 'เต็มจำนวน'], ['DEPOSIT', `มัดจำ ${DEPOSIT_PERCENT}% (ตัวอย่าง)`]] as const).map(([v, t]) => <label key={v} className={radio}><input type="radio" name="payMode" value={v} checked={mode === v} onChange={() => setMode(v)} />{t} {baht(orderAmount(priceSatang, quantity, v))}</label>)}</fieldset>}
      <fieldset className="grid gap-2"><legend className="mb-1 font-semibold">วิธีชำระเงิน</legend>{([['PROMPTPAY', 'PromptPay QR'], ['CARD', 'บัตรเครดิต / เดบิต']] as const).map(([v, t]) => <label key={v} className={radio}><input type="radio" name="method" value={v} checked={method === v} onChange={() => setMethod(v)} />{t}</label>)}</fieldset>
      <section aria-labelledby="refund-rules" className="grid gap-2 rounded-field border border-line p-3 text-sm"><h2 id="refund-rules" className="text-base font-semibold">เงื่อนไขคืนเงิน</h2>
        <p><b>คืนเต็มจำนวน</b> เมื่อยอดจองไม่ถึงเป้า ร้านไม่ส่งของ หรือได้ของผิดหรือชำรุด</p>
        <p><b>เปลี่ยนใจก่อนเริ่มผลิต</b> หักเฉพาะค่ารับชำระเงินที่จ่ายจริง คำสั่งซื้อนี้ประมาณ {baht(fee)} ได้คืนประมาณ {baht(amount - fee)}</p>
        <p><b>เปลี่ยนใจหลังเริ่มผลิต</b> ทีมงานพิจารณาเป็นรายกรณี</p>
        <p className="text-gray">กติกาช่วงทดลอง ไม่กระทบสิทธิของผู้ซื้อตามกฎหมาย</p></section>
    </ActionForm>
  );
}
