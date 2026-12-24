import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { ChapterCard, NightBg } from "../components/Common";
import { BlurBackdrop, CircleCrop, KenBurns, PhotoCard, PhotoKey, Polaroid } from "../components/Photo";
import { FadeUp, GoldRule, LetterReveal, Sparkles } from "../components/Text";
import { Wreath } from "../components/Wreath";
import { C, F, clamp } from "../theme";

export const Chapter2Card: React.FC = () => (
  <ChapterCard
    n={2}
    title="Taller de coronas navideñas"
    subtitle="Creatividad para toda la familia"
    icon={<Wreath size={320} delay={2} />}
    iconHeight={330}
  />
);

export const WorkshopFamily: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <BlurBackdrop photo="madreHija" dim={0.4} />
      <PhotoCard photo="madreHija" height={900} x={190} y={76} rotate={-2} duration={9.5 * fps} focus={{ x: 0.45, y: 0.5 }} />
      <Sparkles count={14} seed="fam" area={{ x: 1000, y: 150, w: 800, h: 750 }} />
      <AbsoluteFill style={{ left: 960, width: 860, justifyContent: "center", alignItems: "center", textAlign: "center" }}>
        <LetterReveal text="Manos a la obra" delay={0.5 * fps} stagger={2} style={{ fontFamily: F.script, fontSize: 150, color: C.gold, textShadow: "0 6px 24px rgba(0,0,0,0.6)" }} />
        <GoldRule delay={1.4 * fps} width={480} />
        <FadeUp delay={1.8 * fps} style={{ marginTop: 26 }}>
          <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 64, color: C.cream, lineHeight: 1.15, textShadow: "0 6px 24px rgba(0,0,0,0.6)" }}>
            Grandes y pequeños,
            <br />
            creando juntos
          </div>
        </FadeUp>
        <FadeUp delay={3 * fps} style={{ marginTop: 30 }}>
          <div style={{ fontFamily: F.sans, fontWeight: 500, fontSize: 36, color: C.cream, opacity: 0.9 }}>
            Una corona hecha a mano, con mucho cariño
          </div>
        </FadeUp>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const WorkshopSplit: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = spring({ frame, fps, config: { damping: 18, stiffness: 80 } });
  const b = spring({ frame: frame - 8, fps, config: { damping: 18, stiffness: 80 } });
  const line = interpolate(frame, [10, 40], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const banner = spring({ frame: frame - 1.6 * fps, fps, config: { damping: 14 } });
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <div style={{ position: "absolute", left: 0, top: 0, translate: `0px ${(1 - a) * -1080}px` }}>
        <KenBurns photo="nino" boxW={960} boxH={1080} from={{ scale: 1.05, x: 0.5, y: 0.45 }} to={{ scale: 1.2, x: 0.5, y: 0.5 }} duration={9.5 * fps} />
      </div>
      <div style={{ position: "absolute", left: 960, top: 0, translate: `0px ${(1 - b) * 1080}px` }}>
        <KenBurns photo="rubia" boxW={960} boxH={1080} from={{ scale: 1.2, x: 0.5, y: 0.5 }} to={{ scale: 1.05, x: 0.5, y: 0.45 }} duration={9.5 * fps} />
      </div>
      <div style={{ position: "absolute", left: 957, top: 540 - 540 * line, width: 6, height: 1080 * line, background: C.gold, boxShadow: "0 0 20px rgba(229,185,92,0.8)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 40%)" }} />
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 100 }}>
        <div
          style={{
            background: C.cream,
            padding: "22px 64px 26px",
            borderRadius: 8,
            boxShadow: "0 24px 50px rgba(0,0,0,0.5)",
            borderBottom: `8px solid ${C.red}`,
            scale: `${banner}`,
            textAlign: "center",
          }}
        >
          <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 58, color: C.pine }}>Abeto, cedro y eucalipto</div>
          <div style={{ fontFamily: F.script, fontSize: 64, color: C.red, marginTop: -6 }}>¡huele a Navidad!</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const STEPS: { title: string; desc: string; photo: PhotoKey; focus: { x: number; y: number }; zoom: number }[] = [
  { title: "La base", desc: "Un aro de espuma floral", photo: "mesaTaller", focus: { x: 0.1, y: 0.47 }, zoom: 3.0 },
  { title: "Los ramilletes", desc: "Verde fresco, ramita a ramita", photo: "mesaTaller", focus: { x: 0.64, y: 0.45 }, zoom: 2.2 },
  { title: "Bien sujeto", desc: "Se ata con alambre, vuelta a vuelta", photo: "nino", focus: { x: 0.5, y: 0.55 }, zoom: 2.4 },
  { title: "Los detalles", desc: "Lazo, piñas y naranja seca", photo: "tallerFila", focus: { x: 0.38, y: 0.23 }, zoom: 3.6 },
];

