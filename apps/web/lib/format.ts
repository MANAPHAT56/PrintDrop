export const baht = (satang: number) => '฿' + (satang / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
/** ค่าของ input type=date ตามเวลาไทย */
export const dateInput = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
export const thaiDate = (iso: string) => new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' });
