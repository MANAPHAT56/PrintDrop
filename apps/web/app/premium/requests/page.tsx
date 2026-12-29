import type { PremiumRequestSummary } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Pager, pageOf, RequestRows } from '@/features/premium/status-badge';
import { api, requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'คำขอใบเสนอราคาของฉัน' };
export default async function MyRequests({ searchParams }: PageProps<'/premium/requests'>) {
  if ((await requireMe('/premium/requests')).role === 'ADMIN') redirect('/studio');
  const r = await api<{ items: PremiumRequestSummary[]; page: number; pages: number }>(`/premium/requests/mine?page=${pageOf((await searchParams).page)}`);
  return <><h1 className="pt-4">คำขอใบเสนอราคาของฉัน</h1><p className="mb-5 mt-1 text-gray">ของพรีเมียมที่คุณขอราคาจากร้าน</p>{r.items.length ? <RequestRows items={r.items} /> : <div className="panel flex flex-wrap items-center gap-4"><p className="flex-1">ยังไม่มีคำขอ</p><Link className="btn" href="/premium">ดูร้านที่รับทำ</Link></div>}<Pager page={r.page} pages={r.pages} href={(n) => `/premium/requests?page=${n}`} /></>;
}
