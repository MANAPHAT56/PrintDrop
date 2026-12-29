import type { SizeCount } from '@printdrop/shared';

/** จำนวนที่จ่ายแล้วแยกตามไซซ์ ให้ร้านใช้เตรียมผลิต */
export const SizeCounts = ({ items }: { items: SizeCount[] }) => items.length > 0 && <p className="w-full text-sm">แยกตามไซซ์: {items.map((s, i) => <span key={s.size}>{i > 0 && ', '}<b>{s.size}</b> {s.quantity} ชิ้น</span>)}</p>;
