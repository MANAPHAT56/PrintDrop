import { Audio } from "@remotion/media";
import type { ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile } from "remotion";
import "../fonts";
import { shortSounds } from "./sounds";
import { Tap } from "./slides";
import type { Cams } from "./three/stage";
import { FPS, line, SHORT, shortStarts, useScene } from "./timing";
import { C, Caption, go, Grow, Pic, Pill, pop, Scene3D, Slide, Talker, Txt } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const card = { background: "#fff", borderRadius: 30, padding: "16px 34px 24px", fontFamily: "Kodchasan", fontWeight: 700, color: C.ink } as const;

// มุมกล้องแนวตั้ง ตัวละครอยู่ครึ่งบน เว้นล่างให้คำบรรยายและปุ่มของแอป
const camRoom: Cams = (at) => [[0, [0.38, 1.36, 1.25], [0.03, 0.88, -0.6], 50], [at(2.1), [0.3, 1.2, 0.98], [0.18, 0.84, -0.38], 47]];
const camDesigner: Cams = () => [[0, [-0.12, 1.4, 0.15], [-0.4, 1.08, -1.2], 50]];
const camShop: Cams = () => [[0, [0.15, 1.6, 1.2], [-0.16, 1.22, -0.5], 52]];
const camBuyer: Cams = () => [[0, [-0.7, 1.5, 1.2], [-0.45, 1.18, -0.45], 52, true]];
const camQuote: Cams = (at) => [[0, [0, 1.6, 2.7], [-0.04, 0.95, -0.5], 60], [at(2.06), [-0.02, 1.5, 1.05], [0.42, 1.05, -0.5], 54, true], [at(3.26), [0.75, 1.55, 0.95], [-0.12, 1.02, -0.5], 58]];
const camOrder: Cams = (at) => [[0, [0, 1.45, 2.25], [-0.15, 0.85, -0.8], 55], [at(1.32), [0.2, 1.4, 1.1], [0.2, 0.85, -1.15], 54, true], [at(2.78), [-0.3, 1.45, 1.05], [-0.72, 0.98, -0.5], 54]];
const camMake: Cams = (at) => [[0, [-1.45, 1.45, 0.2], [-1.6, 0.86, -1.35], 52], [at(0.78), [1.05, 1.75, 1.25], [0.95, 0.9, -0.35], 54], [at(1.64), [-0.15, 1.65, 1.25], [-0.28, 0.95, -0.4], 54]];
const camEnd: Cams = (at) => [[0, [-0.7, 1.3, 1.85], [-0.9, 0.85, 0.05], 52], [at(1.18), [0.72, 1.2, 1.95], [0.95, 0.72, 0.05], 52], [at(2.14), [0.3, 1.1, 2.75], [0.26, 0.28, 0], 60]];

/** ความกลัวของสามฝ่าย: ตัดฉาก 3 มิติสามห้องตามคำพูด */
const Fears = () => {
  const id = SHORT + 3, { f, at } = useScene(id), b = at(1.76), c = at(3.12);
  const [who, fear, raw, model, cams] = f < b ? (["ดีไซเนอร์", "กลัวของเหลือ", 0.6, 1, camDesigner] as const) : f < c ? (["ร้านผลิต", "กลัวไม่มีงาน", 2.12, 5, camShop] as const) : (["คนซื้อ", "กลัวไม่ได้ของ", 3.72, 3, camBuyer] as const);
  return (
    <>
      <Scene3D scene={id} model={model} cams={cams} tall />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1130, display: "grid", justifyItems: "center", scale: pop(f, at(raw), 8) }}>
        <div style={{ ...card, background: C.blue, color: "#fff", textAlign: "center", lineHeight: 1.3 }}><div style={{ fontSize: 44 }}>{who}</div><div style={{ fontSize: 92 }}>{fear}</div></div>
      </div>
    </>
  );
};

