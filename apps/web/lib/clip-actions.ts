'use server';
import type { ClipView, CommentView } from '@printdrop/shared';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ActionState } from '@/components/ui/action-form';
import { api, ApiError } from './api';

const enc = encodeURIComponent, str = (d: FormData, k: string) => String(d.get(k) ?? '').trim();
type Result<T = undefined> = { data?: T; error?: string };
/** ไม่ revalidate เพราะฟีดวิดีโอเก็บสถานะเอง ไม่เช่นนั้นคลิปที่ดูอยู่จะเริ่มใหม่ */
async function call<T>(work: () => Promise<T>, id = ''): Promise<Result<T>> {
  try { return { data: await work() }; }
  catch (e) {
    if (!(e instanceof ApiError)) throw e;
    if (e.status === 401) redirect(`/login?next=${enc(id ? `/videos?v=${enc(id)}` : '/videos')}`);
    return { error: e.message };
  }
}
export async function loadClips(page: number, following: boolean) { return call(() => api<{ items: ClipView[]; hasMore: boolean }>(`/clips?page=${Number(page)}${following ? '&following=1' : ''}`)); }
export async function likeClip(id: string, on: boolean) { return call(() => api(`/clips/${enc(id)}/like`, { method: on ? 'PUT' : 'DELETE' }), id); }
export async function followFromClip(clipId: string, designerId: string, on: boolean) { return call(() => api(`/designers/${enc(designerId)}/follow`, { method: on ? 'PUT' : 'DELETE' }), clipId); }
export async function shareClip(id: string, channel: 'copy' | 'device') { return call(() => api(`/clips/${enc(id)}/shares`, { method: 'POST', body: { channel } }), id); }
export async function clipComments(id: string) { return call(() => api<CommentView[]>(`/clips/${enc(id)}/comments`), id); }
export async function addClipComment(id: string, text: string) { return call(async () => { await api(`/clips/${enc(id)}/comments`, { method: 'POST', body: { text } }); return api<CommentView[]>(`/clips/${enc(id)}/comments`); }, id); }
export async function removeClipComment(clipId: string, id: string) { return call(async () => { await api(`/comments/${enc(id)}`, { method: 'DELETE' }); return api<CommentView[]>(`/clips/${enc(clipId)}/comments`); }, clipId); }

async function form(work: () => Promise<unknown>, ok?: string): Promise<ActionState> { const r = await call(work); if (r.error) return { error: r.error }; revalidatePath('/', 'layout'); return { ok }; }
export async function updateClip(_: ActionState, d: FormData) { return form(() => api(`/clips/${enc(str(d, 'id'))}`, { method: 'PUT', body: { caption: str(d, 'caption'), designId: str(d, 'designId') } }), 'บันทึกแล้ว'); }
export async function deleteClip(_: ActionState, d: FormData) { return form(() => api(`/clips/${enc(str(d, 'id'))}`, { method: 'DELETE' })); }
export async function moderateClip(_: ActionState, d: FormData) { return form(() => api(`/clips/${enc(str(d, 'id'))}/moderate`, { method: 'POST', body: { approve: d.get('approve') === '1', revision: Number(d.get('revision')), reason: str(d, 'reason') || undefined } })); }
