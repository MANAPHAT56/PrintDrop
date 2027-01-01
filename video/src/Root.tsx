import { Composition, Still } from "remotion";
import { PRODUCTS } from "./products/models";
import { ProductClip, Products } from "./products/Products";
import { Cover } from "./story/Cover";
import { Short } from "./story/Short";
import { Story } from "./story/Story";
import { shortTotal, total } from "./story/timing";
import { Teaser } from "./Teaser";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Teaser" component={Teaser} durationInFrames={900} fps={30} width={1080} height={1920} defaultProps={{ contact: "LINE: @779xnpix" }} />
    <Composition id="Story" component={Story} durationInFrames={total} fps={30} width={1920} height={1080} defaultProps={{ contact: "LINE @779xnpix" }} />
    <Composition id="Short" component={Short} durationInFrames={shortTotal} fps={30} width={1080} height={1920} defaultProps={{ contact: "LINE @779xnpix" }} />
    <Composition id="Products" component={Products} durationInFrames={PRODUCTS.length} fps={1} width={1200} height={1200} />
    <Composition id="ProductClip" component={ProductClip} durationInFrames={120} fps={20} width={540} height={960} defaultProps={{ name: "printdrop-tee" }} />
    <Still id="StoryCover" component={Cover} width={1920} height={1080} defaultProps={{ tall: false }} />
    <Still id="ShortCover" component={Cover} width={1080} height={1920} defaultProps={{ tall: true }} />
  </>
);
