import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Drip } from "../Drip";
import { Headline } from "../parts";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** แถบยอดจองแบบเดียวกับ Meter ใน apps/web/components/ui/index.tsx ขยายให้อ่านได้ในวิดีโอ */
const Meter = ({ paid }: { paid: number }) => {
  const p = Math.floor((paid / 50) * 100), full = p >= 100, color = full ? "#13743a" : "#1d4ed8";
  const [label, fg, bg] = full ? ["✓ ครบเป้า", "#13743a", "#ddf6e6"] : p >= 80 ? ["◷ ใกล้ครบเป้า", "#7a4a00", "#fff1b8"] : ["● กำลังรวมยอด", "#1d4ed8", "#e3eaff"];
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 560, borderRadius: 72, background: "#f5f7fc", padding: "60px 60px 56px", fontFamily: "IBM Plex Sans Thai", color: "#111318" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontFamily: "Kodchasan", fontWeight: 700, fontSize: 110, lineHeight: 1.2 }}>{p}%</div>
        <div style={{ borderRadius: 60, padding: "12px 32px", fontWeight: 600, fontSize: 42, color: fg, background: bg }}>{label}</div>
      </div>
      <div style={{ position: "relative", marginTop: 170, height: 32, borderRadius: 16, background: "#e3e8f2" }}>
        <div style={{ width: `${Math.min(100, (paid / 50) * 100)}%`, height: 32, borderRadius: 16, background: color }} />
        <div style={{ position: "absolute", bottom: 14, left: `clamp(56px, ${(paid / 50) * 100}%, calc(100% - 56px))`, translate: "-50% 0" }}>
          <Drip mood={full ? "cheer" : p >= 80 ? "happy" : "calm"} color={color} style={{ width: 128, display: "block" }} />
        </div>
      </div>
      <div style={{ marginTop: 36, fontSize: 46, fontWeight: 600 }}>ชำระแล้ว {Math.floor(paid)} จาก 50 ชิ้น</div>
    </div>
  );
};

/** 18-25 วินาที: ไม่ถึงเป้าคืนเงิน ถึงเป้าจึงผลิต */
export const Goal = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Headline name="คำถามที่สาม" from={0} durationInFrames={55}>ถ้ายอด<br />ไม่ถึงเป้าล่ะ?</Headline>
      <Headline name="คำตอบ ไม่ถึงเป้า" from={55} durationInFrames={75}>ไม่ผลิต และ<br />คืนเงินผู้จอง</Headline>
      <Headline name="คำตอบ ถึงเป้า" from={130} durationInFrames={89}>ถึงเป้า<br />จึงเริ่มผลิต</Headline>
      <Meter paid={interpolate(frame, [4, 40, 130, 168], [0, 30, 30, 50], { ...clamp, easing: Easing.inOut(Easing.cubic) })} />
      {/* ผลงานจางลงเมื่อไม่ถึงเป้า และกลับมาชัดเมื่อเริ่มผลิต */}
      <Img
        src={staticFile("cat.jpg")}
        style={{
          position: "absolute", left: 80, top: 1180, width: 920, height: 460, borderRadius: 72, objectFit: "cover", objectPosition: "50% 45%",
          opacity: interpolate(frame, [55, 68, 150, 168], [1, 0.18, 0.18, 1], clamp),
        }}
      />
      <div style={{ position: "absolute", left: 120, top: 1500, borderRadius: 60, padding: "16px 38px", background: "#ddf6e6", color: "#13743a", fontFamily: "IBM Plex Sans Thai", fontWeight: 600, fontSize: 50, scale: interpolate(frame, [168, 178], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) }) }}>✓ เริ่มผลิต</div>
      {/* ข้อความจริงจากหน้าผลงาน */}
      <div
        style={{
          position: "absolute", left: 80, top: 1255, width: 920, height: 310, borderRadius: 48, overflow: "hidden", border: "4px solid #1d4ed8", background: "#fff",
          opacity: interpolate(frame, [62, 70, 126, 134], [0, 1, 1, 0], clamp),
          translate: interpolate(frame, [62, 74], ["0px 80px", "0px 0px"], { ...clamp, easing: Easing.out(Easing.cubic) }),
        }}
      >
        <Img src={staticFile("screens/design-30.png")} style={{ position: "absolute", left: 0, top: 0, width: 1180, translate: "-26px -2682px" }} />
      </div>
    </AbsoluteFill>
  );
};
