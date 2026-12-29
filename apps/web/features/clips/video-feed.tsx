'use client';
import type { ClipView } from '@printdrop/shared';
import Link from 'next/link';
import { type RefObject, useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { followFromClip, likeClip, loadClips, shareClip } from '@/lib/clip-actions';
import { ClipPanel } from './clip-panel';
import { ProductCard } from './product-card';

const round = 'grid size-11 place-items-center rounded-full bg-ink/60 text-xl font-bold text-white hover:bg-ink/80';
const rail = 'grid justify-items-center gap-0.5 text-sm font-semibold text-white';
const Icon = ({ d, filled }: { d: string; filled?: boolean }) => <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
const HEART = 'M12 20S4 15 4 9a4.3 4.3 0 0 1 8-2 4.3 4.3 0 0 1 8 2c0 6-8 11-8 11Z', TALK = 'M4 5h16v11H11l-5 4v-4H4Z', SHARE = 'M12 15V4m0 0L8 8m4-4 4 4M5 13v7h14v-7', MORE = 'M5 21V4h12l-2 4 2 4H5';

function Slide({ clip, active, near, auto, muted, onMute, onLike, onFollow, onShare, onPanel }: { clip: ClipView; active: boolean; near: boolean; auto: RefObject<boolean | null>; muted: boolean; onMute: () => void; onLike: () => void; onFollow: () => void; onShare: () => void; onPanel: (kind: 'comments' | 'report') => void }) {
  const video = useRef<HTMLVideoElement>(null), [paused, setPaused] = useState(true), [broken, setBroken] = useState(false);
  useEffect(() => {
    const el = video.current; if (!el) return;
    if (!active) { el.pause(); el.currentTime = 0; return; }
    // ผู้ที่ตั้งค่าลดการเคลื่อนไหวกดเล่นคลิปแรกเอง จากนั้นคลิปถัดไปเล่นต่อให้
    auto.current ??= !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (auto.current) void el.play().catch(() => setPaused(true));
  }, [active, auto]);
  const toggle = () => { const el = video.current; if (el?.paused) { auto.current = true; void el.play().catch(() => setPaused(true)); } else el?.pause(); };
  return (
    <article data-clip={clip.id} aria-label={`วิดีโอของ ${clip.designer.name}`} className="relative mx-auto h-full w-full snap-start snap-always overflow-hidden bg-ink md:aspect-9/16 md:w-auto md:rounded-card">
      <video ref={video} src={clip.videoUrl} muted={muted} loop playsInline preload={near ? 'auto' : 'none'} onPlay={() => setPaused(false)} onPause={() => setPaused(true)} onError={() => setBroken(true)} className="size-full object-contain" />
      <button type="button" onClick={toggle} aria-label={paused ? 'เล่นวิดีโอ' : 'หยุดวิดีโอ'} className="absolute inset-0 grid place-items-center focus-visible:-outline-offset-4">{broken ? <span className="rounded-field bg-ink/70 px-4 py-2 text-white">เปิดวิดีโอนี้ไม่ได้</span> : active && paused && <span aria-hidden className="grid size-16 place-items-center rounded-full bg-ink/60 text-white"><svg viewBox="0 0 24 24" className="size-8" fill="currentColor"><path d="M8 5v14l11-7Z" /></svg></span>}</button>
      <button type="button" onClick={onMute} className="absolute right-3 top-18 rounded-full md:top-3 bg-ink/60 px-3.5 py-2 text-sm font-semibold text-white hover:bg-ink/80">{muted ? 'เปิดเสียง' : 'ปิดเสียง'}</button>
      <div className="absolute bottom-40 right-3 grid gap-3">
        <button type="button" className={rail} onClick={onLike} aria-pressed={clip.liked} aria-label={`ถูกใจ ${clip.likes}`}><span className={`${round} ${clip.liked ? 'bg-white! text-like!' : ''}`}><Icon d={HEART} filled={clip.liked} /></span>{clip.likes}</button>
        <button type="button" className={rail} onClick={() => onPanel('comments')} aria-label={`ความคิดเห็น ${clip.comments}`}><span className={round}><Icon d={TALK} /></span>{clip.comments}</button>
        <button type="button" className={rail} onClick={onShare} aria-label={`แชร์ ${clip.shares}`}><span className={round}><Icon d={SHARE} /></span>{clip.shares}</button>
        {!clip.mine && <button type="button" className={rail} onClick={() => onPanel('report')} aria-label="รายงานวิดีโอนี้"><span className={round}><Icon d={MORE} /></span></button>}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 grid gap-2 bg-linear-to-t from-ink/90 to-transparent px-4 pb-4 pt-16 text-white [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <p className="flex flex-wrap items-center gap-3 pr-14"><Link className="font-semibold" href={`/designers/${clip.designer.id}`}>{clip.designer.name}</Link>{!clip.mine && <button type="button" onClick={onFollow} aria-pressed={clip.following} className={`rounded-full px-3 py-1 text-sm font-semibold ${clip.following ? 'bg-white/20' : 'bg-white text-ink'}`}>{clip.following ? '✓ กำลังติดตาม' : 'ติดตาม'}</button>}</p>
        <p className="line-clamp-3 pr-14 wrap-anywhere">{clip.caption}</p>
        {clip.product && <ProductCard d={clip.product} />}
      </div>
    </article>
  );
}

export function VideoFeed({ initial, hasMore, following, missing }: { initial: ClipView[]; hasMore: boolean; following: boolean; missing: boolean }) {
  const [items, setItems] = useState(initial), [at, setAt] = useState(0), [muted, setMuted] = useState(true), [note, setNote] = useState(missing ? 'ไม่พบวิดีโอในลิงก์นี้ จึงแสดงวิดีโอแนะนำแทน' : ''), [panel, setPanel] = useState<{ id: string; kind: 'comments' | 'report' } | null>(null);
  const [, start] = useTransition(), box = useRef<HTMLDivElement>(null), auto = useRef<boolean | null>(null), next = useRef({ page: 2, more: hasMore, busy: false });
  const patch = useCallback((match: (c: ClipView) => boolean, change: (c: ClipView) => ClipView) => setItems((v) => v.map((c) => (match(c) ? change(c) : c))), []);

  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(''), 4000); return () => clearTimeout(t); }, [note]);
  useEffect(() => {
    const root = box.current; if (!root) return;
    const seen = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) setAt([...root.children].indexOf(e.target)); }, { root, threshold: 0.6 });
    for (const el of root.children) seen.observe(el);
    return () => seen.disconnect();
  }, [items.length]);
  // ใกล้หมดแล้วโหลดเพิ่ม
  useEffect(() => {
    const n = next.current; if (at < items.length - 2 || !n.more || n.busy) return;
    n.busy = true;
    void loadClips(n.page, following).then((r) => {
      if (r.data) { const { items: more, hasMore } = r.data; n.page++; n.more = hasMore; setItems((v) => [...v, ...more.filter((c) => !v.some((x) => x.id === c.id))]); } else { n.more = false; setNote(r.error ?? ''); }
    }, () => setNote('โหลดวิดีโอเพิ่มไม่สำเร็จ')).finally(() => { n.busy = false; });
  }, [at, items.length, following]);

  /** แสดงผลทันที ถ้าไม่สำเร็จคืนค่าเดิม */
  const attempt = (work: () => Promise<{ error?: string }>, undo: () => void) => start(async () => { const r = await work(); if (r.error) { undo(); setNote(r.error); } });
  const like = (c: ClipView) => { const set = (on: boolean) => patch((x) => x.id === c.id && x.liked !== on, (x) => ({ ...x, liked: on, likes: x.likes + (on ? 1 : -1) })); set(!c.liked); attempt(() => likeClip(c.id, !c.liked), () => set(c.liked)); };
  const follow = (c: ClipView) => { const set = (on: boolean) => patch((x) => x.designer.id === c.designer.id, (x) => ({ ...x, following: on })); set(!c.following); attempt(() => followFromClip(c.id, c.designer.id, !c.following), () => set(c.following)); };
  const share = async (c: ClipView) => {
    const url = `${location.origin}/videos?v=${c.id}`, device = matchMedia('(pointer: coarse)').matches && !!navigator.share;
    try { if (device) await navigator.share({ title: c.caption, url }); else { await navigator.clipboard.writeText(url); setNote('คัดลอกลิงก์แล้ว'); } }
    catch (e) { if (!device) setNote(url); else if ((e as Error).name !== 'AbortError') setNote('แชร์ไม่สำเร็จ'); return; }
    const r = await shareClip(c.id, device ? 'device' : 'copy'); if (!r.error) patch((x) => x.id === c.id, (x) => ({ ...x, shares: x.shares + 1 }));
  };
  const go = (by: number) => box.current?.children[at + by]?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  const open = panel && items.find((c) => c.id === panel.id);

  return (
    <div className="fixed inset-0 z-40 bg-ink md:static md:z-auto md:bg-transparent">
      <nav className="absolute inset-x-0 top-0 z-10 flex items-center gap-4 bg-linear-to-b from-ink/80 to-transparent px-4 pb-6 pt-4 text-white md:static md:justify-center md:bg-none md:p-0 md:pb-3 md:text-ink" aria-label="เลือกฟีดวิดีโอ">
        <Link href="/" className="text-2xl leading-none md:hidden" aria-label="กลับไปฟีด">‹</Link>
        {([[false, 'แนะนำ'], [true, 'กำลังติดตาม']] as const).map(([on, label]) => <Link key={label} href={on ? '/videos?following=1' : '/videos'} aria-current={on === following ? 'page' : undefined} className={`border-b-3 px-1 py-1 font-display font-bold ${on === following ? 'border-current' : 'border-transparent opacity-75'}`}>{label}</Link>)}
      </nav>
      <div className="relative h-full md:h-[calc(100dvh-9rem)] md:min-h-120">
        {items.length ? <div ref={box} tabIndex={0} role="feed" aria-label="วิดีโอสั้น เลื่อนขึ้นลงเพื่อเปลี่ยนวิดีโอ" className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] md:grid md:auto-rows-[100%] md:gap-4">
          {items.map((c, i) => <Slide key={c.id} clip={c} active={i === at && !panel} near={Math.abs(i - at) <= 1} auto={auto} muted={muted} onMute={() => setMuted((v) => !v)} onLike={() => like(c)} onFollow={() => follow(c)} onShare={() => void share(c)} onPanel={(kind) => setPanel({ id: c.id, kind })} />)}</div>
          : <div className="grid h-full place-content-center justify-items-center gap-4 px-6 text-center text-white md:text-ink"><p>{following ? 'ยังไม่มีวิดีโอจากดีไซเนอร์ที่คุณติดตาม' : 'ยังไม่มีวิดีโอ'}</p><Link className="btn" href={following ? '/videos' : '/'}>{following ? 'ดูวิดีโอแนะนำ' : 'ดูฟีดผลงาน'}</Link></div>}
        {items.length > 1 && <div className="absolute right-0 top-1/2 hidden -translate-y-1/2 gap-3 md:grid"><button type="button" className="btn-alt" disabled={at === 0} onClick={() => go(-1)}>ก่อนหน้า</button><button type="button" className="btn-alt" disabled={at >= items.length - 1} onClick={() => go(1)}>ถัดไป</button></div>}
        <p role="status" className="pointer-events-none absolute inset-x-4 top-32 z-10 md:top-16 text-center">{note && <span className="inline-block rounded-field bg-white px-4 py-2 text-ink wrap-anywhere">{note}</span>}</p>
      </div>
      {open && panel && <ClipPanel clip={open} kind={panel.kind} onClose={() => setPanel(null)} onCount={(n) => patch((x) => x.id === open.id, (x) => ({ ...x, comments: n }))} />}
    </div>
  );
}
