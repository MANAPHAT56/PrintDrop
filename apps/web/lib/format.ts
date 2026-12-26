export const baht = (satang: number) => '฿' + (satang / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
export const thaiDate = (iso: string) => new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' });
