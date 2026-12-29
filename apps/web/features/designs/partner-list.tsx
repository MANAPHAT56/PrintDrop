import type { Partner } from '@printdrop/shared';
import Link from 'next/link';

/** คู่ร่วมงานที่ร้านยืนยันแล้ว กดเข้าไปดูแกลเลอรี่งานที่ทำด้วยกัน */
export const PartnerList = ({ items, href }: { items: Partner[]; href: (id: string) => string }) => (
  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <li key={p.id}><Link href={href(p.id)} className="block rounded-card bg-white p-3 hover:bg-soft">
    <span className="flex aspect-4/3 gap-1 overflow-hidden rounded-field bg-line">{p.covers.map((src, i) => <img key={i} src={src} alt="" className="h-full min-w-0 flex-1 object-cover" loading="lazy" />)}</span>
    <span className="block px-1 pt-3"><b className="block wrap-anywhere">{p.name}</b><span className="text-sm text-gray">ส่งสำเร็จด้วยกัน {p.projects} งาน</span> <span className="link text-sm">ดูแกลเลอรี่</span></span></Link></li>)}</ul>
);
