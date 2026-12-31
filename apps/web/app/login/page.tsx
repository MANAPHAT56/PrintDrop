import type { Me } from '@printdrop/shared';
import type { Metadata } from 'next';
import { ActionForm } from '@/components/ui/action-form';
import { devLogin } from '@/lib/actions';
import { api, orNull } from '@/lib/api';
import { googleOn, localPath, SITE_URL } from '@/lib/auth';

export const metadata: Metadata = { title: 'เข้าสู่ระบบ' };
const roles = { BUYER: 'ผู้ซื้อ', DESIGNER: 'ดีไซเนอร์', SHOP: 'ร้านผลิต', ADMIN: 'ทีมงาน' };
const errors: Record<string, string> = { cancelled: 'ยกเลิกการเข้าสู่ระบบแล้ว', failed: 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง' };
/** โลโก้ G ใช้สีตามที่ Google กำหนด ห้ามเปลี่ยนตามธีม */
const GoogleMark = () => (
  <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

export default async function Login({ searchParams }: PageProps<'/login'>) {
  const q = await searchParams, next = localPath(typeof q.next === 'string' ? q.next : '/'), error = typeof q.error === 'string' ? errors[q.error] : undefined;
  const users = await orNull(api<Me[]>('/auth/dev-users'));
  return (
    <section className="panel mt-4"><h1 className="mb-2">เข้าสู่ระบบ</h1>
      {error && <p role="alert" className="mb-4 text-bad">{error}</p>}
      {googleOn && <>
        <p className="mb-5 text-gray">ใช้บัญชี Google ได้เลย ครั้งแรกระบบจะสมัครสมาชิกให้</p>
        {/* ต้องเป็น a และใช้ที่อยู่เต็ม เพราะ Link จะโหลดล่วงหน้า และ cookie ต้องอยู่โดเมนเดียวกับที่ Google พากลับมา */}
        <a href={`${SITE_URL}/auth/google?next=${encodeURIComponent(next)}`} className="inline-flex w-full items-center justify-center gap-3 rounded-full border border-[#747775] bg-white px-6 py-2.5 font-semibold text-[#1F1F1F] hover:bg-gray-50 sm:w-auto"><GoogleMark />เข้าสู่ระบบด้วย Google</a>
        <p className="mt-3 text-sm text-gray">ชื่อในบัญชี Google จะเป็นชื่อที่คนอื่นเห็นใน PrintDrop ส่วนอีเมลไม่แสดงให้ใครเห็น</p>
      </>}
      {users && <div className={googleOn ? 'mt-8' : ''}><p className="mb-5 text-gray">โหมดพัฒนา: เลือกบัญชีตัวอย่างเพื่อทดลองแต่ละบทบาท ไม่ต้องใช้รหัสผ่าน</p>
        <ul className="grid gap-3 sm:grid-cols-2">{users.map((u) => <li key={u.id}><ActionForm action={devLogin} className="" fields={{ userId: u.id, next }} tone="btn-alt w-full" submit={`${u.name} (${roles[u.role]})`} /></li>)}</ul></div>}
      {!googleOn && !users && <p>ระบบสมาชิกยังไม่เปิดใช้งาน</p>}
    </section>
  );
}
