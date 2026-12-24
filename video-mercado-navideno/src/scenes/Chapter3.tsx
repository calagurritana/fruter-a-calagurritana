import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ChapterCard, Visible } from "../components/Common";
import { BlurBackdrop, KenBurns, PhotoCard } from "../components/Photo";
import { FadeUp, GoldRule, HandCircle, HandNote, LetterReveal, LowerThird, Sparkles } from "../components/Text";
import { WineGlasses } from "../components/WineGlasses";
import { C, F, clamp } from "../theme";

export const Chapter3Card: React.FC = () => (
  <ChapterCard
    n={3}
    title="Cata y show cooking"
    subtitle="en la Peña Philips"
    icon={<WineGlasses delay={4} size={420} />}
    iconHeight={330}
  />
);

export const ChefScene: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <BlurBackdrop photo="chef" dim={0.38} />
      <PhotoCard photo="chef" height={900} x={1920 - 190 - 675 - 28} y={76} rotate={2} duration={8.5 * fps} focus={{ x: 0.45, y: 0.35 }} zoomTo={1.15} />
      <Sparkles count={12} seed="chef" area={{ x: 120, y: 160, w: 820, h: 700 }} />
      <AbsoluteFill style={{ width: 1000, justifyContent: "center", alignItems: "center", textAlign: "center" }}>
        <LetterReveal text="Show cooking" delay={0.4 * fps} stagger={2} style={{ fontFamily: F.script, fontSize: 150, color: C.gold, textShadow: "0 6px 24px rgba(0,0,0,0.6)" }} />
        <GoldRule delay={1.3 * fps} width={480} />
        <FadeUp delay={1.7 * fps} style={{ marginTop: 26 }}>
          <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 68, color: C.cream, textShadow: "0 6px 24px rgba(0,0,0,0.6)" }}>La cocina, en directo</div>
        </FadeUp>
        <FadeUp delay={2.7 * fps} style={{ marginTop: 22 }}>
          <div style={{ fontFamily: F.sans, fontWeight: 500, fontSize: 36, color: C.cream, opacity: 0.9 }}>Bocados creativos para maridar</div>
        </FadeUp>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const WineScene: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <KenBurns photo="cata" from={{ scale: 1.0, x: 0.5, y: 0.5 }} to={{ scale: 1.2, x: 0.52, y: 0.5 }} duration={8.6 * fps}>
        {(px) => {
          const tapa = px(0.34, 0.655);
          const r = px(0.085, 0.09);
          const note = px(0.27, 0.42);
          return (
            <Visible from={1.4 * fps} to={8.6 * fps}>
              <HandCircle x={tapa.left} y={tapa.top} rx={r.left} ry={r.top} delay={1.4 * fps} color={C.lightGold} />
              <HandNote
                text="¡Bocados de otro planeta!"
                x={note.left}
                y={note.top}
                delay={2 * fps}
                size={70}
                color={C.lightGold}
                rotate={-5}
                arrow={{ dx: tapa.left - note.left - 10, dy: tapa.top - r.top - note.top - 6, bend: 30 }}
              />
            </Visible>
          );
        }}
      </KenBurns>
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 35%)" }} />
      <LowerThird title="Blanco y tinto para maridar" subtitle="Cata de vinos en la Peña Philips" delay={3.6 * fps} align="right" />
    </AbsoluteFill>
  );
};

export const FullHouse: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p2 = 7 * fps;
  const a = spring({ frame: frame - p2, fps, config: { damping: 18, stiffness: 80 } });
  const b = spring({ frame: frame - p2 - 6, fps, config: { damping: 18, stiffness: 80 } });
  const ribbon = spring({ frame: frame - 0.8 * fps, fps, config: { damping: 11, stiffness: 120 } });
  return (
    <AbsoluteFill style={{ background: C.night }}>
      {/* Fase 1: panorámica */}
      <AbsoluteFill style={{ opacity: interpolate(frame, [p2 + 10, p2 + 25], [1, 0], clamp) }}>
        <KenBurns photo="salaPanoramica" from={{ scale: 1.12, x: 0.35, y: 0.5 }} to={{ scale: 1.12, x: 0.65, y: 0.45 }} duration={7.6 * fps} />
        <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 45%)" }} />
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 110 }}>
          <div
            style={{
              scale: `${ribbon}`,
              rotate: `${(1 - ribbon) * 10 - 2}deg`,
              background: `linear-gradient(180deg, ${C.red}, ${C.darkRed})`,
              padding: "14px 70px 22px",
              borderTop: `5px solid ${C.gold}`,
              borderBottom: `5px solid ${C.gold}`,
              boxShadow: "0 24px 50px rgba(0,0,0,0.6)",
            }}
          >
            <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 110, color: C.cream }}>¡Sala llena!</div>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      {/* Fase 2: díptico */}
      {frame > p2 - 2 && (
        <AbsoluteFill>
          <div style={{ position: "absolute", left: 0, top: 0, translate: `${(1 - a) * -1300}px 0px` }}>
            <KenBurns photo="mesaAsistentes" boxW={1236} boxH={1080} from={{ scale: 1.0, x: 0.45, y: 0.5 }} to={{ scale: 1.12, x: 0.4, y: 0.45 }} duration={7.5 * fps} delay={p2} />
          </div>
          <div style={{ position: "absolute", left: 1242, top: 0, translate: `${(1 - b) * 700}px 0px` }}>
            <KenBurns photo="salaPena" boxW={678} boxH={1080} from={{ scale: 1.15, x: 0.5, y: 0.4 }} to={{ scale: 1.0, x: 0.5, y: 0.45 }} duration={7.5 * fps} delay={p2} />
          </div>
          <div style={{ position: "absolute", left: 1236, top: 0, width: 6, height: 1080, background: C.gold, opacity: b }} />
          <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 42%)" }} />
          <AbsoluteFill style={{ justifyContent: "flex-end", paddingLeft: 110, paddingBottom: 90 }}>
            <FadeUp delay={p2 + 0.9 * fps}>
              <div style={{ fontFamily: F.sans, fontWeight: 700, fontSize: 30, letterSpacing: 8, color: C.gold }}>COMO DICE LA PEÑA PHILIPS…</div>
            </FadeUp>
            <LetterReveal
              text="«Mientras el cuerpo aguante»"
              delay={p2 + 1.4 * fps}
              stagger={1.5}
              style={{ fontFamily: F.script, fontSize: 112, color: C.cream, textShadow: "0 6px 24px rgba(0,0,0,0.8)" }}
            />
          </AbsoluteFill>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
