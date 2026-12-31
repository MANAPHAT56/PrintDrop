import { AbsoluteFill, Easing, interpolate } from "remotion";
import { C, go, Grow, Pic, Pill, pop, Slide, Talker, Txt } from "./ui";
import { useScene } from "./timing";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** ผลิตแล้ว จะมีคนซื้อไหม */
export const S02 = () => {
  const { f, at } = useScene(2);
  return (
    <>
      <Slide bg={C.white}>
        <Txt x={44} y={104} s={46} p={go(f, at(2.3))}>ผลิตแล้ว</Txt>
        <Txt x={44} y={162} s={46} p={go(f, at(3.36))}>จะมีคนซื้อไหม?</Txt>
        {[at(1.36), at(0.7), 0].map((a, i) => <Pic key={a} n="rabbit" x={330 + i * 62} y={22 + i * 18} w={230} o={0.25 + i * 0.375} p={i === 2 ? 1 : pop(f, a)} />)}
      </Slide>
      <Talker scene={2} x={34} y={186} size={126} scale={1.75 - 0.75 * go(f, at(2.1), 9)} worry={0.9} wide={0.8} />
    </>
  );
};

/** ความกลัวของสามฝ่าย เลื่อนชนกันตามคำพูด */
export const S04 = () => {
  const { f, at } = useScene(4);
  const cols = [["designer", "ดีไซเนอร์", "กลัวของเหลือ", C.white, C.ink, 0, at(0.64)], ["shopsad", "ร้านผลิต", "กลัวไม่มีงาน", C.sky, C.ink, at(1.72), at(2.16)], ["buyer", "คนซื้อ", "กลัวไม่ได้ของ", C.blue, C.white, at(3.08), at(3.78)]] as const;
  return (
    <Slide bg={C.night}>
      {cols.map(([n, who, fear, bg, ink, a, b], i) => {
        const shake = f >= b && f < b + 9 ? Math.sin((f - b) * 2.4) * 3 * (1 - (f - b) / 9) : 0;
        return (
          <svg key={n} x={i * 213.4} y={(i ? 1 - go(f, a, 8, Easing.in(Easing.quad)) : 0) * -360} width={214} height={360} viewBox="0 0 214 360">
            <rect width={214} height={360} fill={bg} />
            <Txt x={107} y={52} s={19} c={ink} a="middle" body>{who}</Txt>
            <Grow x={107} y={78} p={pop(f, b)}><Txt x={107} y={88} s={28} c={ink} a="middle">{fear}</Txt></Grow>
            <Pic n={n} x={-28 + shake} y={100} w={270} />
          </svg>
        );
      })}
    </Slide>
  );
};

