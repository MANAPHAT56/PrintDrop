'use client';
import { CONTACT_CHANNELS, type ShopContacts } from '@printdrop/shared';
import { countContact } from '@/lib/actions';

const LABEL = { facebook: 'Facebook', instagram: 'Instagram', line: 'LINE', website: 'เว็บไซต์ร้าน', phone: 'โทร' };
/** ช่องทางติดต่อของร้าน นับจำนวนครั้งที่กด ไม่เก็บว่าใครกด */
export function ContactLinks({ shopId, contacts }: { shopId: string; contacts: ShopContacts }) {
  const shown = CONTACT_CHANNELS.filter((k) => contacts[k]);
  if (!shown.length) return <p className="text-gray">ร้านยังไม่ได้ใส่ช่องทางติดต่อ</p>;
  return <div className="flex flex-wrap gap-3">{shown.map((k) => <a key={k} className="btn-alt" onClick={() => void countContact(shopId, k)} {...(k === 'phone' ? { href: `tel:${contacts.phone.replace(/[^\d+]/g, '')}` } : { href: contacts[k], target: '_blank', rel: 'noopener noreferrer nofollow ugc' })}>{k === 'phone' ? `โทร ${contacts.phone}` : LABEL[k]}</a>)}</div>;
}
