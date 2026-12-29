'use client';
import { useState } from 'react';
import { countShare } from '@/lib/actions';

interface Props { id: string; slug: string; name: string; designer: string; imageUrl: string; line: string; cta: string }
const targets = { line: (u: string) => `https://social-plugins.line.me/lineit/share?url=${u}`, facebook: (u: string) => `https://www.facebook.com/sharer/sharer.php?u=${u}`, x: (u: string) => `https://twitter.com/intent/tweet?url=${u}` };

/** ภาพ 1080×1920 สำหรับ Instagram Story */
async function story(p: Props): Promise<Blob> {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d')!, css = getComputedStyle(document.documentElement), v = (n: string) => css.getPropertyValue(n).trim(), display = v('--font-head'), body = v('--font-plex');
  const img = new Image(); img.src = p.imageUrl;
  await Promise.all([img.decode(), document.fonts.load(`700 84px ${display}`, p.name), document.fonts.load(`600 50px ${body}`, p.name)]);
  const box = (x: number, y: number, w: number, h: number, r: number, color: string) => { g.fillStyle = v(color); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const text = (t: string, y: number, font: string, color: string) => { g.font = font; g.fillStyle = v(color); g.fillText(t, 540, y, 920); };
  g.textAlign = 'center'; box(0, 0, 1080, 1920, 0, '--color-bg'); text('PrintDrop', 190, `700 64px ${display}`, '--color-ink'); box(80, 270, 920, 920, 48, '--color-line');
  const s = Math.min(920 / img.naturalWidth, 920 / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
  g.save(); g.beginPath(); g.roundRect(80, 270, 920, 920, 48); g.clip(); g.drawImage(img, 540 - w / 2, 730 - h / 2, w, h); g.restore();
  text(p.name, 1320, `700 84px ${display}`, '--color-ink'); text(`โดย ${p.designer}`, 1400, `400 44px ${body}`, '--color-gray'); text(p.line, 1500, `600 52px ${body}`, '--color-ink');
  box(190, 1570, 700, 120, 60, '--color-accent'); text(p.cta, 1648, `600 50px ${body}`, '--color-white'); text(`${location.host}/designs/${p.slug}`, 1770, `400 38px ${body}`, '--color-gray');
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('story'))), 'image/png'));
}

export function ShareBox(p: Props) {
  const [message, setMessage] = useState(''), [preview, setPreview] = useState('');
  const link = (src: string) => `${location.origin}/designs/${p.slug}?src=${src}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link('copy')); void countShare(p.id, 'copy'); setMessage('คัดลอกลิงก์แล้ว'); } catch { setMessage(link('copy')); } };
  const make = async () => { try { setPreview(URL.createObjectURL(await story(p))); setMessage(''); } catch { setMessage('สร้างภาพไม่สำเร็จ ลองใหม่'); } };
  return (
    <div>
      <div className="flex flex-wrap gap-3"><button className="btn" onClick={copy}>คัดลอกลิงก์</button>
        {(['line', 'facebook', 'x'] as const).map((k) => <button key={k} className="btn-alt" onClick={() => { void countShare(p.id, k); open(targets[k](encodeURIComponent(link(k))), '_blank', 'noopener'); }}>{{ line: 'LINE', facebook: 'Facebook', x: 'X' }[k]}</button>)}
        <button className="btn-alt" onClick={make}>สร้างภาพสตอรี่</button></div>
      <p role="status" className="mt-2 break-all text-ok">{message}</p>
      {preview && <div className="mt-4 grid max-w-xs gap-3"><img src={preview} alt={`ภาพสตอรี่ของ ${p.name}`} className="rounded-card border border-line" /><a className="btn" href={preview} download={`${p.slug}-story.png`} onClick={() => void countShare(p.id, 'story')}>ดาวน์โหลดภาพ</a><p className="text-sm text-gray">ดาวน์โหลดแล้วเปิด Instagram เพื่อลงสตอรี่เอง</p></div>}
    </div>
  );
}
