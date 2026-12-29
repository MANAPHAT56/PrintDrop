import type { PremiumPostView } from '@printdrop/shared';
import { ActionForm } from '@/components/ui/action-form';
import { moderatePremium } from '@/lib/actions';

/** ไม่อนุมัติโพสต์ที่รอตรวจ หรือซ่อนโพสต์ที่ขึ้นแล้ว */
export function RejectPremium({ p }: { p: PremiumPostView }) {
  const verb = p.moderation === 'APPROVED' ? 'ซ่อนโพสต์' : 'ไม่อนุมัติ';
  return <details className="w-full"><summary className="cursor-pointer text-bad">{verb}</summary><div className="mt-3"><ActionForm action={moderatePremium} fields={{ id: p.id, revision: String(p.revision), approve: '0' }} tone="btn-bad" submit={verb} label={`${verb} ${p.title}`}><label>เหตุผล (ร้านจะเห็นข้อความนี้)<input name="reason" required maxLength={300} /></label></ActionForm></div></details>;
}
