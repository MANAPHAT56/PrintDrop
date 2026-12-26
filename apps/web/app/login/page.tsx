import type { Me } from '@printdrop/shared';
import type { Metadata } from 'next';
import { ActionForm } from '@/components/ui/action-form';
import { devLogin } from '@/lib/actions';
import { api, orNull } from '@/lib/api';

export const metadata: Metadata = { title: 'เข้าสู่ระบบ' };
const roles = { BUYER: 'ผู้ซื้อ', DESIGNER: 'ดีไซเนอร์', SHOP: 'ร้านผลิต', ADMIN: 'ทีมงาน' };
export default async function Login({ searchParams }: PageProps<'/login'>) {
  const next = (await searchParams).next, users = await orNull(api<Me[]>('/auth/dev-users'));
  return (
    <section className="panel mt-4"><h1 className="mb-2">เข้าสู่ระบบ</h1>
      {users ? <><p className="mb-5 text-gray">โหมดพัฒนา: เลือกบัญชีตัวอย่างเพื่อทดลองแต่ละบทบาท ไม่ต้องใช้รหัสผ่าน</p>
        <ul className="grid gap-3 sm:grid-cols-2">{users.map((u) => <li key={u.id}><ActionForm action={devLogin} className="" fields={{ userId: u.id, next: typeof next === 'string' ? next : '/' }} tone="btn-alt w-full" submit={`${u.name} (${roles[u.role]})`} /></li>)}</ul></> : <p>ระบบสมาชิกยังไม่เปิดใช้งาน</p>}
    </section>
  );
}
