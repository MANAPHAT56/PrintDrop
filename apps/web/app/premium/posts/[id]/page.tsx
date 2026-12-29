import type { PremiumPostView } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Badge, Panel } from '@/components/ui';
import { Attachments } from '@/components/ui/attachments';
import { Gallery } from '@/components/ui/gallery';
import { ContactLinks } from '@/features/premium/contact-links';
import { RejectPremium } from '@/features/premium/reject-premium';
import { api, getMe, orNull } from '@/lib/api';

const load = cache((id: string) => orNull(api<PremiumPostView>(`/premium/posts/${encodeURIComponent(id)}`)));
export async function generateMetadata({ params }: PageProps<'/premium/posts/[id]'>): Promise<Metadata> { const p = await load((await params).id); return p ? { title: p.title, description: p.description } : {}; }

export default async function PremiumPost({ params }: PageProps<'/premium/posts/[id]'>) {
  const p = await load((await params).id); if (!p) notFound();
  const staff = (await getMe())?.role === 'ADMIN';
  return (
    <>
      <p className="pt-4"><Link className="link" href="/premium">ของพรีเมียมทั้งหมด</Link></p>
      <section className="grid items-center gap-8 py-6 md:grid-cols-2">
        <Gallery images={p.images} name={p.title} className="aspect-square rounded-card md:aspect-4/3" />
        <div className="grid min-w-0 gap-3"><h1 className="wrap-anywhere">{p.title}</h1><p>ผลิตโดย <Link className="link" href={`/shops/${p.shop.id}`}>{p.shop.name}</Link></p><p className="flex flex-wrap gap-2"><Badge tone="info">{p.category}</Badge><Badge tone="info">{p.technique}</Badge></p>
          {p.moderation !== 'APPROVED' && <p role="status"><Badge tone={p.moderation === 'PENDING' ? 'warn' : 'bad'}>{p.moderation === 'PENDING' ? 'รอทีมงานตรวจ คนทั่วไปยังไม่เห็น' : 'ไม่ผ่านการตรวจ'}</Badge></p>}
          <p className="whitespace-pre-line wrap-anywhere">{p.description}</p>
          <Attachments files={p.files} links={p.links} />
          {p.mine ? <Link className="btn-alt justify-self-start" href={`/studio/premium/posts/${p.id}`}>แก้ไขผลงาน</Link> : !staff && p.shop.accepting && <><Link className="btn justify-self-start" href={`/premium/request/${p.shop.id}?post=${p.id}`}>ขอใบเสนอราคา</Link><p className="text-sm text-gray">ยังไม่มีค่าใช้จ่าย ร้านตอบราคาในระบบ แล้วคุณตกลงและจ่ายกับร้านเอง</p></>}</div>
      </section>
      <Panel title="ติดต่อร้าน"><ContactLinks shopId={p.shop.id} contacts={p.shop.contacts} /><p className="mt-4 text-sm text-gray">PrintDrop ไม่ได้ถือเงินของงานพรีเมียม จึงคืนเงินให้ไม่ได้ ตรวจใบเสนอราคาและเงื่อนไขกับร้านก่อนโอน</p></Panel>
      {staff && p.moderation === 'APPROVED' && <Panel title="ทีมงาน"><RejectPremium p={p} /></Panel>}
    </>
  );
}