const Ask = () => {
  const id = SHORT + 2, { f, at } = useScene(id);
  return (
    <>
      <Slide bg={C.white} tall>
        <Txt x={180} y={122} s={42} a="middle" p={go(f, at(2.3))}>ผลิตแล้ว</Txt>
        <Txt x={180} y={174} s={42} a="middle" p={go(f, at(3.36))}>จะมีคนซื้อไหม?</Txt>
        {[at(1.36), at(0.7), 0].map((a, i) => <Pic key={a} n="rabbit" x={86 + i * 40} y={176 + i * 20} w={206} o={0.25 + i * 0.375} p={i === 2 ? 1 : pop(f, a)} />)}
      </Slide>
      <Talker scene={id} x={14} y={306} size={134} worry={0.9} wide={0.8} />
    </>
  );
};

const Reveal = () => {
  const id = SHORT + 4, { f, at } = useScene(id), r = at(3.12), on = f >= r;
  return (
    <>
      <Slide bg={C.night} tall>
        {!on && <><Txt x={180} y={130} s={42} c={C.white} a="middle" p={go(f, at(0.72))}>ถามคนซื้อก่อน</Txt><Txt x={180} y={184} s={42} c={C.white} a="middle" p={go(f, at(2.06))}>ค่อยผลิต</Txt></>}
        <circle cx={180} cy={300} r={go(f, r, 9, Easing.in(Easing.quad)) * 480} fill={C.blue} />
        {on && <>
          <circle cx={180} cy={220} r={pop(f, r + 6, 14) * 134} fill={C.white} />
          <Grow x={180} y={400} p={pop(f, at(3.88), 14)}><Txt x={180} y={416} s={62} c={C.white} a="middle">PrintDrop</Txt></Grow>
          <Txt x={180} y={450} s={24} c={C.white} a="middle" p={go(f, r + 12)}>ถามคนซื้อก่อน ค่อยผลิต</Txt>
        </>}
      </Slide>
      <Talker scene={id} x={on ? 72 : 86} y={on ? 112 : 216} size={on ? 216 : 188} worry={on ? 0 : 0.8} wide={on ? 1.5 : 0.8} turn={0} />
    </>
  );
};

const Choose = () => {
  const id = SHORT + 6, { f, at } = useScene(id), pick = at(4.62), done = f >= pick;
  return (
    <>
      <Slide bg={C.sky} tall>
        <Txt x={180} y={98} s={34} a="middle">เลือกร้านที่ใช่</Txt>
        {([["LayerLab", "฿250", "50 ชิ้น", "21 วัน"], ["PrintHouse", "฿270", "40 ชิ้น", "14 วัน"]] as const).map(([n, ...v], i) => {
          const x = 16 + i * 168, on = i === 0 && done;
          return (
            <Grow key={n} x={x + 80} y={220} p={on ? 1 + 0.04 * pop(f, pick) : done ? 1 - 0.05 * go(f, pick) : pop(f, i * 3)}>
              <rect x={x} y={118} width={160} height={206} rx={20} fill={C.white} stroke={C.blue} strokeWidth={on ? 5 : 0} />
              <Txt x={x + 16} y={152} s={21}>{n}</Txt>
              {["ต่อชิ้น", "ขั้นต่ำ", "ผลิต"].map((k, j) => <g key={k}><Txt x={x + 16} y={186 + j * 32} s={16} c={C.grey} body>{k}</Txt><Txt x={x + 144} y={186 + j * 32} s={20} a="end">{v[j]}</Txt></g>)}
              <Pill x={x + 12} y={274} w={136} fill={on ? C.blue : C.sky} c={on ? C.white : C.blue} s={16}>{on ? "✓ เลือกร้านนี้" : "เลือกร้านนี้"}</Pill>
              {i === 0 && <Tap x={x + 80} y={291} f={f} at={pick - 3} />}
            </Grow>
          );
        })}
      </Slide>
      <Talker scene={id} x={116} y={326} size={128} wide={1.2} turn={0} />
    </>
  );
};

