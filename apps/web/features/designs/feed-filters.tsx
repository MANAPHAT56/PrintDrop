'use client';
import { CATEGORIES, DESIGN_STATUS_LABEL, DESIGN_STATUSES } from '@printdrop/shared';
import { useRouter } from 'next/navigation';
import { useOptimistic, useTransition } from 'react';

const SORTS = { trending: 'กำลังมาแรง', likes: 'ยอดนิยม', interests: 'สนใจซื้อมากสุด', latest: 'ล่าสุด' };
type Filters = { category: string; status: string; sort: string };

/** เปลี่ยนตัวเลือกแล้วฟีดอัปเดตทันที ปุ่มแสดงผลมีเฉพาะเมื่อเบราว์เซอร์ปิด JavaScript */
export function FeedFilters({ following, defaultSort, ...current }: Filters & { following: boolean; defaultSort: string }) {
  const router = useRouter(), [pending, start] = useTransition(), [shown, show] = useOptimistic<Filters>(current);
  const change = (patch: Partial<Filters>) => start(() => {
    const v = { ...shown, ...patch }, q = new URLSearchParams();
    if (following) q.set('following', '1');
    if (v.category) q.set('category', v.category);
    if (v.status) q.set('status', v.status);
    if (v.sort !== defaultSort) q.set('sort', v.sort);
    show(v); router.push(q.size ? `/?${q}` : '/', { scroll: false });
  });
  return (
    <form className="mb-6 flex flex-wrap items-end gap-3 [&_label]:min-w-36 [&_label]:flex-1" aria-label="กรองฟีด" aria-busy={pending}>
      {following && <input type="hidden" name="following" value="1" />}
      <label>หมวดหมู่<select name="category" value={shown.category} onChange={(e) => change({ category: e.target.value })}><option value="">ทั้งหมด</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label>สถานะ<select name="status" value={shown.status} onChange={(e) => change({ status: e.target.value })}><option value="">ทุกสถานะ</option>{DESIGN_STATUSES.map((s) => <option key={s} value={s}>{DESIGN_STATUS_LABEL[s]}</option>)}</select></label>
      <label>เรียงตาม<select name="sort" value={shown.sort} onChange={(e) => change({ sort: e.target.value })}>{Object.entries(SORTS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      <span role="status" className="sr-only">{pending ? 'กำลังอัปเดตฟีด' : ''}</span>
      <noscript><button className="btn-alt">แสดงผล</button></noscript>
    </form>
  );
}
