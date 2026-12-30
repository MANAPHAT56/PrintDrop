import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Headline } from "../parts";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const Box = () => (
  <svg viewBox="0 0 220 180" style={{ width: 270 }}>
    <rect x="4" y="4" width="212" height="172" rx="16" fill="#e3eaff" />
    <rect x="4" y="4" width="212" height="50" rx="16" fill="#c3d1fb" />
    <rect x="90" y="4" width="40" height="78" fill="#1d4ed8" />
  </svg>
);
// คอลัมน์และชั้นของกล่องแต่ละใบ เรียงตามลำดับที่ตกลงมา
const boxes = [[1, 0], [0, 0], [2, 0], [1, 1], [0, 1], [2, 1], [1, 2], [0, 2], [2, 2], [1, 3]];

/** 3-6 วินาที: ต้องลงทุนผลิตก่อน */
export const Stock = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      {boxes.map(([col, row], i) => (
        <div
          key={i}
          style={{
            position: "absolute", left: 115 + col * 290, top: 1330 - row * 232,
            translate: interpolate(frame, [6 + i * 5, 16 + i * 5], ["0px -1700px", "0px 0px"], { ...clamp, easing: Easing.in(Easing.quad) }),
            rotate: `${((i * 7) % 5) - 2}deg`,
          }}
        >
          <Box />
        </div>
      ))}
      {/* อยู่หลังกล่อง เพื่อให้กล่องตกผ่านด้านหลังข้อความ */}
      <Headline name="คำตอบแรก">เพราะต้อง<br />ลงทุนผลิตก่อน</Headline>
    </AbsoluteFill>
  );
};