/** เลือกสี เลือกไซซ์ จ่ายเงินจอง ใต้ภาพ 3 มิติ */
const Order = () => {
  const id = SHORT + 7, { f, at } = useScene(id), size = at(2), pay = at(2.8);
  return (
    <>
      <Scene3D scene={id} model={11} cams={camOrder} tall />
      <div style={{ position: "absolute", left: 90, right: 90, top: 1090, display: "flex", gap: 24, justifyContent: "center" }}>
        <div style={{ ...card, scale: pop(f, at(1.34), 8) }}><div style={{ fontSize: 40 }}>เลือกสี</div><div style={{ display: "flex", gap: 20, marginTop: 14 }}>{["#fff", "#15181f", C.blue].map((c, i) => <div key={c} style={{ width: 72, height: 72, borderRadius: 40, background: c, border: "2px solid #c6cfe2", outline: i === 2 && f >= at(1.7) ? `6px solid ${C.blue}` : undefined, outlineOffset: 5 }} />)}</div></div>
        <div style={{ ...card, scale: pop(f, size, 8) }}><div style={{ fontSize: 40 }}>เลือกไซซ์</div><div style={{ display: "flex", gap: 12, marginTop: 14 }}>{["S", "M", "L", "XL"].map((c) => { const on = c === "M" && f >= size + 8; return <div key={c} style={{ width: 84, height: 72, borderRadius: 20, display: "grid", placeItems: "center", fontSize: 34, background: on ? C.blue : C.sky, color: on ? "#fff" : C.blue }}>{c}</div>; })}</div></div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1296, display: "flex", justifyContent: "center", scale: pop(f, pay, 8) }}><div style={{ ...card, background: C.blue, color: "#fff", fontSize: 46, padding: "10px 60px 18px" }}>จ่ายเงินจอง ฿590</div></div>
    </>
  );
};

const Goal = () => {
  const id = SHORT + 8, { f, at } = useScene(id), miss = at(2.46), n = Math.round(interpolate(f, [0, at(0.5), miss - 6, miss + 4], [31, 50, 50, 31], clamp));
  return (
    <>
      <Slide bg={C.white} tall>
        <Txt x={24} y={98} s={24}>จ่ายแล้ว {n} จาก 50 ชิ้น</Txt>
        <rect x={24} y={114} width={312} height={14} rx={7} fill={C.line} />
        <rect x={24} y={114} width={(312 * n) / 50} height={14} rx={7} fill={n === 50 ? "#13743a" : C.blue} />
        <g opacity={1 - 0.6 * go(f, miss)}><Grow x={180} y={216} p={pop(f, at(1.1))}>
          <rect x={24} y={146} width={312} height={142} rx={24} fill="#ddf6e6" />
          <Txt x={44} y={196} s={30} c="#13743a">✓ ถึงเป้า</Txt><Txt x={44} y={232} s={22}>ร้านเริ่มผลิต</Txt>
          <Pic n="teec" x={194} y={146} w={140} />
        </Grow></g>
        <Grow x={180} y={374} p={pop(f, miss)}>
          <rect x={24} y={302} width={312} height={142} rx={24} fill="#fff1b8" />
          <Txt x={44} y={350} s={30} c="#7a4a00">ไม่ถึงเป้า</Txt>
          <Txt x={44} y={386} s={22} p={go(f, at(3.66))}>คืนเงินเต็มจำนวน</Txt>
          <Txt x={44} y={426} s={32} c={C.blue} p={go(f, at(3.9))}>คืน ฿590</Txt>
        </Grow>
      </Slide>
      <Talker scene={id} x={274} y={44} size={66} wide={1.1} turn={-0.2} />
    </>
  );
};

