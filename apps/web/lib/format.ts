export const baht = (satang: number) => '฿' + (satang / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
/** ค่าของ input type=date ตามเวลาไทย */
export const dateInput = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
export const thaiDate = (iso: string) => new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' });
/** รูปแบบและไซซ์ที่เลือก ค่าว่างเมื่อสินค้ามีแบบเดียว */
export const option = (o: { variant: string | null; size: string | null }) => [o.variant, o.size && `ไซซ์ ${o.size}`].filter(Boolean).join(' · ');
/** จำนวนพร้อมรูปแบบและไซซ์ ถ้ามี */
export const pieces = (o: { quantity: number; variant: string | null; size: string | null }) => [`${o.quantity} ชิ้น`, option(o)].filter(Boolean).join(' · ');
export const thaiDateTime = (iso: string) => new Date(iso).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' });
export const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
