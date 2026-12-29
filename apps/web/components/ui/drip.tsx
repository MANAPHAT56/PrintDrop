import type { ReactNode } from 'react';

type Mood = 'calm' | 'happy' | 'cheer' | 'sleepy';
const line = { fill: 'none', strokeWidth: 2.6, strokeLinecap: 'round' } as const;
const eyes: Record<Mood, ReactNode> = {
  calm: <><circle cx="18" cy="33" r="2.4" /><circle cx="30" cy="33" r="2.4" /></>,
  happy: <><circle cx="18" cy="33" r="2.4" /><circle cx="30" cy="33" r="2.4" /></>,
  cheer: <g {...line} className="stroke-ink"><path d="M15.5 34q2.5-4 5 0" /><path d="M27.5 34q2.5-4 5 0" /></g>,
  sleepy: <g {...line} className="stroke-ink"><path d="M15.5 33q2.5 2.5 5 0" /><path d="M27.5 33q2.5 2.5 5 0" /></g>,
};
const mouth: Record<Mood, ReactNode> = {
  calm: <path {...line} className="stroke-ink" d="M21.5 38q2.5 2.5 5 0" />, happy: <path d="M20.5 37.5h7a3.5 3.5 0 0 1-7 0z" />,
  cheer: <path d="M19.5 37.5h9a4.5 4.5 0 0 1-9 0z" />, sleepy: <circle cx="24" cy="39" r="1.6" />,
};
/** หน้าและตัวของหยด ใช้ในกรอบ 48×56 สีตัวมาจาก currentColor */
export const DripShape = ({ mood = 'calm' }: { mood?: Mood }) => (
  <><path fill="currentColor" d="M24 2c2.5 0 4 2 5.5 4.8C33.5 14.5 44 22 44 35a20 19 0 0 1-40 0C4 22 14.5 14.5 18.5 6.8 20 4 21.5 2 24 2z" />
    <ellipse cx="24" cy="36" rx="14" ry="11.5" className="fill-white" />
    <g className="fill-blush"><circle cx="13.8" cy="38" r="2.6" /><circle cx="34.2" cy="38" r="2.6" /></g><g className="fill-ink">{eyes[mood]}{mouth[mood]}</g></>
);
/** ตัวหยดเรซินของ PrintDrop เป็นภาพประกอบ ต้องมีข้อความบอกความหมายกำกับเสมอ */
export const Drip = ({ mood, className = 'w-7 text-accent' }: { mood?: Mood; className?: string }) => <svg aria-hidden viewBox="0 0 48 56" className={className}><DripShape mood={mood} /></svg>;
