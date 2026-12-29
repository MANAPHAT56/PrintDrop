import type { PremiumPostView } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/ui/action-form';
import { PremiumPostFields } from '@/features/premium/post-fields';
import { updatePremiumPost } from '@/lib/actions';
import { api, orNull, requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'แก้ไขผลงานของพรีเมียม' };
export default async function EditPremiumPost({ params }: PageProps<'/studio/premium/posts/[id]'>) {
  const id = encodeURIComponent((await params).id); await requireMe(`/studio/premium/posts/${id}`);
  const p = await orNull(api<PremiumPostView>(`/premium/posts/${id}`)); if (!p?.mine) notFound();
  return <><p className="pt-4"><Link className="link" href="/studio/premium">ของพรีเมียมของร้าน</Link></p><section className="panel mt-4"><h1 className="mb-2">แก้ไขผลงาน</h1><p className="mb-5 text-gray">บันทึกแล้วโพสต์จะหายชั่วคราวจนกว่าทีมงานตรวจใหม่</p>{p.rejection && <p className="mb-5 text-bad wrap-anywhere">เหตุผลที่ไม่ผ่าน: {p.rejection}</p>}<ActionForm action={updatePremiumPost} fields={{ id: p.id }} submit="บันทึกและส่งตรวจ"><PremiumPostFields value={p} /></ActionForm></section></>;
}
