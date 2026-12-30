import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, Img, Interactive, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Drip, DROP_PATH } from "./Drip";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const HeadlineInner = ({ children, style, still = false }: { readonly children: ReactNode; readonly style?: CSSProperties; /** แสดงเต็มตั้งแต่เฟรมแรก ใช้กับ Hook เพื่อให้ภาพหน้าปกอ่านได้ */ readonly still?: boolean }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute", left: 80, right: 80, top: 230, height: 270, display: "flex", alignItems: "center", justifyContent: "center",
        textAlign: "center", fontFamily: "Kodchasan", fontWeight: 700, fontSize: 92, lineHeight: 1.3, color: "#111318",
        opacity: still ? 1 : interpolate(frame, [0, 7], [0, 1], clamp),
        translate: still ? undefined : interpolate(frame, [0, 12], ["0px 50px", "0px 0px"], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) }),
        ...style,
      }}
    >
      <div>{children}</div>
    </div>
  );
};
/** หัวข้อด้านบน ตั้งเวลาเริ่มและความยาวได้เองใน Studio */
export const Headline = Interactive.create({ Component: HeadlineInner, layout: "none", schema: { ...Interactive.childrenSchema } });

export const Phone = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "absolute", left: 76, top: 540, width: 928, height: 1500, borderRadius: 84, background: "#111318", padding: "14px 14px 0" }}>
    <div style={{ position: "relative", width: 900, height: 1486, borderRadius: "70px 70px 0 0", overflow: "hidden", background: "#fff" }}>{children}</div>
  </div>
);
/** ภาพหน้าจอจริงกว้าง 1000px ย่อเหลือ 900 ค่า y คือระยะเลื่อนในภาพต้นฉบับ */
export const Screen = ({ src, y = 0, opacity = 1 }: { src: string; y?: number; opacity?: number }) => (
  <Img src={staticFile(`screens/${src}.png`)} style={{ position: "absolute", left: 0, top: 0, width: 900, translate: `0px ${-y * 0.9}px`, opacity }} />
);
/** วงกลมแสดงการแตะ x, y เป็นพิกัดบนจอโทรศัพท์ */
export const Tap = ({ x, y, at }: { x: number; y: number; at: number }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute", left: x - 60, top: y - 60, width: 120, height: 120, borderRadius: 60, background: "rgba(29,78,216,0.28)", border: "6px solid #1d4ed8",
        opacity: interpolate(frame, [at - 12, at - 6, at + 8, at + 16], [0, 1, 1, 0], clamp),
        scale: interpolate(frame, [at - 12, at, at + 4, at + 16], [1.5, 1, 0.8, 1.6], clamp),
      }}
    />
  );
};

/** โลโก้และคำแจ้งว่าเป็นข้อมูลตัวอย่าง อยู่ทุกฉากก่อนฉากจบ */
export const Header = ({ children }: { children?: ReactNode }) => (
  <div style={{ position: "absolute", left: 80, right: 80, top: 110, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: "Kodchasan", fontWeight: 700, fontSize: 46, color: "#111318" }}>
      <Drip mood="calm" style={{ width: 56 }} />PrintDrop
    </div>
    <div style={{ fontFamily: "IBM Plex Sans Thai", fontSize: 32, color: "#565d6d" }}>{children}</div>
  </div>
);

/** Transition ประจำแบรนด์: หยดขยายเต็มจอแล้วหยดลงไปเปิดฉากใหม่ ยาว 18 เฟรม ตัดฉากที่เฟรม 9 */
export const DropWipe = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <svg
        viewBox="0 0 48 56"
        style={{
          width: 300, flexShrink: 0,
          scale: interpolate(frame, [0, 8], [0, 14], { ...clamp, easing: Easing.in(Easing.quad) }),
          translate: interpolate(frame, [10, 18], ["0px 0px", "0px 3900px"], { ...clamp, easing: Easing.in(Easing.quad) }),
        }}
      >
        <path fill="#1d4ed8" d={DROP_PATH} />
      </svg>
    </AbsoluteFill>
  );
};