export const StepByStep: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const xs = [300, 740, 1180, 1620];
  const stepAt = (i: number) => 1.0 * fps + i * 3.4 * fps;
  const phase2 = 16.5 * fps;
  const rowOut = interpolate(frame, [phase2 - 15, phase2 + 10], [1, 0], clamp);
  return (
    <AbsoluteFill>
      <NightBg />
      <Sparkles count={16} seed="steps" />
      {/* Fase 1: pasos */}
      <AbsoluteFill style={{ opacity: rowOut, translate: `0px ${(1 - rowOut) * -60}px` }}>
        <AbsoluteFill style={{ alignItems: "center", top: 50 }}>
          <LetterReveal text="Paso a paso" delay={0} stagger={2} style={{ fontFamily: F.script, fontSize: 120, color: C.gold }} />
          <FadeUp delay={14}>
            <div style={{ fontFamily: F.sans, fontWeight: 700, fontSize: 32, letterSpacing: 8, color: C.cream, opacity: 0.85 }}>
              ASÍ SE HACE UNA CORONA NAVIDEÑA
            </div>
          </FadeUp>
        </AbsoluteFill>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
          {[0, 1, 2].map((i) => {
            const p = interpolate(frame, [stepAt(i + 1) - 20, stepAt(i + 1) + 5], [0, 1], clamp);
            const x1 = xs[i] + 165;
            const x2 = xs[i + 1] - 165;
            return (
              <line key={i} x1={x1} x2={x1 + (x2 - x1) * p} y1={580} y2={580} stroke={C.gold} strokeWidth={4} strokeDasharray="4 14" strokeLinecap="round" />
            );
          })}
        </svg>
        {STEPS.map((s, i) => (
          <div key={i} style={{ position: "absolute", left: xs[i] - 200, top: 430, width: 400, display: "flex", flexDirection: "column", alignItems: "center" }}>
            {frame >= stepAt(i) && (
              <>
                <CircleCrop photo={s.photo} d={300} focus={s.focus} zoom={s.zoom} delay={stepAt(i)} />
                <div
                  style={{
                    position: "absolute",
                    left: 70,
                    top: -14,
                    width: 74,
                    height: 74,
                    borderRadius: "50%",
                    background: C.red,
                    border: `4px solid ${C.gold}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.serif,
                    fontWeight: 700,
                    fontSize: 40,
                    color: C.cream,
                    scale: `${spring({ frame: frame - stepAt(i) - 10, fps, config: { damping: 9 } })}`,
                  }}
                >
                  {i + 1}
                </div>
                <FadeUp delay={stepAt(i) + 12} style={{ marginTop: 30, textAlign: "center" }}>
                  <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 48, color: C.cream }}>{s.title}</div>
                  <div style={{ fontFamily: F.sans, fontWeight: 500, fontSize: 30, color: C.lightGold, marginTop: 8, lineHeight: 1.3 }}>{s.desc}</div>
                </FadeUp>
              </>
            )}
          </div>
        ))}
      </AbsoluteFill>
      {/* Fase 2: corona terminada */}
      {frame > phase2 - 5 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 40 }}>
          <Wreath size={580} delay={phase2} speed={0.8} />
          <LetterReveal
            text="¡Corona lista!"
            delay={phase2 + 3.4 * fps}
            stagger={2}
            style={{ fontFamily: F.script, fontSize: 130, color: C.gold, marginTop: 24, textShadow: "0 0 30px rgba(229,185,92,0.4)" }}
          />
          <FadeUp delay={phase2 + 4.4 * fps}>
            <div style={{ fontFamily: F.sans, fontWeight: 500, fontSize: 36, color: C.cream, letterSpacing: 1 }}>Lista para recibir la Navidad en casa</div>
          </FadeUp>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

export const WorkshopGallery: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items: { photo: PhotoKey; caption: string; x: number; y: number; rot: number; focus: { x: number; y: number } }[] = [
    { photo: "tallerFila", caption: "¡Qué buen ambiente!", x: 120, y: 150, rot: -7, focus: { x: 0.5, y: 0.42 } },
    { photo: "mesaTaller", caption: "Cada corona, única", x: 720, y: 110, rot: 3, focus: { x: 0.5, y: 0.45 } },
    { photo: "madreHija", caption: "Hecha con cariño", x: 1320, y: 170, rot: 8, focus: { x: 0.55, y: 0.55 } },
  ];
  return (
    <AbsoluteFill>
      <BlurBackdrop photo="tallerFila" dim={0.3} />
      <AbsoluteFill style={{ scale: `${interpolate(frame, [0, 14 * fps], [1, 1.06], clamp)}` }}>
        {items.map((it, i) => {
          const f = frame - 8 - i * 0.8 * fps;
          const s = spring({ frame: f, fps, config: { damping: 13, stiffness: 100 } });
          const floatY = Math.sin((frame + i * 30) / 40) * 8;
          return (
            <Polaroid
              key={i}
              photo={it.photo}
              size={470}
              caption={it.caption}
              focus={it.focus}
              style={{
                left: it.x,
                top: it.y + floatY,
                opacity: f < 0 ? 0 : interpolate(f, [0, 6], [0, 1], clamp),
                rotate: `${it.rot + (1 - s) * 20}deg`,
                scale: `${1.5 - 0.5 * s}`,
              }}
            />
          );
        })}
      </AbsoluteFill>
      <Sparkles count={20} seed="gal" />
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 70 }}>
        <FadeUp delay={3.2 * fps}>
          <div style={{ fontFamily: F.script, fontSize: 92, color: C.gold, textShadow: "0 6px 20px rgba(0,0,0,0.7)" }}>
            ¡Gracias a todas las manos que participaron!
          </div>
        </FadeUp>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
