import type { HireJobView } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ActionForm } from '@/components/ui/action-form';
import { JobFields } from '@/features/hire/job-fields';
import { saveHireJob } from '@/lib/actions';
import { api, orNull, requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'แก้งานจ้างผลิต' };
export default async function EditJob({ params }: PageProps<'/hire/[id]/edit'>) {
  const id = encodeURIComponent((await params).id); await requireMe(`/hire/${id}/edit`);
  const j = await orNull(api<HireJobView>(`/hire/jobs/${id}`)); if (!j) notFound(); if (!j.editable) redirect(`/hire/${id}`);
  return <><p className="pt-4"><Link className="link" href={`/hire/${j.id}`}>{j.title}</Link></p><h1 className="mt-2">แก้งานจ้างผลิต</h1><p className="mb-5 mt-1 text-gray">แก้แล้วทีมงานต้องตรวจใหม่ก่อนร้านเห็นอีกครั้ง</p><section className="panel"><ActionForm action={saveHireJob} fields={{ id: j.id }} submit="บันทึกและส่งตรวจ"><JobFields value={j} /></ActionForm></section></>;
}
