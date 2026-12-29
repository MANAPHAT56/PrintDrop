import type { DesignDetail } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Meter } from '@/components/ui';
import { CheckoutForm } from '@/features/orders/checkout-form';
import { api, orNull, requireMe } from '@/lib/api';
import { baht } from '@/lib/format';

export const metadata: Metadata = { title: 'Checkout' };
export default async function Checkout({ params }: PageProps<'/checkout/[slug]'>) {
  const { slug } = await params; await requireMe(`/checkout/${slug}`);
  const d = await orNull(api<DesignDetail>(`/designs/${encodeURIComponent(slug)}`)); if (!d) notFound();
  if (!d.campaign?.open) return <section className="panel mt-4"><h1 className="mb-4">ผลงานนี้ไม่ได้เปิดจอง</h1><Link className="btn" href="/?status=PREORDER">ดูแคมเปญที่เปิดจอง</Link></section>;
  if (d.mine || d.campaign.producing || d.campaign.staff) return <section className="panel mt-4"><h1 className="mb-2">{d.mine ? 'จองผลงานของตัวเองไม่ได้' : d.campaign.staff ? 'บัญชีทีมงานจองสินค้าไม่ได้' : 'จองงานที่ร้านของคุณผลิตไม่ได้'}</h1><p className="mb-4">เพื่อให้ยอดจองมาจากผู้ซื้อจริง</p><Link className="btn" href={`/designs/${d.slug}`}>กลับไปที่ผลงาน</Link></section>;
  return (
    <><h1 className="py-4">Checkout</h1><div className="grid items-start gap-6 md:grid-cols-2"><section className="panel"><CheckoutForm campaignId={d.campaign.id} priceSatang={d.campaign.priceSatang} sizes={d.sizes} /></section>
      <section className="panel md:order-first"><img src={d.imageUrl} alt="" className="mb-3 aspect-4/3 w-full rounded-field bg-line object-cover" /><h2>{d.name}</h2><p>{baht(d.campaign.priceSatang)} ต่อชิ้น</p><Meter paid={d.campaign.paid} goal={d.campaign.goal} />{d.sizes.length > 0 && d.files.length > 0 && <p className="mb-2 text-sm"><Link className="link" href={`/designs/${d.slug}`}>ดูไฟล์รายละเอียดก่อนเลือกไซซ์</Link></p>}<p className="text-sm text-gray">ระบบจำลอง ไม่มีการตัดเงินจริง</p></section></div></>
  );
}
