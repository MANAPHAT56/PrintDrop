'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';

const arrow = 'absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-white text-xl font-bold leading-none pointer-coarse:hidden';
/** ภาพเลื่อนดูได้ ปัดบนมือถือ กดลูกศรบนคอม หรือโฟกัสแล้วใช้ปุ่มลูกศรบนคีย์บอร์ด */
export function Gallery({ images, name, href, className = 'aspect-square rounded-card' }: { images: string[]; name: string; href?: string; className?: string }) {
  const track = useRef<HTMLDivElement>(null), [at, setAt] = useState(0), many = images.length > 1;
  const go = (n: number) => { const el = track.current; if (el) el.scrollTo({ left: n * el.clientWidth }); };
  const slide = (src: string, i: number) => <img src={src} alt={many ? `${name} ภาพที่ ${i + 1} จาก ${images.length}` : name} className="size-full object-cover" loading={i || href ? 'lazy' : undefined} draggable={false} />;
  return (
    <div className={`relative w-full overflow-hidden border border-line bg-line ${className}`}>
      <div ref={track} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} {...(many ? { tabIndex: 0, role: 'group', 'aria-label': `ภาพของ ${name} ${images.length} ภาพ เลื่อนดูได้` } : {})}
        className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] focus-visible:-outline-offset-3 motion-safe:scroll-smooth">
        {images.map((src, i) => href ? <Link key={src} href={href} tabIndex={i ? -1 : undefined} className="size-full shrink-0 snap-center snap-always focus-visible:-outline-offset-3">{slide(src, i)}</Link> : <div key={src} className="size-full shrink-0 snap-center snap-always">{slide(src, i)}</div>)}
      </div>
      {many && <>
        {at > 0 && <button type="button" className={`${arrow} left-3`} onClick={() => go(at - 1)} aria-label={`ภาพก่อนหน้าของ ${name}`}>‹</button>}
        {at < images.length - 1 && <button type="button" className={`${arrow} right-3`} onClick={() => go(at + 1)} aria-label={`ภาพถัดไปของ ${name}`}>›</button>}
        <span aria-hidden className="pointer-events-none absolute right-3 top-3 rounded-full bg-ink/70 px-2.5 py-0.5 text-sm font-semibold text-white">{at + 1}/{images.length}</span>
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center"><span className="flex gap-1.5 rounded-full bg-ink/50 px-2 py-1.5">{images.map((src, i) => <span key={src} className={`size-1.5 rounded-full ${i === at ? 'bg-white' : 'bg-white/45'}`} />)}</span></span>
      </>}
    </div>
  );
}
