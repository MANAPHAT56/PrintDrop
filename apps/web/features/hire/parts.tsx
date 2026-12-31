import { HIRE_OUTCOMES, HIRE_STATES, type HireJobSummary, type HireOutcome, type HireState } from '@printdrop/shared';
import Link from 'next/link';
import { Badge } from '@/components/ui';
import { baht, thaiDate } from '@/lib/format';

const tone = { PENDING: 'warn', REJECTED: 'bad', OPEN: 'info', EXPIRED: 'warn', CHOSEN: 'ok', CLOSED: 'none' } as const, outcomeTone = { WAITING: 'warn', CHOSEN: 'ok', LOST: 'none', CLOSED: 'none' } as const;
export const HireBadge = ({ state }: { state: HireState }) => <Badge tone={tone[state]}>{HIRE_STATES[state]}</Badge>;
export const OutcomeBadge = ({ outcome }: { outcome: HireOutcome }) => <Badge tone={outcomeTone[outcome]}>{HIRE_OUTCOMES[outcome]}</Badge>;
/** ข้อความเดียวกันทุกหน้าที่ลูกค้าตัดสินใจ */
export const NO_PROTECTION = 'คุณตกลงและจ่ายเงินกับร้านเอง PrintDrop ไม่ได้ถือเงิน จึงคืนเงินให้ไม่ได้ถ้ามีปัญหา';

/** แถวของงาน ใช้ทั้งหน้าของเจ้าของ ร้าน และทีมงาน */
export const JobRows = ({ items }: { items: HireJobSummary[] }) => (
  <ul className="grid gap-3">{items.map((j) => <li key={j.id}><Link href={`/hire/${j.id}`} className="flex flex-wrap items-center gap-4 rounded-card bg-bg p-4 hover:bg-soft">
    {j.cover && <img src={`/hire/images/${j.cover}`} alt="" className="size-20 shrink-0 rounded-field bg-line object-cover" loading="lazy" />}
    <span className="min-w-44 flex-1 wrap-anywhere"><b>{j.title}</b><br /><span className="text-sm text-gray">{j.category} · {j.quantity.toLocaleString('en-US')} ชิ้น · ต้องใช้ {thaiDate(j.neededBy)}<br />{j.budgetSatang === null ? 'ไม่ได้ระบุงบ' : `งบรวม ${baht(j.budgetSatang)}`}{j.state === 'OPEN' && j.closesAt && ` · รับราคาถึง ${thaiDate(j.closesAt)}`}</span></span>
    <span className="flex flex-wrap items-center gap-2">{j.offers !== null && j.offers > 0 && <span className="text-sm">ร้านเสนอราคา {j.offers}</span>}{j.offered ? <Badge tone="ok">เสนอราคาแล้ว</Badge> : <HireBadge state={j.state} />}</span></Link></li>)}</ul>
);
