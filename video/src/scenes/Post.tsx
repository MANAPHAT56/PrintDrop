import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Headline, Phone, Screen } from "../parts";

/** 6-10 วินาที: หน้าโพสต์ผลงานจริง */
export const Post = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Headline name="คำถามที่สอง">ถ้าให้คนจอง<br />ก่อนผลิตล่ะ?</Headline>
      <Phone>
        <Screen src="post-full" y={interpolate(frame, [40, 80], [4650, 6380], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) })} />
      </Phone>
    </AbsoluteFill>
  );
};
