import { type DesignerProfile, type Trophy, TROPHIES } from '@printdrop/shared';
import { ActionForm } from '@/components/ui/action-form';
import { restoreTrophy, revokeTrophy } from '@/lib/actions';

const MARK: Record<Trophy, string> = { LIKED: '♥', FOLLOWED: '★', FUNDED: '✓', BESTSELLER: '▲', DELIVERED: '■' };
/** ถ้วยตั้งบนฐานพิมพ์ ถ้วยที่ยังไม่ได้เป็นเส้นร่างประ */
const Cup = ({ mark, earned }: { mark: string; earned: boolean }) => (
  <svg aria-hidden viewBox="0 0 80 84" className={`mx-auto w-20 ${earned ? 'text-accent' : 'text-gray'}`}>
    <g fill="none" stroke="currentColor" strokeWidth={earned ? 5 : 2} strokeDasharray={earned ? undefined : '4 4'}><path d="M22 14H10c0 14 5 20 15 21M58 14h12c0 14-5 20-15 21" /></g>
    <path d="M20 6h40v20a20 20 0 0 1-40 0zM36 45h8v13h-8z" fill={earned ? 'currentColor' : 'white'} stroke="currentColor" strokeWidth={earned ? 0 : 2} strokeDasharray={earned ? undefined : '4 4'} />
    <text x="40" y="33" fontSize="20" textAnchor="middle" className={earned ? 'fill-white' : 'fill-gray'}>{mark}</text>
    <g className={earned ? 'fill-ink' : 'fill-line'}><rect x="26" y="58" width="28" height="7" rx="3.5" /><rect x="19" y="67" width="42" height="7" rx="3.5" /><rect x="12" y="76" width="56" height="7" rx="3.5" /></g>
  </svg>
);

export function Trophies({ designerId, items, staff }: { designerId: string; items: DesignerProfile['trophies']; staff: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">{items.map(({ key, earned, revoked }) => { const { name, rule } = TROPHIES[key], fields = { designerId, trophy: key }; return (
      <li key={key} className="text-center"><Cup mark={MARK[key]} earned={earned} /><h3 className={`mt-2 ${earned ? '' : 'text-gray'}`}>{name}</h3><p className="text-sm text-gray">{rule}</p><p className={`text-sm font-semibold ${earned ? 'text-ok' : revoked ? 'text-bad' : 'text-gray'}`}>{earned ? '✓ ได้แล้ว' : revoked ? 'ทีมงานถอนถ้วยนี้' : 'ยังไม่ได้'}</p>
        {revoked && <p className="text-sm wrap-anywhere">เหตุผล: {revoked}</p>}
        {staff && revoked && <ActionForm action={restoreTrophy} className="mt-2" fields={fields} tone="link text-sm" submit="คืนถ้วย" label={`คืนถ้วย ${name}`} />}
        {staff && earned && <details className="mt-2 text-left"><summary className="cursor-pointer text-center text-sm underline underline-offset-4">ถอนถ้วย</summary><ActionForm action={revokeTrophy} className="mt-2 grid gap-2" fields={fields} tone="btn-bad" submit="ถอนถ้วย" label={`ถอนถ้วย ${name}`}><label className="text-sm">เหตุผล (ดีไซเนอร์จะเห็น)<input name="reason" required maxLength={300} /></label></ActionForm></details>}
      </li>); })}</ul>
  );
}
