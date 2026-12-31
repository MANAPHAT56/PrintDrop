import { HIRE_OPEN_DAYS, type HireJobSummary, MAX_OPEN_HIRE_JOBS, type MyHireOffer } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { JobRows, NO_PROTECTION, OutcomeBadge } from '@/features/hire/parts';
import { Pager, pageOf } from '@/features/premium/status-badge';
import { api, getMe } from '@/lib/api';
import { baht } from '@/lib/format';

export const metadata: Metadata = { title: 'จ้างผลิต', description: 'มีแบบอยู่แล้ว หาร้านผลิตได้โดยไม่ต้องเปิดจอง' };
interface Jobs { items: HireJobSummary[]; page: number; pages: number; total: number }
const Head = ({ children }: { children: string }) => <div className="pb-6 pt-4"><h1>จ้างผลิต</h1><p className="mt-1 max-w-2xl text-gray">{children}</p></div>;
const Empty = ({ children }: { children: string }) => <p className="panel text-gray">{children}</p>;
const STEPS = [['โพสต์งาน', 'ใส่ภาพ จำนวน วันที่ต้องใช้ และงบถ้ามี'], ['ทีมงานตรวจ', 'ผ่านแล้วเฉพาะร้านที่ยืนยันแล้วและรับผลิตหมวดนั้นจะเห็น'], ['ร้านเสนอราคา', `เปิดรับ ${HIRE_OPEN_DAYS} วัน ร้านไม่เห็นราคาของกันและกัน`], ['เลือกร้าน', 'ร้านที่เลือกจะเห็นช่องทางติดต่อของคุณและเปิดไฟล์ได้ แล้วตกลงกันเอง']];
const Steps = () => <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{STEPS.map(([title, detail], i) => <li key={title} className="panel"><h2>{i + 1}. {title}</h2><p className="mt-1 text-gray">{detail}</p></li>)}</ol>;

async function Owner({ page }: { page: number }) {
  const r = await api<Jobs>(`/hire/jobs/mine?page=${page}`);
  return <>
    <div className="flex flex-wrap items-start justify-between gap-4"><Head>มีแบบอยู่แล้วและอยากผลิตเลย โพสต์ให้ร้านเสนอราคาได้โดยไม่ต้องเปิดจอง</Head><Link className="btn mt-4" href="/hire/new">โพสต์งานใหม่</Link></div>
    {r.total ? <><h2 className="mb-3">งานของฉัน</h2><JobRows items={r.items} /><Pager page={r.page} pages={r.pages} href={(n) => `/hire?page=${n}`} /></> : <Steps />}
    <p className="mt-6 text-sm text-gray">เปิดพร้อมกันได้ไม่เกิน {MAX_OPEN_HIRE_JOBS} งาน {NO_PROTECTION}</p></>;
}
async function Shop({ page, sent }: { page: number; sent: number }) {
  const [open, offers, mine] = await Promise.all([api<Jobs>(`/hire/jobs?page=${page}`), api<{ items: MyHireOffer[]; page: number; pages: number }>(`/hire/offers/mine?page=${sent}`), api<Jobs>('/hire/jobs/mine')]);
  const link = (p: number, s: number) => `/hire?page=${p}&sent=${s}`;
  return <>
    <Head>งานที่เจ้าของแบบหาร้านผลิตในหมวดที่ร้านคุณรับ ตกลงและรับเงินกับลูกค้าเอง ข้อตกลงห้ามผลิตนอกระบบไม่ใช้กับงานในแถบนี้</Head>
    <h2 className="mb-3">งานที่เปิดรับราคา ({open.total})</h2>{open.items.length ? <JobRows items={open.items} /> : <Empty>ยังไม่มีงานในหมวดที่ร้านคุณรับผลิต</Empty>}<Pager page={open.page} pages={open.pages} href={(n) => link(n, sent)} />
    <h2 className="mb-3 mt-10">ราคาที่ร้านเสนอไป</h2>{offers.items.length ? <ul className="divide-y divide-line">{offers.items.map((o) => <li key={o.id} className="flex flex-wrap items-center gap-4 py-3"><span className="min-w-44 flex-1 wrap-anywhere">{o.open ? <Link className="link font-semibold" href={`/hire/${o.job.id}`}>{o.job.title}</Link> : <b>{o.job.title}</b>}<br /><small className="text-gray">HJ-{o.job.number} · {o.leadDays} วัน</small></span><b>{baht(o.totalSatang)}</b><OutcomeBadge outcome={o.outcome} /></li>)}</ul> : <Empty>ยังไม่ได้เสนอราคางานไหน</Empty>}<Pager page={offers.page} pages={offers.pages} href={(n) => link(page, n)} />
    {mine.total > 0 && <><h2 className="mb-3 mt-10">งานที่คุณเคยโพสต์</h2><JobRows items={mine.items} /></>}</>;
}
async function Staff({ page }: { page: number }) {
  const [pending, open] = await Promise.all([api<HireJobSummary[]>('/hire/jobs/pending'), api<Jobs>(`/hire/jobs?page=${page}`)]);
  return <>
    <Head>ตรวจงานก่อนให้ร้านเห็น เปิดงานเพื่อดูภาพและรายละเอียดก่อนอนุมัติ</Head>
    <h2 className="mb-3">รอตรวจ ({pending.length})</h2>{pending.length ? <JobRows items={pending} /> : <Empty>ไม่มีงานรอตรวจ</Empty>}
    <h2 className="mb-3 mt-10">ร้านเห็นอยู่ตอนนี้ ({open.total})</h2>{open.items.length ? <JobRows items={open.items} /> : <Empty>ไม่มีงานที่เปิดรับราคา</Empty>}<Pager page={open.page} pages={open.pages} href={(n) => `/hire?page=${n}`} /></>;
}
export default async function Hire({ searchParams }: PageProps<'/hire'>) {
  const q = await searchParams, page = pageOf(q.page), me = await getMe();
  if (!me) return <><Head>มีแบบอยู่แล้วและอยากผลิตเลย โพสต์ให้ร้านเสนอราคาได้โดยไม่ต้องเปิดจอง</Head><Steps /><div className="mt-6 flex flex-wrap items-center gap-4"><Link className="btn" href="/login?next=/hire">เข้าสู่ระบบเพื่อโพสต์งาน</Link><p className="min-w-60 flex-1 text-sm text-gray">{NO_PROTECTION}</p></div></>;
  return me.role === 'ADMIN' ? <Staff page={page} /> : me.role === 'SHOP' ? <Shop page={page} sent={pageOf(q.sent)} /> : <Owner page={page} />;
}
