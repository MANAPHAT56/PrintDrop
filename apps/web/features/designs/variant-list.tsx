import type { Variant } from '@printdrop/shared';
import Link from 'next/link';

const chip = 'flex items-center gap-2 rounded-field border p-2 pr-4', plain = 'border-line bg-white';
const Cover = ({ v }: { v: Variant }) => v.imageUrl && <img src={v.imageUrl} alt="" className="size-10 rounded-field bg-line object-cover" />;
/** กดแล้วดูภาพของรูปแบบนั้น และส่งต่อไปหน้าจอง */
export const VariantLinks = ({ items, slug, selected }: { items: Variant[]; slug: string; selected?: string }) => (
  <nav aria-label="รูปแบบสินค้า"><p className="mb-2">รูปแบบ{selected ? <>: <b>{selected}</b></> : ` ${items.length} แบบ`}</p>
    <ul className="flex flex-wrap gap-2">{items.map((v) => { const on = v.name === selected; return <li key={v.name}><Link href={on ? `/designs/${slug}` : `/designs/${slug}?variant=${encodeURIComponent(v.name)}`} replace scroll={false} aria-current={on || undefined} className={`${chip} ${on ? 'border-accent bg-soft font-semibold' : plain}`}><Cover v={v} />{v.name}</Link></li>; })}</ul></nav>
);
/** ให้ทีมงานตรวจชื่อและภาพของทุกรูปแบบ */
export const VariantList = ({ items }: { items: Variant[] }) => items.length > 0 && <ul className="mt-2 flex flex-wrap gap-2 text-sm" aria-label="รูปแบบสินค้า">{items.map((v) => <li key={v.name} className={`${chip} ${plain}`}>{v.imageUrl ? <a href={v.imageUrl} target="_blank" rel="noreferrer" aria-label={`ดูภาพรูปแบบ ${v.name}`}><Cover v={v} /></a> : null}{v.name}</li>)}</ul>;
