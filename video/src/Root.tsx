import { Composition, Still } from "remotion";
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
    <Still id="StoryCover" component={Cover} width={1920} height={1080} defaultProps={{ tall: false }} />
    <Still id="ShortCover" component={Cover} width={1080} height={1920} defaultProps={{ tall: true }} />
  </>
);
