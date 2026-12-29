'use client';
import { DEPOSIT_PERCENT, orderAmount } from '@printdrop/shared';
import { useState } from 'react';
import { ActionForm } from '@/components/ui/action-form';
import { createOrder } from '@/lib/actions';
import { baht } from '@/lib/format';

const radio = 'flex items-center gap-3 rounded-field border border-line p-3';
export function CheckoutForm({ campaignId, priceSatang }: { campaignId: string; priceSatang: number }) {
  const [quantity, setQuantity] = useState(1), [mode, setMode] = useState<'FULL' | 'DEPOSIT'>('FULL');
  return (
    <ActionForm action={createOrder} fields={{ campaignId }} submit={`ไปชำระเงิน ${baht(orderAmount(priceSatang, quantity, mode))}`}>
      <label>จำนวน<select name="quantity" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>{Array.from({ length: 10 }, (_, i) => <option key={i}>{i + 1}</option>)}</select></label>
      <label>ชื่อผู้รับ ที่อยู่จัดส่ง และเบอร์โทร<textarea name="address" required maxLength={500} rows={3} aria-describedby="address-note" /><small id="address-note" className="text-gray">ร้านผลิตจะเห็นข้อมูลนี้เมื่อยอดจองถึงเป้า เพื่อใช้จัดส่ง</small></label>
      <fieldset className="grid gap-2"><legend className="mb-1 font-semibold">รูปแบบการชำระ</legend>{([['FULL', 'เต็มจำนวน'], ['DEPOSIT', `มัดจำ ${DEPOSIT_PERCENT}% (ตัวอย่าง)`]] as const).map(([v, t]) => <label key={v} className={radio}><input type="radio" name="payMode" value={v} checked={mode === v} onChange={() => setMode(v)} />{t} {baht(orderAmount(priceSatang, quantity, v))}</label>)}</fieldset>
      <fieldset className="grid gap-2"><legend className="mb-1 font-semibold">วิธีชำระเงิน</legend>{[['PROMPTPAY', 'PromptPay QR'], ['CARD', 'บัตรเครดิต / เดบิต']].map(([v, t], i) => <label key={v} className={radio}><input type="radio" name="method" value={v} defaultChecked={!i} />{t}</label>)}</fieldset>
    </ActionForm>
  );
}
