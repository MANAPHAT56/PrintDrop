'use client';
import { CATEGORIES, type Role } from '@printdrop/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useOptimistic, useRef, useTransition } from 'react';

const SORTS = { trending: 'กำลังมาแรง', latest: 'ล่าสุด', closing: 'ใกล้ปิดจอง', interests: 'สนใจซื้อมากสุด', likes: 'ไลค์มากสุด' };
type Stage = [status: string, label: string];
const ALL: Stage = ['', 'ทั้งหมด'], OPEN: Stage = ['PREORDER', 'เปิดจอง'], SOON: Stage = ['VALIDATION,PLANNING', 'รอเปิดจอง'], DONE: Stage = ['COMPLETED', 'ส่งสำเร็จ'];
/** ผู้ชมหาของที่จองได้ ดีไซเนอร์ดูทั้งวงจรของตลาด ร้านหางานผลิตก่อน */
const VIEWER = [ALL, OPEN, SOON, DONE], MAKER: Stage[] = [ALL, OPEN, SOON, ['PRODUCTION,SHIPPING', 'กำลังผลิตและส่ง'], DONE];
const STAGES: Record<Role, Stage[]> = { BUYER: VIEWER, DESIGNER: MAKER, ADMIN: MAKER, SHOP: [ALL, ['PLANNING', 'หาร้านผลิต'], ['VALIDATION', 'โพสต์ใหม่'], OPEN, DONE] };
type Filters = { category: string; status: string; sort: string };

/** เปลี่ยนตัวเลือกแล้วฟีดอัปเดตทันที ปุ่มแสดงผลมีเฉพาะเมื่อเบราว์เซอร์ปิด JavaScript */
export function FeedFilters({ role = 'BUYER', following, defaultSort, ...current }: Filters & { role?: Role; following: boolean; defaultSort: string }) {
  const router = useRouter(), [pending, start] = useTransition(), [shown, show] = useOptimistic<Filters>(current), first = useRef<HTMLInputElement>(null);
  const change = (patch: Partial<Filters>) => start(() => {
    const v = { ...shown, ...patch }, q = new URLSearchParams();
    if (following) q.set('following', '1');
    if (v.category) q.set('category', v.category);
    if (v.status) q.set('status', v.status);
    if (v.sort !== defaultSort) q.set('sort', v.sort);
    show(v); router.push(q.size ? `/?${q}` : '/', { scroll: false });
  });
  const dirty = shown.category || shown.status || shown.sort !== defaultSort;
  return (
    <form className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4" aria-label="กรองฟีด" aria-busy={pending}>
      {following && <input type="hidden" name="following" value="1" />}
      <div className="flex flex-wrap items-center gap-2">
        <fieldset className="contents"><legend className="sr-only">สถานะผลงาน</legend>
          {STAGES[role].map(([value, label], i) => <label key={value} className="relative cursor-pointer rounded-full bg-soft px-4 py-2 font-semibold hover:brightness-97 has-checked:bg-accent has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-accent"><input ref={i ? undefined : first} type="radio" name="status" value={value} checked={shown.status === value} onChange={() => change({ status: value })} className="sr-only" />{label}</label>)}
        </fieldset>
        {dirty && <Link className="link px-2 py-2" href={following ? '/?following=1' : '/'} scroll={false} onClick={() => first.current?.focus({ preventScroll: true })}>ล้างตัวกรอง</Link>}
      </div>
      <div className="flex w-full gap-3 md:w-auto [&_label]:flex-1 md:[&_label]:w-44">
        <label>หมวดหมู่<select name="category" value={shown.category} onChange={(e) => change({ category: e.target.value })}><option value="">ทั้งหมด</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>เรียงตาม<select name="sort" value={shown.sort} onChange={(e) => change({ sort: e.target.value })}>{Object.entries(SORTS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      </div>
      <span role="status" className="sr-only">{pending ? 'กำลังอัปเดตฟีด' : ''}</span>
      <noscript><button className="btn-alt">แสดงผล</button></noscript>
    </form>
  );
}
