import type { ClipView } from '@printdrop/shared';
import type { Metadata } from 'next';
import { VideoFeed } from '@/features/clips/video-feed';
import { api, orNull, requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'วิดีโอสั้น', description: 'ดูชิ้นงานจริงจากดีไซเนอร์ แล้วกดไปจองได้เลย' };
export default async function Videos({ searchParams }: PageProps<'/videos'>) {
  const sp = await searchParams, following = sp.following === '1', v = typeof sp.v === 'string' && !following ? sp.v : '';
  if (following) await requireMe('/videos?following=1');
  const [first, data] = await Promise.all([v ? orNull(api<ClipView>(`/clips/${encodeURIComponent(v)}`)) : null, api<{ items: ClipView[]; hasMore: boolean }>(`/clips${following ? '?following=1' : ''}`)]);
  // เปิดจากลิงก์แชร์หรือหน้าสินค้า ให้คลิปนั้นขึ้นก่อน
  const items = first ? [first, ...data.items.filter((c) => c.id !== first.id)] : data.items;
  return <><h1 className="sr-only">วิดีโอสั้น</h1><VideoFeed key={`${following}${v}`} initial={items} hasMore={data.hasMore} following={following} missing={!!v && !first} /></>;
}
