import type { MyClips } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { ClipForm, ProductSelect } from '@/features/clips/clip-form';
import { api, requireMe } from '@/lib/api';
import { deleteClip, updateClip } from '@/lib/clip-actions';

export const metadata: Metadata = { title: 'วิดีโอของฉัน' };
const STATE = { PENDING: ['warn', 'รอตรวจ'], APPROVED: ['ok', 'เผยแพร่แล้ว'], REJECTED: ['bad', 'ไม่ผ่านการตรวจ'] } as const;
export default async function MyVideos({ searchParams }: PageProps<'/studio/videos'>) {
  if ((await requireMe('/studio/videos')).role !== 'DESIGNER') notFound();
  const { items, products } = await api<MyClips>('/clips/mine'), wanted = (await searchParams).product, product = products.find((p) => p.id === wanted)?.id;
  return (
    <>
      <p className="pt-4"><Link className="link" href="/studio">ดีไซน์ของฉัน</Link></p><h1>วิดีโอของฉัน</h1>
      <Panel title="ลงวิดีโอใหม่"><ClipForm key={product} products={products} product={product} /></Panel>
      <Panel title={`วิดีโอทั้งหมด (${items.length})`}>{items.length ? <ul className="divide-y divide-line">{items.map((c) => <li key={c.id} className="flex flex-wrap gap-5 py-5">
        <video src={`${c.videoUrl}#t=0.1`} controls preload="metadata" playsInline aria-label={`วิดีโอ ${c.caption}`} className="aspect-9/16 w-36 rounded-field bg-ink object-contain" />
        <div className="grid min-w-60 flex-1 content-start gap-3 wrap-anywhere"><p className="flex flex-wrap items-center gap-3"><Badge tone={STATE[c.moderation][0]}>{STATE[c.moderation][1]}</Badge>{c.moderation === 'APPROVED' && <Link className="link" href={`/videos?v=${c.id}`}>ดูในฟีดวิดีโอ</Link>}</p>
          <p className="text-sm text-gray">ถูกใจ {c.likes} · ความคิดเห็น {c.comments} · แชร์ {c.shares}</p>{c.rejection && <p><b>เหตุผลจากทีมงาน:</b> {c.rejection}</p>}
          <ActionForm key={`${c.caption}${c.designId}`} action={updateClip} fields={{ id: c.id }} tone="btn-alt" submit="บันทึก" label={`บันทึก ${c.caption}`}><label>คำบรรยาย<textarea name="caption" required maxLength={200} rows={2} defaultValue={c.caption} /></label><ProductSelect products={products} value={c.designId} /><p className="text-sm text-gray">แก้คำบรรยายต้องรอตรวจใหม่ ส่วนเปลี่ยนสินค้าที่ผูกมีผลทันที</p></ActionForm>
          <ActionForm action={deleteClip} className="" fields={{ id: c.id }} tone="btn-bad" submit="ลบวิดีโอ" label={`ลบวิดีโอ ${c.caption}`} confirm="ลบวิดีโอนี้? กู้คืนเองไม่ได้" /></div></li>)}</ul> : <p className="text-gray">ยังไม่มีวิดีโอ</p>}</Panel>
    </>
  );
}
