import type { PartnerWork } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Gallery } from '@/components/ui/gallery';
import { api, orNull } from '@/lib/api';

const load = cache((id: string, shopId: string) => orNull(api<PartnerWork>(`/designers/${encodeURIComponent(id)}/partners/${encodeURIComponent(shopId)}`)));
export async function generateMetadata({ params }: PageProps<'/designers/[id]/partners/[shopId]'>): Promise<Metadata> { const { id, shopId } = await params, w = await load(id, shopId); return w ? { title: `งานของ ${w.designer.name} กับ ${w.shop.name}` } : {}; }

export default async function PartnerWorkPage({ params }: PageProps<'/designers/[id]/partners/[shopId]'>) {
  const { id, shopId } = await params, w = await load(id, shopId); if (!w) notFound();
  return (
    <>
      <h1 className="pt-6">{w.designer.name} กับ {w.shop.name}</h1>
      <p className="mb-6 mt-2 text-gray">งานที่ออกแบบโดย <Link className="link" href={`/designers/${w.designer.id}`}>{w.designer.name}</Link> และผลิตโดย <Link className="link" href={`/shops/${w.shop.id}`}>{w.shop.name}</Link> ส่งมอบแล้ว {w.designs.length} งาน</p>
      {w.designs.length ? <ul className="grid-cards">{w.designs.map((d) => <li key={d.id}><Gallery images={d.images} name={d.name} href={`/designs/${d.slug}`} /><h2 className="mt-3 px-1"><Link href={`/designs/${d.slug}`}>{d.name}</Link></h2><p className="px-1 text-sm text-gray">{d.category}{d.campaign && ` ผลิต ${d.campaign.paid} ชิ้น`}</p></li>)}</ul> : <p className="panel text-gray">ยังไม่มีงานที่แสดงได้</p>}
    </>
  );
}