/** จ้างผลิต ค้างไว้นานพอให้อ่านว่า PrintDrop ไม่ได้ถือเงิน */
const Hire = () => {
  const id = SHORT + 10, { f, at } = useScene(id), r = at(4.2), on = f >= r;
  return (
    <>
      <Slide bg={C.sky} tall>
        {!on && ([["มีแบบอยู่แล้ว", 0.32], ["อยากผลิตเลย", 1.68], ["ไม่อยากเปิดจอง", 2.76]] as const).map(([t, raw], i) => {
          const y = 104 + i * 56;
          return <g key={t}><Grow x={52} y={y} p={pop(f, at(raw))}><circle cx={52} cy={y} r={15} fill={C.blue} /><path d={`M45 ${y}l5 6 9-11`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /></Grow><Txt x={80} y={y + 12} s={34} p={go(f, at(raw))}>{t}</Txt></g>;
        })}
        <circle cx={180} cy={340} r={go(f, r, 9, Easing.in(Easing.quad)) * 480} fill={C.blue} />
        {on && <>
          <Grow x={180} y={186} p={pop(f, r + 5, 13)}><Txt x={180} y={206} s={64} c={C.white} a="middle">จ้างผลิต</Txt></Grow>
          <Pill x={120} y={222} w={120} fill={C.white} c={C.blue}>เร็ว ๆ นี้</Pill>
          {["โพสต์งาน", "ทีมงานตรวจ", "ร้านเสนอราคา", "เลือกร้าน"].map((t, i) => {
            const x = 28 + (i % 2) * 156, y = 272 + Math.floor(i / 2) * 58;
            return <Grow key={t} x={x + 74} y={y + 24} p={pop(f, r + 8 + i * 3)}><rect x={x} y={y} width={148} height={50} rx={16} fill={C.white} /><Txt x={x + 74} y={y + 32} s={19} c={C.blue} a="middle">{t}</Txt></Grow>;
          })}
          <Txt x={180} y={416} s={20} c={C.white} a="middle" p={go(f, r + 14)}>ตกลงและจ่ายกับร้านโดยตรง</Txt>
          <Txt x={180} y={440} s={15.5} c={C.white} a="middle" body p={go(f, r + 14)}>PrintDrop ไม่ได้ถือเงิน</Txt>
          <Txt x={180} y={460} s={15.5} c={C.white} a="middle" body p={go(f, r + 14)}>และไม่คุ้มครองการคืนเงินของงานแบบนี้</Txt>
        </>}
      </Slide>
      <Talker scene={id} x={on ? 124 : 84} y={on ? 44 : 262} size={on ? 112 : 192} worry={on ? 0 : 0.7} wide={on ? 1.5 : 0.85} turn={0} />
    </>
  );
};

/** ชวนคอมเมนต์ แล้วปิดด้วยชื่อ คำชวนค้างบนจอจนจบ */
const End = ({ contact }: { contact: string }) => {
  const id = SHORT + 12, { f, at } = useScene(id), end = go(f, at(7.95), 12), up = go(f, at(3.62), 12), follow = f >= at(0.4), like = f >= at(1.24);
  const typed = [..."สนใจ"].slice(0, Math.floor((f - at(4.46)) / 2) + 1).join("");
  return (
    <>
      <Slide bg={C.sky} tall>
        <g transform={`translate(0 ${(1 - up) * 84})`}>
          <Grow x={96} y={92} p={pop(f, at(0.08), 8)}>
            <rect x={20} y={64} width={152} height={54} rx={27} fill={follow ? C.white : C.blue} stroke={C.blue} strokeWidth={4} />
            <Txt x={96} y={100} s={26} c={follow ? C.blue : C.white} a="middle">{follow ? "✓ ติดตาม" : "ติดตาม"}</Txt>
          </Grow>
          <Grow x={264} y={92} p={pop(f, at(0.88), 8)}>
            <rect x={188} y={64} width={152} height={54} rx={27} fill={C.white} stroke={C.blue} strokeWidth={4} />
            <path d="M0 9C-13 0-11-11-5-11-2-11 0-8 0-7 0-8 2-11 5-11 11-11 13 0 0 9Z" transform={`translate(222 92) scale(${1.25 + 0.25 * pop(f, at(1.24), 8)})`} fill={like ? C.blue : "none"} stroke={C.blue} strokeWidth={2.4} />
            <Txt x={284} y={100} s={26} c={C.blue} a="middle">กดไลก์</Txt>
          </Grow>
          <Tap x={96} y={92} f={f} at={at(0.4) - 3} /><Tap x={264} y={92} f={f} at={at(1.24) - 3} />
        </g>
        {up === 0 && <Txt x={180} y={246} s={29} a="middle" p={go(f, at(1.68))}>ไม่พลาดข่าวสารใหม่ ๆ</Txt>}
        <Grow x={180} y={176} p={pop(f, at(3.8))}>
          <path d="M58 132H302a22 22 0 0 1 22 22v46a22 22 0 0 1-22 22H104l-24 18v-18H58a22 22 0 0 1-22-22v-46a22 22 0 0 1 22-22Z" fill={C.white} stroke={C.blue} strokeWidth={5} strokeLinejoin="round" />
          <Txt x={180} y={153} s={17} a="middle">คอมเมนต์</Txt>
          {f >= at(4.46) && <Txt x={180} y={211} s={44} c={C.blue} a="middle">{typed}</Txt>}
        </Grow>
        <Grow x={244} y={294} p={pop(f, at(5.9))}>
          <rect x={152} y={242} width={184} height={104} rx={20} fill={C.blue} />
          <path d="M226 256h36v24h-36zl18 14 18-14" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinejoin="round" />
          <Txt x={244} y={308} s={18.5} c={C.white} a="middle">ข้อมูล PrintDrop</Txt>
          <Txt x={244} y={332} s={18.5} c={C.white} a="middle">ส่งให้คุณเอง</Txt>
        </Grow>
      </Slide>
      <Talker scene={id} x={90 - 74 * up} y={262 - 30 * up} size={180 - 56 * up} wide={1.5} turn={0.15} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1120, bottom: 0, background: C.blue, translate: `0px ${(1 - end) * 800}px`, color: "#fff", textAlign: "center", fontFamily: "Kodchasan", fontWeight: 700, paddingTop: 34 }}>
        <div style={{ fontSize: 124, lineHeight: 1.2 }}>PrintDrop</div>
        <div style={{ fontSize: 62, lineHeight: 1.4 }}>เร็ว ๆ นี้ {contact}</div>
        <div style={{ fontFamily: "IBM Plex Sans Thai", fontWeight: 600, fontSize: 32, lineHeight: 1.5, marginTop: 14 }}>เสียงพากย์สร้างด้วย AI<br />ชื่อร้าน ราคา และยอดในคลิปเป็นตัวอย่าง</div>
      </div>
    </>
  );
};

