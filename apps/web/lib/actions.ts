'use server';
import type { ActionState } from '@/components/ui/action-form';
import type { ContactChannel, PremiumTemplateInput } from '@printdrop/shared';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError } from './api';
import { cookieOptions, localPath, REFRESH, revokeSession, SESSION } from './auth';
import { premiumOn } from './premium';

const str = (d: FormData, k: string) => String(d.get(k) ?? '').trim(), seg = (d: FormData, k: string) => encodeURIComponent(str(d, k));

async function run(work: () => Promise<unknown>, ok?: string, next?: string): Promise<ActionState> {
  try { await work(); }
  catch (e) {
    if (!(e instanceof ApiError)) throw e;
    if (e.status === 401) redirect(`/login?next=${encodeURIComponent(next ?? '/')}`);
    return { error: e.message };
  }
  revalidatePath('/', 'layout');
  return { ok };
}

export async function devLogin(_: ActionState, d: FormData): Promise<ActionState> {
  let token = '';
  const r = await run(async () => { token = (await api<{ token: string }>('/auth/dev-login', { method: 'POST', body: { userId: str(d, 'userId') } })).token; });
  if (r?.error) return r;
  const jar = await cookies();
  jar.set(SESSION, token, cookieOptions(8 * 3600)); jar.delete(REFRESH);
  redirect(localPath(str(d, 'next')));
}
export async function logout() {
  const jar = await cookies(), token = jar.get(SESSION)?.value;
  if (token && jar.has(REFRESH)) await revokeSession(token);
  jar.delete(SESSION); jar.delete(REFRESH); redirect('/');
}

const toggle = (path: string) => async (_: ActionState, d: FormData) => run(() => api(path.replace(':id', seg(d, 'id')), { method: d.get('on') === '1' ? 'DELETE' : 'PUT' }), undefined, localPath(str(d, 'next')));
export async function toggleLike(p: ActionState, d: FormData) { return toggle('/designs/:id/like')(p, d); }
export async function toggleInterest(p: ActionState, d: FormData) { return toggle('/designs/:id/interest')(p, d); }
export async function toggleProduction(p: ActionState, d: FormData) { return toggle('/designs/:id/production-interest')(p, d); }
export async function toggleFollow(p: ActionState, d: FormData) { return toggle('/designers/:id/follow')(p, d); }
export async function togglePartner(p: ActionState, d: FormData) { return toggle('/shops/mine/partners/:id')(p, d); }
const trophy = (d: FormData) => `/designers/${seg(d, 'designerId')}/trophies/${seg(d, 'trophy')}/revocation`;
export async function revokeTrophy(_: ActionState, d: FormData) { return run(() => api(trophy(d), { method: 'PUT', body: { reason: str(d, 'reason') } })); }
export async function restoreTrophy(_: ActionState, d: FormData) { return run(() => api(trophy(d), { method: 'DELETE' })); }
export async function addComment(_: ActionState, d: FormData) { return run(() => api(`/designs/${seg(d, 'id')}/comments`, { method: 'POST', body: { text: str(d, 'text') } }), 'โพสต์แล้ว', localPath(str(d, 'next'))); }
export async function deleteComment(_: ActionState, d: FormData) { return run(() => api(`/comments/${seg(d, 'id')}`, { method: 'DELETE' })); }
export async function report(_: ActionState, d: FormData) {
  return run(() => api('/reports', { method: 'POST', body: { reason: str(d, 'reason'), detail: str(d, 'detail') || undefined, designId: str(d, 'designId') || undefined, commentId: str(d, 'commentId') || undefined, clipId: str(d, 'clipId') || undefined } }), 'ส่งรายงานแล้ว', localPath(str(d, 'next')));
}
const reported = (d: FormData) => `/reports/${d.get('kind') === 'comment' ? 'comments' : d.get('kind') === 'clip' ? 'clips' : 'designs'}/${seg(d, 'id')}`;
export async function dismissReports(_: ActionState, d: FormData) { return run(() => api(`${reported(d)}/dismiss`, { method: 'POST', body: { before: str(d, 'before') } })); }
export async function hideReported(_: ActionState, d: FormData) { return run(() => api(`${reported(d)}/hide`, { method: 'POST', body: d.get('kind') === 'comment' ? {} : { revision: Number(d.get('revision')), reason: str(d, 'reason') } })); }
export async function countShare(designId: string, channel: string) { try { await api(`/designs/${encodeURIComponent(designId)}/shares`, { method: 'POST', body: { channel } }); } catch (e) { if (!(e instanceof ApiError)) throw e; } }

