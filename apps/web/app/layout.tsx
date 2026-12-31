import type { Metadata } from 'next';
import { IBM_Plex_Sans_Thai, Kodchasan } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Drip } from '@/components/ui/drip';
import { logout } from '@/lib/actions';
import { getMe } from '@/lib/api';
import { hireOn } from '@/lib/hire';
import { paymentNote } from '@/lib/payments';
import { premiumOn } from '@/lib/premium';
import { STUDIO_LABEL } from '@/lib/studio-label';
import './globals.css';

const head = Kodchasan({ weight: ['600', '700'], subsets: ['thai', 'latin'], variable: '--font-head' });
const plex = IBM_Plex_Sans_Thai({ weight: ['400', '600'], subsets: ['thai', 'latin'], variable: '--font-plex' });
export const metadata: Metadata = { title: { default: 'PrintDrop', template: '%s | PrintDrop' }, description: 'พรีออเดอร์ฟิกเกอร์ ของสะสมพิมพ์ 3D และเสื้อผ้าจากดีไซเนอร์อิสระ' };

export default async function Layout({ children }: { children: ReactNode }) {
  const [me, note] = await Promise.all([getMe(), paymentNote()]);
  return (
    <html lang="th" className={`${head.variable} ${plex.variable}`}>
      <body>
        <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
          <Link href="/" className="mr-auto flex items-center gap-2 font-display text-xl font-bold"><Drip />PrintDrop</Link>
          <nav className="-mx-3 flex flex-wrap sm:mx-0"><Link className="nav-link" href="/">ฟีด</Link><Link className="nav-link" href="/videos">วิดีโอ</Link><Link className="nav-link" href="/shops">ร้านผลิต</Link>{premiumOn && <Link className="nav-link" href="/premium">ของพรีเมียม</Link>}{hireOn && <Link className="nav-link" href="/hire">จ้างผลิต</Link>}{me && me.role !== 'ADMIN' && <Link className="nav-link" href="/orders">คำสั่งซื้อของฉัน</Link>}{me && <Link className="nav-link" href="/studio">{STUDIO_LABEL[me.role]}</Link>}{me?.role === 'DESIGNER' && <Link className="nav-link" href={`/designers/${me.id}`}>โปรไฟล์</Link>}{me?.role === 'SHOP' && <Link className="nav-link" href="/shops/mine">โปรไฟล์</Link>}</nav>
          {me ? <form action={logout} className="flex items-center gap-3"><span className="text-sm text-gray">{me.name}</span><button className="btn-alt text-sm">ออก</button></form> : <Link href="/login" className="btn-alt">เข้าสู่ระบบ</Link>}
        </header>
        <main className="mx-auto min-h-[70vh] max-w-6xl px-5 pb-16">{children}</main>
        <footer className="px-5 py-10 text-center text-sm text-gray">ระบบอยู่ระหว่างพัฒนา{note && ` · ${note}`} · <Link className="link" href="/credits">เครดิตภาพ</Link></footer>
      </body>
    </html>
  );
}
