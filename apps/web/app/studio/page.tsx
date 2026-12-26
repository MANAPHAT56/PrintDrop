import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminStudio } from '@/features/studio/admin';
import { DesignerStudio } from '@/features/studio/designer';
import { ShopStudio } from '@/features/studio/shop';
import { requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'หลังบ้าน' };
export default async function Studio() {
  const { role, name } = await requireMe('/studio');
  if (role === 'BUYER') redirect('/orders');
  return <><h1 className="pt-4">หลังบ้าน: {name}</h1>{role === 'DESIGNER' ? <DesignerStudio /> : role === 'SHOP' ? <ShopStudio /> : <AdminStudio />}</>;
}
