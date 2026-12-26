import type { Metadata } from 'next';
import { AdminStudio } from '@/features/studio/admin';
import { BecomeDesigner } from '@/features/studio/become-designer';
import { DesignerStudio } from '@/features/studio/designer';
import { ShopStudio } from '@/features/studio/shop';
import { getMe, requireMe } from '@/lib/api';
import { STUDIO_LABEL } from '@/lib/studio-label';

export async function generateMetadata(): Promise<Metadata> { const me = await getMe(); return me ? { title: STUDIO_LABEL[me.role] } : {}; }
export default async function Studio({ searchParams }: PageProps<'/studio'>) {
  const n = Number((await searchParams).page), page = Number.isInteger(n) && n > 0 && n <= 1000 ? n : 1;
  const { role, name } = await requireMe('/studio');
  if (role === 'BUYER') return <BecomeDesigner name={name} />;
  return <><h1 className="pt-4">{role === 'DESIGNER' ? STUDIO_LABEL[role] : `${STUDIO_LABEL[role]}: ${name}`}</h1>{role === 'DESIGNER' ? <DesignerStudio page={page} /> : role === 'SHOP' ? <ShopStudio /> : <AdminStudio />}</>;
}
