import type { OptionCount } from '@printdrop/shared';
import { option } from '@/lib/format';

/** จำนวนที่จ่ายแล้วแยกตามรูปแบบและไซซ์ ให้ร้านใช้เตรียมผลิต */
export const OptionCounts = ({ items }: { items: OptionCount[] }) => items.length > 0 && <p className="w-full text-sm">จ่ายแล้วแยกตามแบบ: {items.map((s, i) => <span key={option(s)}>{i > 0 && ', '}<b>{option(s)}</b> {s.quantity} ชิ้น</span>)}</p>;
