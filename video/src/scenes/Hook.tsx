import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Headline } from "../parts";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const pill = { position: "absolute", borderRadius: 60, padding: "18px 40px", fontFamily: "IBM Plex Sans Thai", fontWeight: 600, fontSize: 50, whiteSpace: "nowrap" } as const;

/** 0-3 วินาที: ออกแบบเสร็จแล้ว ทำไมยังไม่ได้ขาย? */
export const Hook = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Headline name="คำถามเปิด" still>ออกแบบเสร็จแล้ว<br />ทำไมยังไม่ได้ขาย?</Headline>
      <div style={{ position: "absolute", left: 90, top: 580, width: 900, height: 960, borderRadius: 72, overflow: "hidden" }}>
        <Img src={staticFile("cat.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", scale: interpolate(frame, [0, 99], [1.02, 1.14]) }} />
      </div>
      <div style={{ ...pill, left: 130, top: 1290, background: "#ddf6e6", color: "#13743a", scale: interpolate(frame, [12, 22], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) }) }}>✓ แบบพร้อมแล้ว</div>
      <div style={{ ...pill, left: 130, top: 1412, background: "#fff1b8", color: "#7a4a00", scale: interpolate(frame, [38, 48], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) }) }}>◷ ยังไม่ได้ขายสักชิ้น</div>
    </AbsoluteFill>
  );
};