export async function createOrder(_: ActionState, d: FormData): Promise<ActionState> {
  let to = '';
  const r = await run(async () => { const o = await api<{ id: string; checkoutUrl: string | null }>('/orders', { method: 'POST', body: { campaignId: str(d, 'campaignId'), quantity: Number(d.get('quantity')), size: str(d, 'size') || undefined, variant: str(d, 'variant') || undefined, payMode: str(d, 'payMode'), method: str(d, 'method'), address: str(d, 'address') } }); to = o.checkoutUrl ?? `/orders/${o.id}`; });
  if (r?.error) return r;
  redirect(to);
}
/** กลับไปหน้าจ่ายเงินเดิมของผู้ให้บริการ */
export async function resumePayment(_: ActionState, d: FormData): Promise<ActionState> {
  let url = '';
  const r = await run(async () => { url = (await api<{ url: string }>(`/payments/${seg(d, 'id')}/checkout`, { method: 'POST' })).url; });
  if (r?.error) return r;
  redirect(url);
}
export async function simulatePayment(_: ActionState, d: FormData) { return run(() => api(`/payments/${seg(d, 'id')}/simulate`, { method: 'POST', body: { outcome: str(d, 'outcome') } })); }
export async function requestRefund(_: ActionState, d: FormData) { return run(() => api(`/orders/${seg(d, 'id')}/refund-request`, { method: 'POST', body: { cause: str(d, 'cause'), reason: str(d, 'reason') } })); }
export async function review(_: ActionState, d: FormData) { return run(() => api(`/orders/${seg(d, 'id')}/review`, { method: 'POST', body: { designScore: Number(d.get('designScore')), shopScore: Number(d.get('shopScore')), text: str(d, 'text') } })); }

