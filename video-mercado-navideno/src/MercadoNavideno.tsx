import React, { useEffect, useState } from "react";
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming, TransitionPresentation } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { clockWipe } from "@remotion/transitions/clock-wipe";
import { Snow } from "./components/Snow";
import { Intro } from "./scenes/Intro";
import { Montage } from "./scenes/Montage";
import { Chapter1Card, Chapter1Photo } from "./scenes/Chapter1";
import { Chapter2Card, StepByStep, WorkshopFamily, WorkshopGallery, WorkshopSplit } from "./scenes/Chapter2";
import { Chapter3Card, ChefScene, FullHouse, WineScene } from "./scenes/Chapter3";
import { EndCard, Mosaic } from "./scenes/Finale";
import { FONT_LOADS, FPS, H, W, clamp } from "./theme";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPresentation = TransitionPresentation<any>;

/**
 * Línea de tiempo. `at` = segundo en el que la escena ya está totalmente
 * en pantalla (cuadra con los cambios de la música).
 * `t` = duración en fotogramas de la transición hacia la escena siguiente.
 */
const TIMELINE: { name: string; at: number; Comp: React.FC; t: number; to?: AnyPresentation }[] = [
  { name: "Intro", at: 0, Comp: Intro, t: 20, to: fade() },
  { name: "Montaje", at: 16, Comp: Montage, t: 20, to: slide({ direction: "from-right" }) },
  { name: "Cap1 portada", at: 28, Comp: Chapter1Card, t: 15, to: fade() },
  { name: "Cap1 personajes", at: 33, Comp: Chapter1Photo, t: 24, to: clockWipe({ width: W, height: H }) },
  { name: "Cap2 portada", at: 48, Comp: Chapter2Card, t: 15, to: fade() },
  { name: "Cap2 familia", at: 54, Comp: WorkshopFamily, t: 20, to: slide({ direction: "from-bottom" }) },
  { name: "Cap2 díptico", at: 63, Comp: WorkshopSplit, t: 15, to: fade() },
  { name: "Cap2 paso a paso", at: 72, Comp: StepByStep, t: 20, to: wipe({ direction: "from-left" }) },
  { name: "Cap2 galería", at: 98, Comp: WorkshopGallery, t: 24, to: clockWipe({ width: W, height: H }) },
  { name: "Cap3 portada", at: 112, Comp: Chapter3Card, t: 15, to: fade() },
  { name: "Cap3 chef", at: 118, Comp: ChefScene, t: 20, to: slide({ direction: "from-right" }) },
  { name: "Cap3 cata", at: 126, Comp: WineScene, t: 15, to: fade() },
  { name: "Cap3 sala llena", at: 134, Comp: FullHouse, t: 20, to: wipe({ direction: "from-right" }) },
  { name: "Mosaico gracias", at: 148, Comp: Mosaic, t: 30, to: fade() },
  { name: "Cierre", at: 164, Comp: EndCard, t: 0 },
];

export const TOTAL_SECONDS = 180;
export const TOTAL_FRAMES = TOTAL_SECONDS * FPS;

const begins = TIMELINE.map((s, i) => (i === 0 ? 0 : s.at * FPS - TIMELINE[i - 1].t));
const durations = TIMELINE.map((s, i) => (i === TIMELINE.length - 1 ? TOTAL_FRAMES - begins[i] : begins[i + 1] - begins[i] + s.t));

const useFonts = () => {
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Cargando fuentes"));
  useEffect(() => {
    Promise.all(FONT_LOADS.map((f) => document.fonts.load(f)))
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [continueRender, handle]);
};

export const MercadoNavideno: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <TransitionSeries>
        {TIMELINE.flatMap((s, i) => {
          const els = [
            <TransitionSeries.Sequence key={`s-${i}`} name={s.name} durationInFrames={durations[i]}>
              <s.Comp />
            </TransitionSeries.Sequence>,
          ];
          if (s.to && s.t > 0) {
            els.push(<TransitionSeries.Transition key={`t-${i}`} presentation={s.to} timing={linearTiming({ durationInFrames: s.t })} />);
          }
          return els;
        })}
      </TransitionSeries>
      <Snow count={130} opacity={0.75} />
      <AbsoluteFill
        style={{
          background: "black",
          opacity: interpolate(frame, [0, 12, durationInFrames - 36, durationInFrames - 1], [1, 0, 0, 1], clamp),
          pointerEvents: "none",
        }}
      />
      <Audio
        src={staticFile("musica.wav")}
        volume={(f) => interpolate(f, [0, 8, durationInFrames - 45, durationInFrames], [0, 0.72, 0.72, 0], clamp)}
      />
    </AbsoluteFill>
  );
};
