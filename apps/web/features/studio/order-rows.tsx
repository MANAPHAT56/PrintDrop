import type { AdminOrders } from '@printdrop/shared';
import Link from 'next/link';
import { OrderBadge } from '@/components/ui';
import { baht, pieces, thaiDate } from '@/lib/format';

export const OrderRows = ({ items }: { items: AdminOrders['items'] }) => items.length ? (
  <ul className="divide-y divide-line">{items.map((o) => (
    <li key={o.id} className="flex flex-wrap items-start gap-x-5 gap-y-2 py-3 wrap-anywhere">
      <div className="min-w-60 flex-1"><p><b>PD-{o.number}</b> <Link className="link" href={`/designs/${o.design.slug}`}>{o.design.name}</Link></p><p className="text-sm text-gray">{o.buyer} · ร้าน {o.shop} · {pieces(o)} · {thaiDate(o.createdAt)}</p>
        {o.refundReason && <p className="text-sm">เหตุผลขอคืนเงิน: {o.refundReason}</p>}{o.refundRejection && <p className="text-sm">ไม่อนุมัติคืนเงิน: {o.refundRejection}</p>}{o.refundSatang != null && <p className="text-sm">คืนแล้ว {baht(o.refundSatang)}{o.refundSatang < o.amountSatang && ' (หักค่ารับชำระเงิน)'}</p>}{o.shipment && <p className="text-sm">ส่งแล้ว {o.shipment.carrier} {o.shipment.trackingNumber}</p>}</div>
      <p><b>{baht(o.amountSatang)}</b>{o.payMode === 'DEPOSIT' && <span className="text-sm text-gray"> (มัดจำ)</span>}</p><OrderBadge status={o.status} />
    </li>))}</ul>
) : <p className="text-gray">ไม่มีคำสั่งซื้อ</p>;
