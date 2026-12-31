import { AbsoluteFill, Freeze } from "remotion";
import "../fonts";
import type { Cams } from "./three/stage";
import { SHORT } from "./timing";
import { C, Scene3D } from "./ui";

// กล้องเงยขึ้นให้ตัวละครอยู่ครึ่งล่าง เหลือผนังด้านบนไว้วางข้อความ
const camTall: Cams = () => [[0, [0.36, 1.42, 1.3], [0.08, 1.2, -0.6], 56]];
const camWide: Cams = () => [[0, [0.1, 1.3, 1.15], [-0.5, 1.06, -0.6], 45]];

/** ภาพปก แนวตั้งวางข้อความในกรอบกลาง 3:4 เพราะหน้าโปรไฟล์ของแอปตัดขอบบนและล่าง */
export const Cover = ({ tall }: { tall: boolean }) => (
  <AbsoluteFill style={{ background: C.night }}>
    <Freeze frame={26}><Scene3D scene={tall ? SHORT + 1 : 1} model={1} cams={tall ? camTall : camWide} tall={tall} /></Freeze>
    <AbsoluteFill style={{ background: tall ? "linear-gradient(rgba(11,20,48,.92) 12%, rgba(11,20,48,.7) 28%, rgba(11,20,48,0) 38%)" : "linear-gradient(90deg, rgba(11,20,48,.94) 30%, rgba(11,20,48,.6) 48%, rgba(11,20,48,0) 62%)" }} />
    <div style={{ position: "absolute", color: C.white, fontFamily: "Kodchasan", fontWeight: 700, lineHeight: 1.32, ...(tall ? { left: 0, right: 0, top: 256, textAlign: "center", fontSize: 110 } : { left: 96, top: 250, fontSize: 112 }) }}>
      แบบสวยขนาดนี้<br />ทำไมไม่มี{tall ? <span style={{ marginLeft: 14 }} /> : <br />}ใครผลิต?
    </div>
    <div style={{ position: "absolute", background: C.blue, color: C.white, borderRadius: 60, fontFamily: "Kodchasan", fontWeight: 700, fontSize: 68, lineHeight: 1.3, padding: "10px 54px 20px", ...(tall ? { left: "50%", top: 1560, translate: "-50% 0" } : { left: 96, top: 780 }) }}>PrintDrop</div>
  </AbsoluteFill>
);
