import { Audio } from "@remotion/media";
import type { ReactNode } from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import "../fonts";
import { sounds } from "./sounds";
import { S02, S04, S06, S08, S10, S12, S14, S16 } from "./slides";
import { FPS, line, starts, useScene } from "./timing";
import { C, Caption, go, pop, Scene3D } from "./ui";

const card = { background: "#fff", borderRadius: 26, padding: "18px 30px 22px", fontFamily: "Kodchasan", fontWeight: 700, color: C.ink } as const;

/** เลือกสี เลือกไซซ์ จ่ายเงินจอง ขึ้นข้างฉาก 3 มิติตามคำพูด */
const Checkout = () => {
  const { f, at } = useScene(11), size = at(2), pay = at(2.8);
  return (
    <div style={{ position: "absolute", left: 90, top: 210, width: 470, display: "grid", gap: 22 }}>
      <div style={{ ...card, scale: pop(f, at(1.34)) }}>
        <div style={{ fontSize: 40 }}>เลือกสี</div>
        <div style={{ display: "flex", gap: 20, marginTop: 14 }}>{["#fff", "#15181f", C.blue].map((c, i) => <div key={c} style={{ width: 74, height: 74, borderRadius: 40, background: c, border: "2px solid #c6cfe2", outline: i === 2 && f >= at(1.7) ? `6px solid ${C.blue}` : undefined, outlineOffset: 5 }} />)}</div>
      </div>
      <div style={{ ...card, scale: pop(f, size) }}>
        <div style={{ fontSize: 40 }}>เลือกไซซ์</div>
        <div style={{ display: "flex", gap: 14, marginTop: 12 }}>{["S", "M", "L", "XL"].map((c) => <div key={c} style={{ width: 86, height: 70, borderRadius: 20, display: "grid", placeItems: "center", fontSize: 34, background: c === "M" && f >= size + 9 ? C.blue : C.sky, color: c === "M" && f >= size + 9 ? "#fff" : C.blue }}>{c}</div>)}</div>
      </div>
      <div style={{ ...card, scale: pop(f, pay), background: C.blue, color: "#fff", textAlign: "center", fontSize: 44 }}>จ่ายเงินจอง ฿590</div>
    </div>
  );
};

/** จ้างผลิตไม่มีระบบคุ้มครองเงิน ต้องอ่านได้ตลอดฉาก */
const HireNote = () => {
  const { f } = useScene(15);
  return (
    <div style={{ position: "absolute", left: 60, top: 48, display: "grid", gap: 14, justifyItems: "start", opacity: go(f, 0, 6) }}>
      <div style={{ ...card, fontSize: 40, padding: "8px 26px 14px", color: C.blue }}>จ้างผลิต เร็ว ๆ นี้</div>
      <div style={{ background: "rgba(17,19,24,.8)", color: "#fff", borderRadius: 18, padding: "10px 24px 14px", fontFamily: "IBM Plex Sans Thai", fontWeight: 600, fontSize: 32, lineHeight: 1.4 }}>PrintDrop ไม่ได้ถือเงิน และไม่คุ้มครองการคืนเงินของงานแบบนี้</div>
    </div>
  );
};

const Sample = ({ scene }: { scene: number }) => {
  const { f, at } = useScene(scene), dark = scene % 2 === 1 || scene === 4 || scene === 6 || (scene === 14 && f >= at(4.2) + 8);
  return (
  <div style={{ position: "absolute", right: 26, top: 18, fontFamily: "IBM Plex Sans Thai", fontWeight: 600, fontSize: 26, color: dark ? "#fff" : C.grey, background: scene % 2 ? "rgba(17,19,24,.6)" : undefined, borderRadius: 12, padding: "2px 14px 5px" }}>ภาพและตัวเลขตัวอย่าง</div>
  );
};

export type StoryProps = { /** ช่องทางลงชื่อในฉากจบ */ contact: string };
export const Story = ({ contact }: StoryProps) => {
  const scenes: [string, ReactNode][] = [
    ["ห้องดีไซเนอร์", <Scene3D scene={1} />], ["มีคนซื้อไหม", <S02 />], ["หน้าร้านกลางคืน", <Scene3D scene={3} />], ["สามความกลัว", <S04 />],
    ["ร้านว่างงาน", <Scene3D scene={5} />], ["เปิดตัว PrintDrop", <S06 />], ["โพสต์แบบ", <Scene3D scene={7} />], ["สนใจซื้อ", <S08 />],
    ["ร้านยื่นเสนอราคา", <Scene3D scene={9} />], ["เทียบราคา", <S10 />], ["เปิดจอง", <><Scene3D scene={11} /><Checkout /></>], ["ถึงเป้าหรือไม่", <S12 />],
    ["ผลิตจริง", <Scene3D scene={13} />], ["จ้างผลิต", <S14 />], ["ร้านเสนอราคางานจ้าง", <><Scene3D scene={15} /><HireNote /></>], ["คำถามสุดท้าย", <S16 contact={contact} />],
  ];
  return (
    <AbsoluteFill style={{ background: C.night }}>
      {scenes.map(([name, view], i) => (
        <Sequence key={name} name={`${i + 1} ${name}`} from={starts[i]} durationInFrames={line(i + 1).frames}>
          {view}
          {i < 15 && <Sample scene={i + 1} />}
          <Caption scene={i + 1} />
          <Audio name="เสียงพูด" from={Math.round(line(i + 1).lead * FPS)} src={staticFile(`story/voice/${String(i + 1).padStart(2, "0")}.wav`)} />
        </Sequence>
      ))}
      <Audio name="ดนตรี" src={staticFile("story/music.wav")} volume={0.5} />
      {sounds.map(([file, from, volume], i) => <Audio key={i} name={file} from={from} src={staticFile(file)} volume={volume} />)}
    </AbsoluteFill>
  );
};
