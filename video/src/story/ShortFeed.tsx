import { useLayoutEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Easing, Img, interpolate, staticFile } from "remotion";
import { SHORT, useScene } from "./timing";
import { C, go, pop, Talker } from "./ui";

// ช่วงที่ใช้ภาพหน้าจอจากเว็บจริง (public/story/site) ลำดับตรงกับระบบ: สนใจซื้อ → หาร้านผลิต → ร้านเสนอราคา → เลือกร้าน → เปิดจอง
// Like กับสนใจซื้อแสดงแยกกัน และไม่ใช่ยอดที่จ่ายจริง พิกัดในไฟล์นี้เป็น css px ของหน้าเว็บกว้าง 390 วัดจากขอบบนของภาพ
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const K = 2.1, X = 130, Y = 356;
type P = readonly [number, number];
/** เลื่อนหน้าเว็บ [เฟรม, ตำแหน่ง] */
const scroll = (f: number, keys: P[]) => keys.length === 1 ? keys[0][1] : interpolate(f, keys.map((k) => k[0]), keys.map((k) => k[1]), { ...clamp, easing: Easing.inOut(Easing.cubic) });

/** ภาพจากเว็บจริงที่วางบนสไลด์ */
export const SitePic = ({ n, x, y, w, clip }: { n: string; x: number; y: number; w: number; clip?: string }) => {
  const [handle] = useState(() => delayRender(`รอภาพ ${n}`));
  useLayoutEffect(() => () => continueRender(handle), [handle]);
  return <image href={staticFile(`story/site/${n}.jpg`)} onLoad={() => continueRender(handle)} x={x} y={y} width={w} height={w} clipPath={clip} />;
};

