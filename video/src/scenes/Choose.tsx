import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Headline, Phone, Screen, Tap } from "../parts";

/** 10-18 วินาที: ร้านเสนอราคา เลือกร้าน แล้วเปิดจอง ภาพทุกช่วงมาจากหน้าจอจริง */
export const Choose = () => {
  const frame = useCurrentFrame();
  const y = interpolate(frame, [118, 138], [0, 560], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Headline name="ขั้น 1" from={0} durationInFrames={70}>ร้านเสนอราคา</Headline>
      <Headline name="ขั้น 2" from={70} durationInFrames={65}>คุณเลือกร้าน</Headline>
      <Headline name="ขั้น 3" from={135} durationInFrames={114}>แล้วเปิดจอง</Headline>
      <Phone>
        {frame < 164 ? (
          <Screen src={frame < 88 ? "quote-1" : frame < 108 ? "quote-2" : "quote-3"} y={y} />
        ) : (
          <Screen src="design-0" y={interpolate(frame, [185, 215], [0, 600], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) })} />
        )}
        <Tap x={172} y={292} at={88} />
        <Tap x={450} y={1194} at={160} />
      </Phone>
    </AbsoluteFill>
  );
};
