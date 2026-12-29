import { PREMIUM_STATUS_LABEL, type PremiumRequestSummary, type PremiumStatus } from '@printdrop/shared';
import Link from 'next/link';
import { Badge } from '@/components/ui';
import { baht, thaiDate } from '@/lib/format';

const tone = { SENT: 'warn', QUOTED: 'ok', DECLINED: 'bad', CANCELLED: 'none' } as const;
export const PremiumBadge = ({ status, asShop }: { status: PremiumStatus; asShop?: boolean }) => <Badge tone={tone[status]}>{asShop && status === 'SENT' ? 'รอคุณตอบ' : asShop && status === 'QUOTED' ? 'ส่งราคาแล้ว' : asShop && status === 'DECLINED' ? 'ไม่รับงาน' : PREMIUM_STATUS_LABEL[status]}</Badge>;
export const RequestRows = ({ items, asShop }: { items: PremiumRequestSummary[]; asShop?: boolean }) => (
  <ul className="grid gap-3">{items.map((r) => <li key={r.id}><Link href={`/premium/requests/${r.id}`} className={`flex flex-wrap items-center gap-4 rounded-card p-5 ${asShop ? 'bg-white' : 'bg-bg'} hover:bg-soft`}>
    <span className="min-w-40 flex-1 wrap-anywhere"><b>{asShop ? r.buyer : r.shop}</b>{r.post && ` · ${r.post}`}<br /><small className="text-gray">PM-{r.number} · {r.quantity.toLocaleString('en-US')} ชิ้น · {thaiDate(r.createdAt)}</small></span>{r.totalSatang !== null && <b>{baht(r.totalSatang)}</b>}<PremiumBadge status={r.status} asShop={asShop} /></Link></li>)}</ul>
);
export const Pager = ({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) => pages > 1 && <nav aria-label="หน้า" className="mt-5 flex items-center gap-4">{page > 1 && <Link className="btn-alt" href={href(page - 1)}>ก่อนหน้า</Link>}<span>หน้า {page} จาก {pages}</span>{page < pages && <Link className="btn-alt" href={href(page + 1)}>ถัดไป</Link>}</nav>;
/** หมายเลขหน้าจาก URL ค่าผิดถือเป็นหน้าแรก */
export const pageOf = (v: string | string[] | undefined) => { const n = Number(v); return Number.isInteger(n) && n > 0 && n <= 1000 ? n : 1; };
