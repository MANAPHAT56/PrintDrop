import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ui/action-form';
import { JobFields } from '@/features/hire/job-fields';
import { saveHireJob } from '@/lib/actions';
import { requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'โพสต์งานจ้างผลิต' };
export default async function NewJob() {
  const { role } = await requireMe('/hire/new'); if (role !== 'BUYER' && role !== 'DESIGNER') redirect('/hire');
  return <><p className="pt-4"><Link className="link" href="/hire">จ้างผลิต</Link></p><h1 className="mb-5 mt-2">โพสต์งานจ้างผลิต</h1><section className="panel"><ActionForm action={saveHireJob} submit="ส่งให้ทีมงานตรวจ"><JobFields /></ActionForm></section></>;
}