/** มือถือที่เปิดเว็บ shots คือ [เฟรมที่เริ่มแสดง, ชื่อภาพ] taps คือ [เฟรม, x, y] */
const Phone = ({ f, bg, shots, y, taps = [] }: { f: number; bg: string; shots: (readonly [number, string])[]; y: number; taps?: (readonly [number, number, number])[] }) => {
  const now = shots.filter(([at]) => f >= at).at(-1) ?? shots[0];
  return (
    <AbsoluteFill style={{ background: bg }}>
      <div style={{ position: "absolute", left: X - 16, top: Y - 16, width: 390 * K + 32, height: 1700, borderRadius: 70, background: "#15181f", translate: `0px ${(1 - go(f, 0, 9)) * 90}px` }}>
        <div style={{ position: "absolute", inset: 16, borderRadius: 54, overflow: "hidden", background: "#fff" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 390 * K, translate: `0px ${-y * K}px` }}>
            {shots.map((s) => <Img key={s[1]} src={staticFile(`story/site/${s[1]}.jpg`)} style={{ position: "absolute", left: 0, top: 0, width: "100%", opacity: s === now ? 1 : 0 }} />)}
            {taps.map(([at, tx, ty]) => {
              const r = interpolate(f, [at - 2, at + 14], [26, 104], clamp), o = interpolate(f, [at - 8, at - 3, at + 2, at + 14], [0, 0.55, 0.55, 0], clamp);
              return <div key={at} style={{ position: "absolute", left: tx * K - r, top: ty * K - r, width: r * 2, height: r * 2, borderRadius: r, background: "rgba(17,19,24,.35)", border: "6px solid #fff", boxSizing: "border-box", opacity: o }} />;
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
/** ผู้เล่านั่งบนขอบมือถือ */
const Host = ({ scene, wide = 1.3 }: { scene: number; wide?: number }) => <Talker scene={scene} x={224} y={30} size={104} wide={wide} turn={-0.25} />;
/** ป้ายขยายตัวเลขหรือสถานะเดียวกับที่อยู่บนหน้าเว็บ */
const Tag = ({ p, top, children, tone = C.blue }: { p: number; top: number; children: string; tone?: string }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", scale: p }}>
    <div style={{ background: tone, color: "#fff", borderRadius: 60, padding: "10px 52px 20px", fontFamily: "Kodchasan", fontWeight: 700, fontSize: 64, boxShadow: "0 12px 40px rgba(11,20,48,.35)" }}>{children}</div>
  </div>
);

/** โพสต์แบบ แล้วมีคนกดไลก์และกดสนใจซื้อ */
export const Post = () => {
  const id = SHORT + 5, { f, at } = useScene(id), like = at(2.9), want = at(4.1);
  const shots = [[0, "post-0"], ...[0, 7, 13, 19, 25].map((d, i) => [Math.min(like + d, want - 5 + i), `post-${i + 1}`] as const), [want, "post-6"], [want + 7, "post-7"], [want + 14, "post-8"]] as const;
  return <><Phone f={f} bg={C.sky} shots={[...shots]} y={scroll(f, [[at(1.6), 0], [at(2.5), 76]])} taps={[[like, 34, 487], [want, 195, 533]]} /><Host scene={id} /></>;
};
/** ลูกค้ากดติดตามดีไซเนอร์ */
export const Follow = () => {
  const id = SHORT + 6, { f, at } = useScene(id), tap = at(2.1);
  return <><Phone f={f} bg={C.blue} shots={[[0, "follow-0"], [tap + 2, "follow-1"]]} y={170} taps={[[tap, 316, 318]]} /><Host scene={id} wide={1.4} /></>;
};
/** ยอดสนใจซื้อเยอะ ดีไซเนอร์เปลี่ยนสถานะเป็นหาร้านผลิต ยังไม่เปิดจอง */
export const Ready = () => {
  const id = SHORT + 7, { f, at } = useScene(id), tap = at(3.3), n = [46, 110, 205, 281, 320], k = n.map((_, i) => at(0.3 + i * 0.25)), now = n[Math.max(0, k.filter((v) => f >= v).length - 1)];
  return (
    <>
      <Phone f={f} bg={C.sky} shots={[...k.map((v, i) => [i ? v : 0, `studio-${i}`] as const), [tap + 2, "studio-5"]]} y={24} taps={[[tap, 116, 136]]} />
      <Tag p={f < tap + 2 ? pop(f, at(0.3)) : pop(f, tap + 2)} top={1010} tone={f < tap + 2 ? C.blue : C.ink}>{f < tap + 2 ? `สนใจซื้อ ${now} คน` : "สถานะ: หาร้านผลิต"}</Tag>
      <Host scene={id} wide={1.5} />
    </>
  );
};
/** ร้านเลื่อนฟีดมาเจอแบบที่กำลังหาร้าน */
export const ShopFeed = () => {
  const id = SHORT + 8, { f, at } = useScene(id);
  return (
    <>
      <Phone f={f} bg={C.night} shots={[[0, "shopfeed"]]} y={scroll(f, [[at(0.3), 672], [at(0.9), 1287], [at(1.3), 1287], [at(1.9), 1902], [at(2.3), 1902], [at(2.7), 2022]])} taps={[[at(4.15), 195, 2465]]} />
      <Tag p={pop(f, at(2.85))} top={722}>สนใจซื้อ 320 คน</Tag>
      <Host scene={id} wide={f >= at(2.4) ? 1.6 : 1.1} />
    </>
  );
};
/** ดีไซเนอร์เทียบใบเสนอราคาแล้วเลือกร้าน */
export const Choose = () => {
  const id = SHORT + 10, { f, at } = useScene(id), pick = at(4.62);
  return <><Phone f={f} bg={C.sky} shots={[[0, "choose-0"], [pick + 2, "choose-1"]]} y={0} taps={[[pick, 77, 114]]} /><Host scene={id} wide={1.2} /></>;
};
/** ได้ร้านแล้วจึงกดเปิดพรีออเดอร์ */
export const OpenUp = () => {
  const id = SHORT + 11, { f, at } = useScene(id), tap = at(1.5), on = f >= tap + 3;
  return (
    <>
      <Phone f={f + 9} bg={C.sky} shots={[[0, "choose-2"], [tap + 12, "choose-3"]]} y={on ? 24 : scroll(f, [[2, 0], [at(0.9), 606]])} taps={[[tap + 9, 195, 1011]]} />
      <Tag p={pop(f, tap + 5)} top={1010}>เปิดจองแล้ว!</Tag>
      <Host scene={id} wide={1.5} />
    </>
  );
};
/** หน้าจองจริง: เลือกสี เลือกไซซ์ แล้วไปชำระเงิน */
export const Order = () => {
  const id = SHORT + 12, { f, at } = useScene(id), go1 = at(0.6), blue = at(1.6), size = at(2.2), pay = at(3.65), feed = f < go1 + 5;
  return (
    <>
      {feed
        ? <Phone f={f + 9} bg={C.sky} shots={[[0, "open-feed"]]} y={60} taps={[[go1 + 9, 195, 505]]} />
        : <Phone f={f + 9} bg={C.sky} shots={[[0, "book-0"], [blue + 11, "book-1"], [size + 11, "book-2"]]} y={scroll(f, [[size + 14, 268], [at(3.2), 1440]])} taps={[[blue + 9, 126, 539], [size + 9, 145, 700], [pay + 9, 195, 1570]]} />}
      <Host scene={id} wide={1.4} />
    </>
  );
};