export async function becomeDesigner(_: ActionState, d: FormData) { return run(() => api('/me/designer', { method: 'POST', body: { bio: str(d, 'bio') } }), undefined, '/studio'); }
/** อัปโหลดหนึ่งภาพ คืน key สำหรับส่งไปกับโพสต์ */
export async function uploadImage(d: FormData): Promise<{ key?: string; error?: string }> {
  const image = new FormData(), file = d.get('image');
  if (!(file instanceof File)) return { error: 'ไม่พบไฟล์ภาพ' };
  image.set('image', file);
  try { return { key: (await api<{ imageKey: string }>('/files/images', { method: 'POST', body: image })).imageKey }; }
  catch (e) { if (e instanceof ApiError) return { error: e.message }; throw e; }
}
/** อัปโหลดไฟล์ส่วนตัวหนึ่งไฟล์ คืน id สำหรับแนบไปกับคำขอหรือโพสต์ */
export async function uploadPrivateFile(d: FormData): Promise<{ id?: string; name?: string; error?: string }> {
  const body = new FormData(), file = d.get('file');
  if (!(file instanceof File)) return { error: 'ไม่พบไฟล์' };
  body.set('file', file);
  try { return await api<{ id: string; name: string }>('/attachments', { method: 'POST', body }); }
  catch (e) { if (e instanceof ApiError) return { error: e.message }; throw e; }
}
/** ส่งเสมอแม้ว่าง เพื่อให้เอาของเดิมออกได้ */
const attached = (d: FormData) => ({ files: d.getAll('files').map(String), links: d.getAll('links').map((v) => String(v).trim()).filter(Boolean) });
/** ชื่อกับภาพปกของรูปแบบส่งมาเป็นคู่ตามลำดับ */
const variants = (d: FormData) => { const covers = d.getAll('variantImage').map(String); return d.getAll('variantName').map((name, i) => ({ name: String(name), image: covers[i] || undefined })); };
const designBody = (d: FormData) => ({ ...attached(d), name: str(d, 'name'), description: str(d, 'description'), category: str(d, 'category'), sizes: d.getAll('sizes').map(String), variants: variants(d), ownsRights: d.get('ownsRights') === 'on', images: d.getAll('images').map(String) });
export async function createDesign(_: ActionState, d: FormData) { return run(() => api('/designs', { method: 'POST', body: designBody(d) }), 'ส่งให้ทีมงานตรวจแล้ว'); }
export async function updateDesign(_: ActionState, d: FormData): Promise<ActionState> {
  const r = await run(() => api(`/designs/${seg(d, 'id')}`, { method: 'PUT', body: designBody(d) }));
  if (r?.error) return r;
  redirect('/studio');
}
export async function deleteDesign(_: ActionState, d: FormData) { return run(() => api(`/designs/${seg(d, 'id')}`, { method: 'DELETE' })); }
export async function advanceDesign(_: ActionState, d: FormData) { return run(() => api(`/designs/${seg(d, 'id')}/advance`, { method: 'POST' })); }
export async function setOpenDate(_: ActionState, d: FormData) { const day = str(d, 'opens'); return run(() => api(`/designs/${seg(d, 'id')}/open-date`, { method: 'PUT', body: { opensAt: day ? new Date(`${day}T00:00:00+07:00`).toISOString() : null } }), day ? 'บันทึกวันเปิดจองแล้ว' : 'ล้างวันเปิดจองแล้ว'); }
export async function moderate(_: ActionState, d: FormData) { return run(() => api(`/designs/${seg(d, 'id')}/moderate`, { method: 'POST', body: { approve: d.get('approve') === '1', revision: Number(d.get('revision')) } })); }
export async function quote(_: ActionState, d: FormData) { return run(() => api(`/designs/${seg(d, 'id')}/quotes`, { method: 'POST', body: { unitCostSatang: Math.round(Number(d.get('cost')) * 100), moq: Number(d.get('moq')), maxQty: Number(d.get('maxQty')), leadDays: Number(d.get('leadDays')), terms: str(d, 'terms') } })); }
const shopBody = (d: FormData) => ({ ...Object.fromEntries(['description', 'material', 'facebook', 'instagram', 'line', 'website', 'phone'].map((k) => [k, str(d, k)])), leadDays: Number(d.get('leadDays')) });
export async function updateShop(_: ActionState, d: FormData) { return run(() => api('/shops/mine', { method: 'PUT', body: shopBody(d) }), 'บันทึกแล้ว'); }
export async function applyShop(_: ActionState, d: FormData) { return run(() => api('/shops/application', { method: 'PUT', body: { ...shopBody(d), name: str(d, 'name'), types: d.getAll('types').map(String), agreed: d.get('agreed') === 'on' } }), 'ส่งใบสมัครแล้ว ทีมงานจะตรวจก่อนเปิดร้าน', '/shops/apply'); }
export async function moderateShop(_: ActionState, d: FormData) { return run(() => api(`/shops/${seg(d, 'id')}/moderate`, { method: 'POST', body: { approve: d.get('approve') === '1', revision: Number(d.get('revision')), reason: str(d, 'reason') || undefined } })); }
export async function openCampaign(_: ActionState, d: FormData): Promise<ActionState> {
  const closes = new Date(`${str(d, 'closes')}T23:59:59+07:00`);
  if (Number.isNaN(+closes)) return { error: 'เลือกวันปิดจอง' };
  return run(() => api('/campaigns', { method: 'POST', body: { quoteId: str(d, 'quoteId'), priceSatang: Math.round(Number(d.get('price')) * 100), goal: Number(d.get('goal')), closesAt: closes.toISOString(), sampleConfirmed: d.get('sample') === 'on' } }));
}
export async function closeCampaign(_: ActionState, d: FormData) { return run(() => api(`/campaigns/${seg(d, 'id')}/close`, { method: 'POST' })); }
export async function advanceCampaign(_: ActionState, d: FormData) { return run(() => api(`/campaigns/${seg(d, 'id')}/advance`, { method: 'POST' })); }
export async function ship(_: ActionState, d: FormData) { return run(() => api(`/orders/${seg(d, 'id')}/shipment`, { method: 'PUT', body: { carrier: str(d, 'carrier'), trackingNumber: str(d, 'trackingNumber') } }), 'บันทึกแล้ว'); }
export async function rejectRefund(_: ActionState, d: FormData) { return run(() => api(`/orders/${seg(d, 'id')}/refund-reject`, { method: 'POST', body: { reason: str(d, 'reason') } })); }
export async function approveRefund(_: ActionState, d: FormData) { return run(() => api(`/orders/${seg(d, 'id')}/refund`, { method: 'POST', body: d.has('deductFee') ? { deductFee: str(d, 'deductFee') === '1' } : {} })); }

