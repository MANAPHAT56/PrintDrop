import type { CSSProperties } from "react";

export type Mood = "calm" | "happy" | "cheer";
export const DROP_PATH =
  "M24 2c2.5 0 4 2 5.5 4.8C33.5 14.5 44 22 44 35a20 19 0 0 1-40 0C4 22 14.5 14.5 18.5 6.8 20 4 21.5 2 24 2z";
const line = { fill: "none", stroke: "#111318", strokeWidth: 2.6, strokeLinecap: "round" } as const;

/** รูปเดียวกับ apps/web/components/ui/drip.tsx ถ้าแก้ที่นั่นให้แก้ที่นี่ด้วย */
export const Drip = ({ mood, color = "#1d4ed8", style }: { mood: Mood; color?: string; style?: CSSProperties }) => (
  <svg viewBox="0 0 48 56" style={style}>
    <path fill={color} d={DROP_PATH} />
    <ellipse cx="24" cy="36" rx="14" ry="11.5" fill="#fff" />
    <circle cx="13.8" cy="38" r="2.6" fill="#ffb9cc" />
    <circle cx="34.2" cy="38" r="2.6" fill="#ffb9cc" />
    {mood === "cheer" ? (
      <>
        <path {...line} d="M15.5 34q2.5-4 5 0" />
        <path {...line} d="M27.5 34q2.5-4 5 0" />
        <path fill="#111318" d="M19.5 37.5h9a4.5 4.5 0 0 1-9 0z" />
      </>
    ) : (
      <>
        <circle cx="18" cy="33" r="2.4" fill="#111318" />
        <circle cx="30" cy="33" r="2.4" fill="#111318" />
        {mood === "happy" ? (
          <path fill="#111318" d="M20.5 37.5h7a3.5 3.5 0 0 1-7 0z" />
        ) : (
          <path {...line} d="M21.5 38q2.5 2.5 5 0" />
        )}
      </>
    )}
  </svg>
);
