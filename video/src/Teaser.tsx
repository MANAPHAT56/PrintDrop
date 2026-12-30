import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import "./fonts";
import { DropWipe, Header } from "./parts";
import { Choose } from "./scenes/Choose";
import { End } from "./scenes/End";
import { Goal } from "./scenes/Goal";
import { Hook } from "./scenes/Hook";
import { Post } from "./scenes/Post";
import { Stock } from "./scenes/Stock";

export type TeaserProps = { /** ช่องทางลงชื่อ เช่น LINE @ชื่อบัญชี เว้นว่างแล้วไม่แสดง */ contact: string };

/** แต่ละฉากตัดที่กลาง DropWipe พอดี (เริ่ม wipe ก่อนตัด 9 เฟรม) */
export const Teaser = ({ contact }: TeaserProps) => (
  <AbsoluteFill style={{ background: "#fff" }}>
    <Sequence name="1 Hook" durationInFrames={90}><Hook /></Sequence>
    <Sequence name="2 ต้องลงทุนก่อน" from={90} durationInFrames={90}><Stock /></Sequence>
    <Sequence name="3 โพสต์ผลงาน" from={180} durationInFrames={120}><Post /></Sequence>
    <Sequence name="4 เลือกร้าน เปิดจอง" from={300} durationInFrames={240}><Choose /></Sequence>
    <Sequence name="5 ถึงเป้าหรือไม่ถึง" from={540} durationInFrames={210}><Goal /></Sequence>
    <Sequence name="6 CTA" from={750} durationInFrames={150}><End contact={contact} /></Sequence>
    <Sequence name="โลโก้และคำแจ้ง" durationInFrames={750}><Header>ภาพและตัวเลขตัวอย่าง</Header></Sequence>

    <Sequence name="Wipe 1" from={81} durationInFrames={19}><DropWipe /></Sequence>
    <Sequence name="Wipe 2" from={171} durationInFrames={19}><DropWipe /></Sequence>
    <Sequence name="Wipe 3" from={291} durationInFrames={19}><DropWipe /></Sequence>
    <Sequence name="Wipe 4" from={531} durationInFrames={19}><DropWipe /></Sequence>
    <Sequence name="Wipe 5" from={741} durationInFrames={19}><DropWipe /></Sequence>

    <Audio name="ดนตรี" src={staticFile("audio/music.wav")} volume={0.5} />
    <Audio name="หยด 1" from={81} src={staticFile("audio/drop.wav")} volume={0.8} />
    <Audio name="หยด 2" from={171} src={staticFile("audio/drop.wav")} volume={0.8} />
    <Audio name="หยด 3" from={291} src={staticFile("audio/drop.wav")} volume={0.8} />
    <Audio name="แตะเลือกร้าน" from={388} src={staticFile("audio/tap.wav")} volume={0.7} />
    <Audio name="แตะเปิดจอง" from={460} src={staticFile("audio/tap.wav")} volume={0.7} />
    <Audio name="หยด 4" from={531} src={staticFile("audio/drop.wav")} volume={0.8} />
    <Audio name="ครบเป้า" from={706} src={staticFile("audio/done.wav")} volume={0.8} />
    <Audio name="หยด 5" from={741} src={staticFile("audio/drop.wav")} volume={0.8} />
  </AbsoluteFill>
);
