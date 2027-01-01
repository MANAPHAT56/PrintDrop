import { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, useCurrentFrame } from "remotion";
import "../fonts";
import { drawProduct, PRODUCTS } from "./models";

const Shot = ({ name, turn, far, w, h }: { name: string; turn?: number; far?: number; w: number; h: number }) => {
  const ref = useRef<HTMLCanvasElement>(null), [ready, setReady] = useState(false), [handle] = useState(() => delayRender("รอฟอนต์"));
  useLayoutEffect(() => { document.fonts.load("700 40px Kodchasan", "Pก").then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  useLayoutEffect(() => { if (ready && ref.current) drawProduct(ref.current, name, turn, far); }, [ready, name, turn, far]);
  return <canvas ref={ref} width={w} height={h} style={{ width: "100%", height: "100%" }} />;
};

/** หนึ่งเฟรมคือภาพสินค้าหนึ่งภาพ ส่งออกด้วย scripts/make-products.mjs */
export const Products = () => <Shot name={PRODUCTS[Math.min(useCurrentFrame(), PRODUCTS.length - 1)][0]} w={1200} h={1200} />;

/** วิดีโอตัวอย่างในเว็บ สินค้าหมุนช้า ๆ แล้วกลับมาที่เดิม */
export const ProductClip = ({ name }: { name: string }) => {
  const f = useCurrentFrame(), swing = Math.sin((f / 120) * Math.PI * 2);
  return <AbsoluteFill><Shot name={name} turn={swing * 0.6} far={interpolate(f, [0, 60, 119], [1.75, 1.5, 1.75])} w={540} h={960} /></AbsoluteFill>;
};