/** ถามคนซื้อก่อน แล้วเปิดตัวแบรนด์ */
export const S06 = () => {
  const { f, at } = useScene(6), r = at(3.12), on = f >= r;
  const x = interpolate(f, [r, r + 12], [236, 34], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  return (
    <>
      <Slide bg={C.night}>
        {!on && <>
          <Txt x={320} y={66} s={40} c={C.white} a="middle" p={go(f, at(0.72))}>ถามคนซื้อก่อน</Txt>
          <Txt x={320} y={118} s={40} c={C.white} a="middle" p={go(f, at(2.06))}>ค่อยผลิต</Txt>
        </>}
        <circle cx={320} cy={210} r={go(f, r, 9, Easing.in(Easing.quad)) * 460} fill={C.blue} />
        {on && <>
          <circle cx={142} cy={166} r={pop(f, r + 6, 14) * 136} fill={C.white} />
          <Txt x={308} y={132} s={27} c={C.white} p={go(f, r + 7)}>ถามคนซื้อก่อน ค่อยผลิต</Txt>
          <Grow x={308} y={190} p={pop(f, at(3.88), 14)}><Txt x={306} y={206} s={62} c={C.white}>PrintDrop</Txt></Grow>
        </>}
      </Slide>
      <Talker scene={6} x={x} y={on ? 62 : 132} size={on ? 216 : 168} worry={on ? 0 : 0.8} wide={on ? 1.5 : 0.8} turn={on ? 0.2 : 0} />
    </>
  );
};

export const Tap = ({ x, y, f, at }: { x: number; y: number; f: number; at: number }) => (
  <circle cx={x} cy={y} r={interpolate(f, [at, at + 12], [4, 34], clamp)} fill="none" stroke={C.blue} strokeWidth={4} opacity={interpolate(f, [at, at + 1, at + 12], [0, 1, 0], clamp)} />
);
/** กดสนใจซื้อ แล้วร้านเห็นว่าแบบไหนมีคนรอ */
export const S08 = () => {
  const { f, at } = useScene(8), see = at(2);
  const cards = [["rabbit", "กระต่ายนักบิน", 30, 0.78], ["tee", "เสื้อ Moon Hop", 26, 1.1], ["lamp", "โคมบิดเกลียว", 18, 1.4]] as const;
  return (
    <>
      <Slide bg={C.white}>
        {cards.map(([n, name, max, raw], i) => {
          const x = 28 + i * 178, a = at(raw), n1 = Math.round(interpolate(f, [a, a + 40], [max - 14, max], { ...clamp, easing: Easing.out(Easing.quad) })), top = i === 0 ? pop(f, see) : 0;
          return (
            <Grow key={n} x={x + 83} y={150} p={pop(f, i * 3)}>
              <rect x={x} y={36} width={166} height={224} rx={22} fill="#f3f6fd" stroke={C.blue} strokeWidth={top * 5} />
              <Pic n={n} x={x + 14} y={42} w={138} />
              <Txt x={x + 83} y={204} s={18} a="middle">{name}</Txt>
              <Pill x={x + 11} y={216} w={144} fill={f >= a ? C.blue : C.sky} c={f >= a ? C.white : C.blue}>สนใจซื้อ {n1}</Pill>
              <Tap x={x + 83} y={233} f={f} at={a} />
              {i === 0 && f >= see && <Grow x={x + 83} y={36} p={top}><Pill x={x + 18} y={19} w={130} fill={C.ink} c={C.white} s={16}>ร้านเห็นแล้ว</Pill></Grow>}
            </Grow>
          );
        })}
        <Txt x={28} y={292} s={17} c={C.grey} body>สนใจซื้อยังไม่ใช่ยอดจอง ยังไม่มีใครจ่ายเงิน</Txt>
      </Slide>
      <Talker scene={8} x={548} y={196} size={96} wide={1.3} turn={-0.3} />
    </>
  );
};

/** เทียบใบเสนอราคาสองร้าน */
export const S10 = () => {
  const { f, at } = useScene(10), pick = at(4.62), done = f >= pick;
  const rows = [["ต่อชิ้น", "฿250", "฿270", 0.1], ["ขั้นต่ำ", "50 ชิ้น", "40 ชิ้น", 1.2], ["ผลิต", "21 วัน", "14 วัน", 2.4]] as const;
  return (
    <>
      <Slide bg={C.sky}>
        <Txt x={32} y={58} s={25}>เลือกร้านที่ใช่</Txt>
        {["LayerLab", "PrintHouse"].map((n, i) => {
          const x = 226 + i * 198, on = i === 0 && done;
          return (
            <Grow key={n} x={x + 94} y={170} p={on ? 1 + 0.05 * pop(f, pick) : done ? 1 - 0.05 * go(f, pick) : pop(f, i * 3)}>
              <rect x={x} y={56} width={188} height={240} rx={22} fill={C.white} stroke={C.blue} strokeWidth={on ? 5 : 0} />
              <Txt x={x + 20} y={96} s={22}>{n}</Txt>
              {rows.map(([k, a, b, raw], j) => (
                <g key={k}>
                  <Txt x={x + 20} y={138 + j * 38} s={17} c={C.grey} body>{k}</Txt>
                  <Txt x={x + 168} y={138 + j * 38} s={21} a="end" p={go(f, at(raw) + i * 4, 8)}>{i ? b : a}</Txt>
                </g>
              ))}
              <Pill x={x + 20} y={244} w={148} fill={on ? C.blue : C.sky} c={on ? C.white : C.blue}>{on ? "✓ เลือกร้านนี้" : "เลือกร้านนี้"}</Pill>
              {i === 0 && <Tap x={x + 94} y={261} f={f} at={pick - 3} />}
            </Grow>
          );
        })}
      </Slide>
      <Talker scene={10} x={18} y={98} size={196} wide={1.2} look={1} turn={0.45} />
    </>
  );
};

/** ถึงเป้า หรือไม่ถึงเป้า */
export const S12 = () => {
  const { f, at } = useScene(12), miss = at(2.46), n = Math.round(interpolate(f, [0, at(0.5), miss - 6, miss + 4], [31, 50, 50, 31], clamp)), ok = pop(f, at(1.1)), no = pop(f, miss);
  return (
    <>
      <Slide bg={C.white}>
        <Txt x={40} y={56} s={26}>จ่ายแล้ว {n} จาก 50 ชิ้น</Txt>
        <rect x={40} y={74} width={490} height={16} rx={8} fill={C.line} />
        <rect x={40} y={74} width={(490 * n) / 50} height={16} rx={8} fill={n === 50 ? "#13743a" : C.blue} />
        <g opacity={1 - 0.6 * go(f, miss)}><Grow x={176} y={204} p={ok}>
          <rect x={40} y={110} width={272} height={192} rx={24} fill="#ddf6e6" />
          <Txt x={62} y={148} s={24} c="#13743a">✓ ถึงเป้า</Txt>
          <Txt x={62} y={180} s={20}>ร้านเริ่มผลิต</Txt>
          <Pic n="teec" x={166} y={158} w={140} />
        </Grow></g>
        <Grow x={464} y={204} p={no}>
          <rect x={328} y={110} width={272} height={192} rx={24} fill="#fff1b8" />
          <Txt x={350} y={148} s={24} c="#7a4a00">ไม่ถึงเป้า</Txt>
          <Txt x={350} y={180} s={20} p={go(f, at(3.66))}>คืนเงินเต็มจำนวน</Txt>
          <g opacity={go(f, at(3.66))} transform={`translate(${(1 - go(f, at(3.66), 16)) * 60} 0)`}>
            <path d="M396 214h132M396 214l18-13M396 214l18 13" fill="none" stroke={C.blue} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            <Txt x={464} y={276} s={46} a="middle">฿590</Txt>
          </g>
        </Grow>
      </Slide>
      <Talker scene={12} x={540} y={18} size={90} wide={1.1} turn={-0.3} />
    </>
  );
};

/** อีกทาง: จ้างผลิต */
export const S14 = () => {
  const { f, at } = useScene(14), r = at(4.2), on = f >= r;
  return (
    <>
      <Slide bg={C.sky}>
        {([["มีแบบอยู่แล้ว", 0.32], ["อยากผลิตเลย", 1.68], ["ไม่อยากเปิดจอง", 2.76]] as const).map(([t, raw], i) => (
          <g key={t}><Grow x={278} y={92 + i * 66} p={pop(f, at(raw))}><circle cx={278} cy={92 + i * 66} r={15} fill={C.blue} /><path d={`M271 ${92 + i * 66}l5 6 9-11`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /></Grow><Txt x={308} y={106 + i * 66} s={40} p={go(f, at(raw))}>{t}</Txt></g>
        ))}
        <circle cx={130} cy={190} r={go(f, r, 9, Easing.in(Easing.quad)) * 620} fill={C.blue} />
        {on && <>
          <Grow x={214} y={90} p={pop(f, r + 5, 13)}><Txt x={212} y={104} s={62} c={C.white}>จ้างผลิต</Txt></Grow>
          <Grow x={536} y={82} p={pop(f, r + 11)}><Pill x={476} y={66} w={120} fill={C.white} c={C.blue}>เร็ว ๆ นี้</Pill></Grow>
          <Txt x={214} y={142} s={20} c={C.white} body p={go(f, r + 9)}>มีแบบแล้ว ผลิตเลย ไม่ต้องเปิดจอง</Txt>
          {["โพสต์งาน", "ทีมงานตรวจ", "ร้านเสนอราคา", "เลือกร้าน"].map((t, i) => (
            <Grow key={t} x={106 + i * 142} y={244} p={pop(f, r + 13 + i * 4)}>
              <rect x={40 + i * 142} y={210} width={132} height={68} rx={18} fill={C.white} />
              <Txt x={106 + i * 142} y={251} s={18} c={C.blue} a="middle">{t}</Txt>
            </Grow>
          ))}
        </>}
      </Slide>
      <Talker scene={14} x={on ? 34 : 28} y={on ? 34 : 70} size={on ? 168 : 212} worry={on ? 0 : 0.7} wide={on ? 1.5 : 0.85} />
    </>
  );
};

/** คำถามสุดท้าย และช่องทางติดต่อ */
export const S16 = ({ contact }: { contact: string }) => {
  const { f, at } = useScene(16), end = go(f, at(5.35), 16);
  return (
    <AbsoluteFill>
      <Slide bg={C.white}>
        <Txt x={40} y={80} s={35} p={go(f, at(1.82))}>แบบต่อไปที่ได้ผลิตจริง</Txt>
        <Txt x={40} y={128} s={35} p={go(f, at(3.9))}>เป็นของคุณหรือเปล่า?</Txt>
        <Pic n="rabbit" x={342} y={112} w={162} p={pop(f, at(2.3))} />
        <Pic n="teeb" x={458} y={98} w={170} p={pop(f, at(2.8))} />
      </Slide>
      <Talker scene={16} x={40} y={136} size={150} wide={1.2} />
      <AbsoluteFill style={{ top: "auto", height: 276, background: C.blue, translate: `0px ${(1 - end) * 276}px` }}>
        <svg viewBox="0 268 640 92" style={{ width: "100%", height: "100%" }}>
          <Txt x={40} y={313} s={38} c={C.white}>PrintDrop</Txt>
          <Txt x={600} y={312} s={26} c={C.white} a="end">เร็ว ๆ นี้ {contact}</Txt>
          <Txt x={40} y={343} s={13} c={C.white} body>เสียงพากย์สร้างด้วย AI ชื่อร้าน ราคา และยอดในคลิปเป็นตัวอย่าง</Txt>
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
