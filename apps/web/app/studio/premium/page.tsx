import { doesPremium, type PremiumPostView, type PremiumRequestSummary, type PremiumStats, type PremiumTemplateInput } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Badge, Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { PremiumPostFields } from '@/features/premium/post-fields';
import { Pager, pageOf, RequestRows } from '@/features/premium/status-badge';
import { TemplateForm } from '@/features/premium/template-form';
import { createPremiumPost, deletePremiumPost } from '@/lib/actions';
import { api, requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'ของพรีเมียมของร้าน' };
const state = { PENDING: ['warn', 'รอตรวจ'], APPROVED: ['ok', 'แสดงอยู่'], REJECTED: ['bad', 'ไม่ผ่านการตรวจ'], REMOVED: ['none', 'ลบแล้ว'] } as const;
export default async function ShopPremium({ searchParams }: PageProps<'/studio/premium'>) {
  if ((await requireMe('/studio/premium')).role !== 'SHOP') redirect('/studio');
  const shop = await api<{ types: string[]; verified: boolean }>('/shops/mine');
  if (!shop.verified || !doesPremium(shop.types)) redirect('/studio');
  const page = pageOf((await searchParams).page);
  const [posts, template, requests, stats] = await Promise.all([api<PremiumPostView[]>('/premium/posts/mine'), api<PremiumTemplateInput>('/premium/template'), api<{ items: PremiumRequestSummary[]; page: number; pages: number; total: number; waiting: number }>(`/premium/requests/received?page=${page}`), api<PremiumStats>('/premium/stats/mine')]);
  return (
    <>
      <p className="pt-4"><Link className="link" href="/studio">หลังบ้าน</Link></p>
      <h1 className="mt-2">ของพรีเมียมของร้าน</h1><p className="mt-1 text-gray">คำขอ {stats.requests} · ตอบราคาแล้ว {stats.quoted} · ลูกค้ากดติดต่อ {stats.contacts} ครั้ง</p>
      <Panel title={`คำขอจากลูกค้า${requests.waiting ? ` (รอตอบ ${requests.waiting})` : ''}`}>{requests.items.length ? <RequestRows items={requests.items} asShop /> : <p className="text-gray">{template.open ? 'ยังไม่มีคำขอ' : 'เปิดรับคำขอในแบบฟอร์มด้านล่างก่อน ลูกค้าจึงจะขอราคาได้'}</p>}<Pager page={requests.page} pages={requests.pages} href={(n) => `/studio/premium?page=${n}`} /></Panel>
      <div id="template"><Panel title="แบบฟอร์มขอใบเสนอราคา"><p className="mb-5 text-sm text-gray">ตั้งเองได้ตามวิธีรับงานของร้าน <Link className="link" href={`/premium/request/${stats.id}`}>ดูแบบที่ลูกค้าเห็น</Link> · <Link className="link" href="/studio#shop-profile">แก้เว็บไซต์และช่องทางติดต่อ</Link></p><TemplateForm value={template} /></Panel></div>
      <Panel title={`ผลงานของร้าน (${posts.length})`}>{posts.length ? <ul className="divide-y divide-line">{posts.map((p) => { const [tone, label] = state[p.moderation]; return <li key={p.id} className="flex flex-wrap items-center gap-4 py-3"><img src={p.images[0]} alt="" className="size-16 rounded-field bg-line object-cover" /><div className="min-w-40 flex-1 wrap-anywhere"><Link className="link font-semibold" href={`/premium/posts/${p.id}`}>{p.title}</Link><br /><small className="text-gray">{p.category} · {p.technique} · {p.images.length} ภาพ</small>{p.rejection && <p className="text-sm text-bad">เหตุผล: {p.rejection}</p>}</div><Badge tone={tone}>{label}</Badge><Link className="btn-alt" href={`/studio/premium/posts/${p.id}`} aria-label={`แก้ไข ${p.title}`}>แก้ไข</Link><ActionForm action={deletePremiumPost} className="" fields={{ id: p.id }} tone="btn-bad" submit="ลบ" label={`ลบ ${p.title}`} confirm={`ลบ ${p.title}? กู้คืนเองไม่ได้`} /></li>; })}</ul> : <p className="text-gray">ยังไม่มีผลงาน</p>}</Panel>
      <Panel title="ลงผลงานใหม่"><ActionForm action={createPremiumPost} submit="ส่งตรวจสอบ"><PremiumPostFields /></ActionForm></Panel>
    </>
  );
}