const premiumBody = (d: FormData) => ({ ...attached(d), category: str(d, 'category'), title: str(d, 'title'), description: str(d, 'description'), technique: str(d, 'technique'), ownsRights: d.get('ownsRights') === 'on', images: d.getAll('images').map(String) });
export async function createPremiumPost(_: ActionState, d: FormData) { return run(() => api('/premium/posts', { method: 'POST', body: premiumBody(d) }), 'ส่งให้ทีมงานตรวจแล้ว'); }
export async function updatePremiumPost(_: ActionState, d: FormData): Promise<ActionState> {
  const r = await run(() => api(`/premium/posts/${seg(d, 'id')}`, { method: 'PUT', body: premiumBody(d) }));
  if (r?.error) return r;
  redirect('/studio/premium');
}
export async function deletePremiumPost(_: ActionState, d: FormData) { return run(() => api(`/premium/posts/${seg(d, 'id')}`, { method: 'DELETE' })); }
export async function moderatePremium(_: ActionState, d: FormData) { return run(() => api(`/premium/posts/${seg(d, 'id')}/moderate`, { method: 'POST', body: { approve: d.get('approve') === '1', revision: Number(d.get('revision')), reason: str(d, 'reason') || undefined } })); }
export async function savePremiumTemplate(template: PremiumTemplateInput): Promise<ActionState> { return run(() => api('/premium/template', { method: 'PUT', body: template }), 'บันทึกแบบฟอร์มแล้ว', '/studio/premium'); }
export async function sendPremiumRequest(_: ActionState, d: FormData): Promise<ActionState> {
  let id = '';
  const answers = Object.fromEntries([...d].filter(([k]) => k.startsWith('f_')).map(([k, v]) => [k.slice(2), String(v).trim()]));
  const r = await run(async () => { id = (await api<{ id: string }>('/premium/requests', { method: 'POST', body: { shopId: str(d, 'shopId'), postId: str(d, 'postId') || undefined, templateRevision: Number(d.get('revision')), quantity: Number(d.get('quantity')), contact: str(d, 'contact'), answers } })).id; }, undefined, `/premium/request/${seg(d, 'shopId')}`);
  if (r?.error) return r;
  redirect(`/premium/requests/${id}`);
}
const onRequest = (d: FormData, step: string) => `/premium/requests/${seg(d, 'id')}/${step}`;
export async function setShopTypes(_: ActionState, d: FormData) { return run(() => api(`/shops/${seg(d, 'id')}/types`, { method: 'PUT', body: { types: d.getAll('types').map(String) } }), 'บันทึกประเภทร้านแล้ว'); }
export async function quotePremium(_: ActionState, d: FormData) { return run(() => api(onRequest(d, 'quote'), { method: 'POST', body: { totalSatang: Math.round(Number(d.get('total')) * 100), leadDays: Number(d.get('leadDays')), message: str(d, 'message') } }), 'ส่งราคาแล้ว'); }
export async function declinePremium(_: ActionState, d: FormData) { return run(() => api(onRequest(d, 'decline'), { method: 'POST', body: { reason: str(d, 'reason') } })); }
export async function cancelPremium(_: ActionState, d: FormData) { return run(() => api(onRequest(d, 'cancel'), { method: 'POST' })); }
export async function countContact(shopId: string, channel: ContactChannel) { if (!premiumOn) return; try { await api(`/premium/shops/${encodeURIComponent(shopId)}/contact`, { method: 'POST', body: { channel } }); } catch (e) { if (!(e instanceof ApiError)) throw e; } }
const onHire = (d: FormData, step: string) => `/hire/jobs/${seg(d, 'id')}/${step}`;
/** มี id คือแก้งานเดิม */
export async function saveHireJob(_: ActionState, d: FormData): Promise<ActionState> {
  const editing = str(d, 'id'), body = { ...Object.fromEntries(['title', 'description', 'category', 'neededBy', 'contact'].map((k) => [k, str(d, k)])), quantity: Number(d.get('quantity')), budgetSatang: str(d, 'budget') ? Math.round(Number(d.get('budget')) * 100) : null, images: d.getAll('images').map(String), ownsRights: d.get('ownsRights') === 'on' };
  let id = editing;
  const r = await run(async () => { if (editing) await api(`/hire/jobs/${seg(d, 'id')}`, { method: 'PUT', body }); else id = (await api<{ id: string }>('/hire/jobs', { method: 'POST', body })).id; }, undefined, '/hire');
  if (r?.error) return r;
  redirect(`/hire/${encodeURIComponent(id)}`);
}
export async function closeHireJob(_: ActionState, d: FormData) { return run(() => api(onHire(d, 'close'), { method: 'POST' })); }
export async function moderateHire(_: ActionState, d: FormData) { return run(() => api(onHire(d, 'moderate'), { method: 'POST', body: { approve: d.get('approve') === '1', revision: Number(d.get('revision')), reason: str(d, 'reason') || undefined } })); }
export async function sendHireOffer(_: ActionState, d: FormData) { return run(() => api(onHire(d, 'offer'), { method: 'PUT', body: { totalSatang: Math.round(Number(d.get('total')) * 100), leadDays: Number(d.get('leadDays')), message: str(d, 'message'), revision: Number(d.get('revision')) } }), 'ส่งราคาแล้ว'); }
export async function withdrawHireOffer(_: ActionState, d: FormData): Promise<ActionState> { const r = await run(() => api(onHire(d, 'offer'), { method: 'DELETE' })); if (r?.error) return r; redirect('/hire'); }
export async function chooseHireOffer(_: ActionState, d: FormData) { return run(() => api(onHire(d, 'choose'), { method: 'POST', body: { offerId: str(d, 'offerId'), revision: Number(d.get('revision')) } })); }
export async function acceptHireTerms(_: ActionState, d: FormData) { return run(() => api(onHire(d, 'terms'), { method: 'POST', body: { terms: str(d, 'terms') } })); }
export async function deleteHireFile(_: ActionState, d: FormData) { return run(() => api(`/hire/files/${seg(d, 'id')}`, { method: 'DELETE' })); }
export async function shareProduction(p: ActionState, d: FormData) { return toggle('/production/quotes/:id')(p, d); }
export async function acceptProduction(_: ActionState, d: FormData) { return run(() => api(`/production/${seg(d, 'id')}/accept`, { method: 'POST', body: { terms: str(d, 'terms') } })); }
export async function deleteProductionFile(_: ActionState, d: FormData) { return run(() => api(`/production/files/${seg(d, 'id')}`, { method: 'DELETE' })); }
