import { MAX_QUANTITY, type PremiumField, type PremiumShop } from '@printdrop/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Panel } from '@/components/ui';
import { ActionForm } from '@/components/ui/action-form';
import { ContactLinks } from '@/features/premium/contact-links';
import { FileField } from '@/features/premium/file-field';
import { sendPremiumRequest } from '@/lib/actions';
import { api, orNull, requireMe } from '@/lib/api';

export const metadata: Metadata = { title: 'ขอใบเสนอราคา' };
function Field({ f }: { f: PremiumField }) {
  const name = `f_${f.id}`, common = { name, required: f.required }, label = `${f.label}${f.required ? '' : ' (ไม่บังคับ)'}`;
  switch (f.type) {
    case 'FILE': return <FileField name={name} label={f.label} required={f.required} />;
    case 'LONGTEXT': return <label>{label}<textarea {...common} rows={4} maxLength={1000} /></label>;
    case 'CHOICE': return <label>{label}<select {...common} defaultValue=""><option value="" disabled={f.required}>เลือก</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select></label>;
    case 'NUMBER': return <label>{label}<input {...common} type="number" step="any" /></label>;
    case 'DATE': return <label>{label}<input {...common} type="date" /></label>;
    default: return <label>{label}<input {...common} maxLength={200} /></label>;
  }
}
export default async function RequestQuote({ params, searchParams }: PageProps<'/premium/request/[shopId]'>) {
  const { shopId } = await params, postId = String((await searchParams).post ?? ''), id = encodeURIComponent(shopId);
  const me = await requireMe(`/premium/request/${id}${postId ? `?post=${encodeURIComponent(postId)}` : ''}`), s = await orNull(api<PremiumShop>(`/premium/shops/${id}`)); if (!s) notFound();
  const t = s.template, post = s.posts.find((p) => p.id === postId);
  return (
    <>
      <p className="pt-4"><Link className="link" href={`/shops/${s.shop.id}`}>{s.shop.name}</Link></p>
      <h1 className="mt-2">ขอใบเสนอราคา</h1>
      {s.mine && <p className="mt-2 text-gray" role="status">นี่คือแบบฟอร์มที่ลูกค้าเห็น {!t?.open && 'ตอนนี้ปิดรับคำขออยู่ '}<Link className="link" href="/studio/premium#template">แก้แบบฟอร์ม</Link></p>}
      {me.role === 'ADMIN' ? <p className="panel mt-4">บัญชีทีมงานส่งคำขอไม่ได้</p> : !t ? <Panel title="ร้านนี้ปิดรับคำขออยู่"><p className="mb-4 text-gray">ติดต่อร้านโดยตรงได้</p><ContactLinks shopId={s.shop.id} contacts={s.shop.contacts} /></Panel> :
        <section className="panel mt-5">
          {post && <div className="mb-5 flex items-center gap-4"><img src={post.images[0]} alt="" className="size-20 rounded-field bg-line object-cover" /><p className="wrap-anywhere">อ้างอิงผลงาน<br /><b>{post.title}</b></p></div>}
          {t.note && <p className="mb-5 whitespace-pre-line rounded-field bg-white p-4 wrap-anywhere">{t.note}</p>}
          {/* เจ้าของร้านดูตัวอย่างได้อย่างเดียว */}
          <fieldset disabled={s.mine} className="min-w-0"><ActionForm action={sendPremiumRequest} fields={{ shopId: s.shop.id, revision: String(t.revision), ...(post ? { postId: post.id } : {}) }} submit="ส่งคำขอ">
            <label>จำนวน (ขั้นต่ำ {t.minQuantity.toLocaleString('en-US')} ชิ้น)<input name="quantity" type="number" min={t.minQuantity} max={MAX_QUANTITY} required /></label>
            {t.fields.map((f) => <Field key={f.id} f={f} />)}
            <label>ช่องทางติดต่อกลับ (ไม่บังคับ ร้านนี้เห็นเท่านั้น)<input name="contact" maxLength={100} placeholder="เช่น LINE ID หรือเบอร์โทร" /></label>
            <p className="text-sm text-gray">คำขอนี้ยังไม่ใช่คำสั่งซื้อและไม่มีค่าใช้จ่าย ตกลงราคาแล้วจ่ายกับร้านเอง PrintDrop ไม่ได้ถือเงินและคืนเงินให้ไม่ได้</p>
          </ActionForm></fieldset></section>}
    </>
  );
}
