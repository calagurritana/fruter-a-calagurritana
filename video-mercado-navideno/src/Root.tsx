import React from "react";
import { Composition } from "remotion";
import { MercadoNavideno, TOTAL_FRAMES } from "./MercadoNavideno";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition id="MercadoNavideno" component={MercadoNavideno} durationInFrames={TOTAL_FRAMES} fps={FPS} width={W} height={H} />
  );
};
