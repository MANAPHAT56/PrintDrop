import type { Metadata } from 'next';
import { Bai_Jamjuree, IBM_Plex_Sans_Thai } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { logout } from '@/lib/actions';
import { getMe } from '@/lib/api';
import { STUDIO_LABEL } from '@/lib/studio-label';
import './globals.css';

const bai = Bai_Jamjuree({ weight: ['600', '700'], subsets: ['thai', 'latin'], variable: '--font-bai' });
const plex = IBM_Plex_Sans_Thai({ weight: ['400', '600'], subsets: ['thai', 'latin'], variable: '--font-plex' });
export const metadata: Metadata = { title: { default: 'PrintDrop', template: '%s | PrintDrop' }, description: 'พรีออเดอร์ฟิกเกอร์และของสะสมพิมพ์ 3D จากดีไซเนอร์อิสระ' };

export default async function Layout({ children }: { children: ReactNode }) {
  const me = await getMe();
  return (
    <html lang="th" className={`${bai.variable} ${plex.variable}`}>
      <body>
        <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
          <Link href="/" className="mr-auto font-display text-xl font-bold">PrintDrop</Link>
          <nav className="flex flex-wrap gap-5"><Link href="/">ฟีด</Link><Link href="/shops">ร้านผลิต</Link>{me && <Link href="/orders">คำสั่งซื้อ</Link>}{me && <Link href="/studio">{STUDIO_LABEL[me.role]}</Link>}{me?.role === 'DESIGNER' && <Link href={`/designers/${me.id}`}>โปรไฟล์</Link>}{me?.role === 'SHOP' && <Link href="/shops/mine">โปรไฟล์</Link>}</nav>
          {me ? <form action={logout} className="flex items-center gap-3"><span className="text-sm text-gray">{me.name}</span><button className="btn-alt">ออก</button></form> : <Link href="/login" className="btn-alt">เข้าสู่ระบบ</Link>}
        </header>
        <main className="mx-auto min-h-[70vh] max-w-6xl px-5 pb-16">{children}</main>
        <footer className="bg-ink px-5 py-8 text-center text-sm text-line">ระบบอยู่ระหว่างพัฒนา การชำระเงินเป็นแบบจำลอง ไม่มีการตัดเงินจริง · <Link className="link" href="/credits">เครดิตภาพ</Link></footer>
      </body>
    </html>
  );
}
