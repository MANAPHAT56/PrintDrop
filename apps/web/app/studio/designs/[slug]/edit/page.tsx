import { type DesignDetail, isBeforePreorder } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/ui/action-form';
import { DesignFields } from '@/features/studio/design-fields';
import { updateDesign } from '@/lib/actions';
import { api, orNull, requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'แก้ไขผลงาน' };
export default async function EditDesign({ params }: PageProps<'/studio/designs/[slug]/edit'>) {
  const { slug } = await params; await requireMe(`/studio/designs/${slug}/edit`);
  const d = await orNull(api<DesignDetail>(`/designs/${encodeURIComponent(slug)}`)); if (!d?.mine) notFound();
  if (!isBeforePreorder(d.status)) return <section className="panel mt-4"><h1 className="mb-4">เปิดจองแล้ว แก้ไขไม่ได้</h1><Link className="btn" href="/studio">กลับไปดีไซน์ของฉัน</Link></section>;
  return (
    <>
      <p className="pt-4"><Link className="link" href="/studio">ดีไซน์ของฉัน</Link></p>
      <section className="panel mt-4"><h1 className="mb-2">แก้ไขผลงาน</h1><p className="mb-5 text-gray">บันทึกแล้วโพสต์จะหายจากฟีดชั่วคราวจนกว่าทีมงานตรวจใหม่ ยอดถูกใจ สนใจซื้อ และความคิดเห็นยังอยู่</p>
        <div className="grid items-start gap-6 md:grid-cols-2"><ActionForm action={updateDesign} fields={{ id: d.id }} submit="บันทึกและส่งตรวจ"><DesignFields value={d} /></ActionForm><img src={d.imageUrl} alt={`ภาพปัจจุบันของ ${d.name}`} className="aspect-4/3 w-full rounded-field bg-line object-cover" /></div></section>
    </>
  );
}
