import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { Drip } from "../Drip";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 25-30 วินาที: CTA เดียว ช่องทางลงชื่อมาจาก props */
export const End = ({ contact }: { contact: string }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#fff", alignItems: "center", textAlign: "center", color: "#111318" }}>
      <svg viewBox="0 0 150 30" style={{ position: "absolute", top: 745, width: 560 }}>
        <g fill="#e3eaff"><rect x="33" y="0" width="84" height="8" rx="4" /><rect x="20" y="11" width="110" height="8" rx="4" /><rect x="6" y="22" width="138" height="8" rx="4" /></g>
      </svg>
      <Drip
        mood="cheer"
        style={{
          position: "absolute", top: 330, width: 360, transformOrigin: "50% 100%",
          translate: interpolate(frame, [8, 20], ["0px -900px", "0px 0px"], { ...clamp, easing: Easing.in(Easing.quad) }),
          scale: interpolate(frame, [19, 23, 29, 35], ["1 1", "1.15 0.84", "0.96 1.05", "1 1"], clamp),
        }}
      />
      <Interactive.Div name="ชื่อแบรนด์" style={{ position: "absolute", top: 880, fontFamily: "Kodchasan", fontWeight: 700, fontSize: 130, opacity: interpolate(frame, [20, 28], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>PrintDrop</Interactive.Div>
      <Interactive.Div name="เร็วๆ นี้" style={{ position: "absolute", top: 1070, fontFamily: "IBM Plex Sans Thai", fontWeight: 600, fontSize: 64, color: "#1d4ed8", opacity: interpolate(frame, [28, 36], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>เปิดให้ใช้เร็วๆ นี้</Interactive.Div>
      <Interactive.Div name="CTA" style={{ position: "absolute", top: 1220, borderRadius: 100, padding: "34px 56px", background: "#1d4ed8", color: "#fff", fontFamily: "Kodchasan", fontWeight: 700, fontSize: 56, whiteSpace: "nowrap", scale: interpolate(frame, [38, 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.34, 1.56, 0.64, 1) }) }}>ลงชื่อเป็นดีไซเนอร์กลุ่มแรก</Interactive.Div>
      {contact ? <div style={{ position: "absolute", top: 1400, fontFamily: "IBM Plex Sans Thai", fontWeight: 600, fontSize: 54, opacity: interpolate(frame, [50, 58], [0, 1], clamp) }}>{contact}</div> : null}
      {/* ภาพแมวใช้สัญญา CC BY 2.0 ต้องคงเครดิตนี้ไว้ */}
      <div style={{ position: "absolute", top: 1530, fontFamily: "IBM Plex Sans Thai", fontSize: 30, lineHeight: 1.5, color: "#565d6d" }}>ภาพงานพิมพ์ 3D: Creative Tools (CC BY 2.0) ตัดขอบภาพ<br />ชื่อร้าน ราคา และยอดจองในคลิปเป็นข้อมูลตัวอย่าง<br />เสียงพากย์สร้างด้วย AI</div>
    </AbsoluteFill>
  );
};
