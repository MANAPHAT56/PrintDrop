import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { api, orNull, requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'โปรไฟล์ร้าน' };
/** เมนูโปรไฟล์ของร้าน พาไปหน้าสาธารณะของร้านตัวเอง */
export default async function MyShopPage() {
  if ((await requireMe('/shops/mine')).role !== 'SHOP') notFound();
  const shop = await orNull(api<{ id: string; name: string; verified: boolean }>('/shops/mine')); if (!shop) notFound();
  if (shop.verified) redirect(`/shops/${shop.id}`);
  return <section className="panel mt-4"><h1 className="mb-2 wrap-anywhere">{shop.name}</h1><p className="mb-5 text-gray">โปรไฟล์ร้านจะเปิดให้คนอื่นเห็นหลังทีมงานยืนยันร้าน ระหว่างนี้เตรียมข้อมูลร้านไว้ก่อนได้</p><Link className="btn" href="/studio#shop-profile">แก้ไขข้อมูลร้าน</Link></section>;
}
