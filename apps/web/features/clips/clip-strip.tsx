import type { ClipView } from '@printdrop/shared';
import Link from 'next/link';

/** แถววิดีโอในหน้าสินค้าและโปรไฟล์ กดแล้วเปิดดูในหน้าวิดีโอ */
export const ClipStrip = ({ items }: { items: ClipView[] }) => <ul className="flex gap-4 overflow-x-auto pb-2">{items.map((c) => <li key={c.id} className="w-36 shrink-0"><Link href={`/videos?v=${c.id}`} className="grid gap-2" aria-label={`ดูวิดีโอ ${c.caption}`}><span className="relative block"><video src={`${c.videoUrl}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} className="aspect-9/16 w-full rounded-field bg-ink object-cover" /><span aria-hidden className="absolute bottom-2 left-2 rounded-full bg-ink/70 px-2.5 py-0.5 text-sm font-semibold text-white">♥ {c.likes}</span></span><span className="line-clamp-2 text-sm">{c.caption}</span></Link></li>)}</ul>;
