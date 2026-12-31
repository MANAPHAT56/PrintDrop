'use client';
import { designerShare, PLATFORM_FEE_PERCENT, platformFee } from '@printdrop/shared';
import Link from 'next/link';
import { useState } from 'react';
import { baht } from '@/lib/format';

export interface CampaignQuote { id: string; unitCostSatang: number; moq: number; maxQty: number | null; leadDays: number; terms: string; shop: { id: string; name: string } }

/** เลือกร้านและตั้งราคา แสดงเงินที่ดีไซเนอร์จะได้ต่อชิ้นทันที ขาดทุนแค่เตือน เพราะส่วนแบ่งยังเป็นอัตราทดลอง */
export function CampaignFields({ quotes }: { quotes: CampaignQuote[] }) {
  const [quoteId, setQuoteId] = useState(''), [price, setPrice] = useState('');
  const quote = quotes.find((q) => q.id === quoteId), satang = Math.round(Number(price) * 100);
  const share = quote && satang > 0 ? designerShare(satang, quote.unitCostSatang) : null;
  return (
    <>
      <fieldset className="grid gap-2"><legend className="sr-only">ใบเสนอราคา</legend>{quotes.map((q) => <label key={q.id} className="flex gap-3 rounded-field border border-line bg-white p-3"><input type="radio" name="quoteId" value={q.id} required checked={q.id === quoteId} onChange={() => setQuoteId(q.id)} /><span><b>{q.shop.name}</b> ราคาผลิต {baht(q.unitCostSatang)} · ขั้นต่ำ {q.moq} ชิ้น · {q.maxQty === null ? 'ไม่ได้ระบุจำนวนสูงสุด' : `รับได้สูงสุด ${q.maxQty} ชิ้น`} · {q.leadDays} วัน<br /><small className="text-gray">{q.terms}</small><br /><Link className="link text-sm" href={`/shops/${q.shop.id}`} target="_blank">ดูร้าน {q.shop.name}</Link></span></label>)}</fieldset>
      <label>ราคาขาย (บาท)<input name="price" type="number" min="1" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} /></label>
      <div role="status" className="rounded-field bg-soft p-3 text-sm">
        {quote && share !== null ? <>
          <p className={`font-semibold ${share > 0 ? 'text-ok' : 'text-bad'}`}>{share > 0 ? `คุณได้ประมาณ ${baht(share)} ต่อชิ้น` : share < 0 ? `ราคานี้คุณขาดทุนประมาณ ${baht(-share)} ต่อชิ้น` : 'ราคานี้คุณไม่ได้เงินเลย'}</p>
          <p className="mt-1">ราคาขาย {baht(satang)} − ราคาผลิต {baht(quote.unitCostSatang)} − ส่วนแบ่ง PrintDrop {baht(platformFee(satang))}</p>
          <p className="mt-1 text-gray">ส่วนแบ่ง {PLATFORM_FEE_PERCENT}% เป็นอัตราทดลอง รวมค่ารับชำระเงินแล้ว ค่าส่งผู้ซื้อจ่ายแยก ยังไม่หักโฆษณาและภาษี</p>
        </> : <p className="text-gray">เลือกร้านและใส่ราคาขาย เพื่อดูเงินที่คุณจะได้ต่อชิ้น</p>}
      </div>
      <label>เป้าหมาย (ชิ้น)<input name="goal" type="number" min={quote?.moq ?? 1} max={quote?.maxQty ?? undefined} required /><small className="font-normal text-gray">จำนวนขั้นต่ำที่จะเริ่มผลิต ถึงเป้าแล้วยังจองต่อได้จนถึงวันปิด{quote && quote.maxQty !== null && ` หรือครบ ${quote.maxQty} ชิ้น`}</small></label>
    </>
  );
}