/** คลิปสั้นแนวตั้งจากเสียงและโมเดลเดียวกับ Story */
export const Short = ({ contact }: { contact: string }) => {
  const scenes: [string, ReactNode][] = [
    ["ห้องดีไซเนอร์", <Scene3D scene={101} model={1} cams={camRoom} tall />], ["มีคนซื้อไหม", <Ask />], ["สามความกลัว", <Fears />], ["เปิดตัว PrintDrop", <Reveal />],
    ["ร้านยื่นเสนอราคา", <Scene3D scene={105} model={9} cams={camQuote} tall />], ["เลือกร้าน", <Choose />], ["เปิดจอง", <Order />], ["ถึงเป้าหรือไม่", <Goal />],
    ["ผลิตจริง", <Scene3D scene={109} model={13} cams={camMake} tall />], ["จ้างผลิต", <Hire />], ["คำถามสุดท้าย", <Scene3D scene={111} model={7} cams={camEnd} tall />], ["ชวนคอมเมนต์", <End contact={contact} />],
  ];
  return (
    <AbsoluteFill style={{ background: C.night }}>
      {scenes.map(([name, view], i) => (
        <Sequence key={name} name={`${i + 1} ${name}`} from={shortStarts[i]} durationInFrames={line(SHORT + i + 1).frames}>
          {view}
          <Caption scene={SHORT + i + 1} bottom={410} size={52} />
          <Audio name="เสียงพูด" from={Math.round(line(SHORT + i + 1).lead * FPS)} src={staticFile(`story/voice/short-${String(i + 1).padStart(2, "0")}.wav`)} />
        </Sequence>
      ))}
      <div style={{ position: "absolute", left: 44, top: 130, background: "rgba(17,19,24,.6)", borderRadius: 12, padding: "2px 16px 6px", fontFamily: "IBM Plex Sans Thai", fontWeight: 600, fontSize: 28, color: "#fff" }}>ภาพและตัวเลขตัวอย่าง</div>
      <Audio name="ดนตรี" src={staticFile("story/music-short.wav")} volume={0.5} />
      {shortSounds.map(([file, from, volume], i) => <Audio key={i} name={file} from={from} src={staticFile(file)} volume={volume} />)}
    </AbsoluteFill>
  );
};
