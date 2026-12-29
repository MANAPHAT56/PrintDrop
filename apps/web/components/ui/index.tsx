import { type DesignStatus, DESIGN_STATUS_LABEL, type OrderStatus, ORDER_STATUS_LABEL, progressPercent, type Rank } from '@printdrop/shared';
import type { ReactNode } from 'react';
import { Drip } from './drip';

type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'none';
const tones: Record<Tone, string> = { ok: 'bg-ok-bg text-ok', warn: 'bg-warn-bg text-warn', bad: 'bg-bad-bg text-bad', info: 'bg-info-bg text-info', none: 'bg-line text-ink' };
export const Badge = ({ tone, children }: { tone: Tone; children: ReactNode }) => <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-semibold ${tones[tone]}`}>{children}</span>;
const designTone: Partial<Record<DesignStatus, Tone>> = { PREORDER: 'info', PRODUCTION: 'warn', SHIPPING: 'warn', COMPLETED: 'ok', REFUNDED: 'bad', CANCELLED: 'bad' };
/** โพสต์ที่ยังไม่หาร้านผลิตไม่ต้องมีป้ายสถานะ */
export const DesignBadge = ({ status }: { status: DesignStatus }) => status === 'VALIDATION' ? null : <Badge tone={designTone[status] ?? 'none'}>{DESIGN_STATUS_LABEL[status]}</Badge>;
const orderTone: Record<OrderStatus, Tone> = { PENDING_PAYMENT: 'warn', PAYMENT_FAILED: 'bad', PAID: 'ok', REFUND_REQUESTED: 'warn', REFUNDED: 'bad' };
export const OrderBadge = ({ status }: { status: OrderStatus }) => <Badge tone={orderTone[status]}>{ORDER_STATUS_LABEL[status]}</Badge>;
const ranks: Record<Rank, string> = { Bronze: 'bg-[#F3E2D3] text-[#7C3F12]', Silver: 'bg-[#E2E8F0] text-[#334155]', Gold: 'bg-[#FDE68A] text-[#713F12]', Platinum: 'bg-[#334155] text-white' };
export const RankBadge = ({ rank }: { rank: Rank }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${ranks[rank]}`}>◆ {rank}</span>;
export const Panel = ({ title, children }: { title: string; children: ReactNode }) => <section className="panel mt-6"><h2 className="mb-4">{title}</h2>{children}</section>;

/** แถบยอดจอง: ต่ำกว่า 100% น้ำเงิน, 100% เขียว หยดยิ้มกว้างขึ้นเมื่อใกล้เป้า */
export function Meter({ paid, goal }: { paid: number; goal: number }) {
  const p = progressPercent(paid, goal), [bar, drip, badge] = p >= 100 ? ['bg-ok', <Drip key="d" mood="cheer" className="w-7 text-ok" />, <Badge key="b" tone="ok">✓ ครบเป้า</Badge>] : p >= 80 ? ['bg-accent', <Drip key="d" mood="happy" />, <Badge key="b" tone="warn">◷ ใกล้ครบเป้า</Badge>] : ['bg-accent', <Drip key="d" />, <Badge key="b" tone="info">● กำลังรวมยอด</Badge>];
  return (
    <div className="my-3">
      <div className="mb-8 flex items-center justify-between"><b className="font-display text-2xl">{p}%<small className="ml-1 font-body text-sm font-normal text-gray">ของเป้า</small></b>{badge}</div>
      <div className="relative"><span className="absolute bottom-1 -translate-x-1/2" style={{ left: `clamp(14px, ${p}%, calc(100% - 14px))` }}>{drip}</span><div className="h-2.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="ความคืบหน้ายอดจอง" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}><div className={`h-full rounded-full ${bar}`} style={{ width: `${p}%` }} /></div></div>
    </div>
  );
}

const steps = ['เปิดจอง', 'ผลิตและ QC', 'จัดส่ง', 'ส่งมอบสำเร็จ'], at: Partial<Record<DesignStatus, number>> = { PREORDER: 0, PRODUCTION: 1, SHIPPING: 2, COMPLETED: 4 };
export function Stepper({ status }: { status: DesignStatus }) {
  const now = at[status];
  if (now === undefined) return <p><DesignBadge status={status} /> แคมเปญไม่ถึงเป้าหรือไปต่อไม่ได้ ผู้ซื้อได้รับเงินคืน</p>;
  return <ol className="grid gap-3">{steps.map((s, i) => (
    <li key={s} className="flex items-center gap-3"><span aria-hidden className={`grid size-8 place-items-center rounded-full border-2 text-sm font-bold ${i < now ? 'border-ok bg-ok text-white' : i === now ? 'border-accent text-accent' : 'border-line text-gray'}`}>{i < now ? '✓' : i + 1}</span><b className="flex-1">{s}</b><Badge tone={i < now ? 'ok' : i === now ? 'info' : 'warn'}>{i < now ? 'เสร็จ' : i === now ? 'กำลังดำเนินการ' : 'รอ'}</Badge></li>
  ))}</ol>;
}
