import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { drawDrip, drawScene, type Cams, type Face } from "./three/stage";
import { captions, cue, FPS, line, mouthAt, useScene } from "./timing";

export const C = { blue: "#1d4ed8", ink: "#111318", sky: "#e3eaff", grey: "#565d6d", line: "#e3e8f2", night: "#0b1430", white: "#fff" };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** 0 ไป 1 เริ่มที่เฟรม at */
export const go = (f: number, at: number, len = 10, easing = Easing.bezier(0.16, 1, 0.3, 1)) => interpolate(f, [at, at + len], [0, 1], { ...clamp, easing });
/** เด้งเกินเล็กน้อยก่อนหยุด */
export const pop = (f: number, at: number, len = 11) => Math.max(0, go(f, at, len, Easing.out(Easing.back(1.7))));

/** ป้ายและใบเสนอราคาในฉาก 3 มิติเขียนด้วยฟอนต์เว็บ ต้องรอโหลดก่อนวาด */
const useFonts = () => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("รอฟอนต์"));
  useLayoutEffect(() => {
    Promise.all([document.fonts.load("700 40px Kodchasan", "กab"), document.fonts.load('600 40px "IBM Plex Sans Thai"', "กab")]).then(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready;
};
/** model คือฉากใน scenes.js, scene คือประโยคที่ใช้, cams ใส่เมื่อต้องการมุมกล้องอื่น เช่นแนวตั้ง */
export const Scene3D = ({ scene, model = scene, cams, tall }: { scene: number; model?: number; cams?: Cams; tall?: boolean }) => {
  const ref = useRef<HTMLCanvasElement>(null), f = useCurrentFrame(), ready = useFonts();
  useLayoutEffect(() => {
    if (ready && ref.current) drawScene(ref.current, `s${String(model).padStart(2, "0")}`, Math.max(0, f) / FPS, mouthAt(scene), cue(scene), cams);
  }, [f, ready, scene, model, cams]);
  return <canvas ref={ref} width={tall ? 1080 : 1920} height={tall ? 1920 : 1080} style={{ width: "100%", height: "100%" }} />;
};

/** หยดผู้เล่าเรื่องบนสไลด์ ปากขยับตามเสียงจริง หน่วยเดียวกับ Slide (640×360) */
export const Talker = ({ scene, x, y, size, scale = 1, ...face }: { scene: number; x: number; y: number; size: number; scale?: number } & Omit<Face, "mouth">) => {
  const ref = useRef<HTMLCanvasElement>(null), { t } = useScene(scene), { worry, wide, look, turn } = face;
  useLayoutEffect(() => {
    if (ref.current) drawDrip(ref.current, Math.max(0, t), { mouth: mouthAt(scene)(t), worry, wide, look, turn });
  }, [t, scene, worry, wide, look, turn]);
  return <canvas ref={ref} width={size * 3} height={size * 3} style={{ position: "absolute", left: x * 3, top: y * 3, scale, transformOrigin: "10% 95%" }} />;
};

export const Slide = ({ bg, tall, children }: { bg: string; tall?: boolean; children: ReactNode }) => (
  <AbsoluteFill style={{ background: bg }}><svg viewBox={tall ? "0 0 360 640" : "0 0 640 360"} style={{ width: "100%", height: "100%" }}>{children}</svg></AbsoluteFill>
);
/** ตัวหนังสือบนสไลด์ ใส่ p (0-1) เพื่อให้เด้งขึ้นจากกึ่งกลางตัวเอง */
export const Txt = ({ x, y, s, c = C.ink, a = "start", body, p = 1, children }: { x: number; y: number; s: number; c?: string; a?: "start" | "middle" | "end"; body?: boolean; p?: number; children: ReactNode }) => (
  <text x={x} y={y + (1 - p) * 14} opacity={Math.min(1, p * 1.6)} fontSize={s} fill={c} textAnchor={a} fontFamily={body ? "IBM Plex Sans Thai" : "Kodchasan"} fontWeight={body ? 600 : 700}>{children}</text>
);
/** รูปใน SVG ไม่ถูกรอโหลดเอง ถ้าไม่รอ ตัวละครจะหายบางเฟรม */
export const Pic = ({ n, x, y, w, p = 1, o = 1 }: { n: string; x: number; y: number; w: number; p?: number; o?: number }) => {
  const k = w * Math.max(0, p), href = staticFile(`story/cut/${n}.webp`);
  const [handle] = useState(() => delayRender(`รอรูป ${n}`));
  useLayoutEffect(() => () => continueRender(handle), [handle]);
  return <image href={href} onLoad={() => continueRender(handle)} x={x + (w - k) / 2} y={y + w - k} width={k} height={k} opacity={o} />;
};
export const Pill = ({ x, y, w, fill, c, s = 17, children }: { x: number; y: number; w: number; fill: string; c: string; s?: number; children: ReactNode }) => (
  <><rect x={x} y={y} width={w} height={34} rx={17} fill={fill} /><Txt x={x + w / 2} y={y + 23} s={s} c={c} a="middle">{children}</Txt></>
);
/** ย่อขยายจากจุดกึ่งกลาง (x, y) */
export const Grow = ({ x, y, p, children }: { x: number; y: number; p: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${Math.max(0.0001, p)}) translate(${-x} ${-y})`} opacity={Math.min(1, p * 2)}>{children}</g>
);

export const Caption = ({ scene, bottom = 44, size = 46 }: { scene: number; bottom?: number; size?: number }) => {
  const { t } = useScene(scene), at = cue(scene), l = line(scene);
  const now = captions[l.line - 1].filter(([raw]) => raw < l.to && t >= at(raw) - 0.04).at(-1);
  if (!now || t > l.lead + l.mouth.length / FPS + 0.35) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom, display: "flex", justifyContent: "center" }}>
      <div style={{ background: "rgba(17,19,24,.86)", color: "#fff", borderRadius: 18, padding: "8px 30px 12px", fontFamily: "IBM Plex Sans Thai", fontWeight: 600, textAlign: "center", maxWidth: "88%", fontSize: size, lineHeight: 1.45 }}>{now[1]}</div>
    </div>
  );
};
