import type { HireJobView } from '@printdrop/shared';
import { ActionForm } from '@/components/ui/action-form';
import { moderateHire } from '@/lib/actions';

/** ทีมงานอนุมัติ ไม่อนุมัติ หรือซ่อนงานที่ร้านเห็นแล้ว */
export function ModerateJob({ j }: { j: HireJobView }) {
  const fields = { id: j.id, revision: String(j.revision) }, waiting = j.state === 'PENDING', verb = waiting ? 'ไม่อนุมัติ' : 'ซ่อนงาน';
  return (
    <div className="grid gap-4">
      {waiting && <ActionForm action={moderateHire} className="" fields={{ ...fields, approve: '1' }} submit="อนุมัติให้ร้านเห็น" />}
      <details><summary className="cursor-pointer text-bad">{verb}</summary><div className="mt-3"><ActionForm action={moderateHire} fields={{ ...fields, approve: '0' }} tone="btn-bad" submit={verb}><label>เหตุผล (เจ้าของงานจะเห็นข้อความนี้)<input name="reason" required maxLength={300} /></label></ActionForm></div></details>
    </div>
  );
}
