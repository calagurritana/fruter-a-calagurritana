import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { NightBg } from "../components/Common";
import { ALL_PHOTOS, KenBurns } from "../components/Photo";
import { Ornaments } from "../components/Ornaments";
import { StringLights } from "../components/StringLights";
import { FadeUp, GoldRule, LetterReveal, Sparkles } from "../components/Text";
import { Wreath } from "../components/Wreath";
import { C, F, clamp } from "../theme";

export const Mosaic: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cols = 4;
  const gap = 10;
  const cw = (1920 - gap * (cols + 1)) / cols;
  const ch = (1080 - gap * 4) / 3;
  const order = [3, 8, 0, 10, 5, 1, 11, 6, 2, 9, 4, 7];
  const tiles = new Array(12).fill(0).map((_, i) => (i === 3 ? null : ALL_PHOTOS[i < 3 ? i : i - 1]));
  const dim = interpolate(frame, [5 * fps, 6 * fps], [0, 0.6], clamp);
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <AbsoluteFill style={{ scale: `${interpolate(frame, [0, 16 * fps], [1.0, 1.08], clamp)}` }}>
        {tiles.map((photo, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const at = 8 + order.indexOf(i) * 8;
          const p = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: gap + col * (cw + gap),
                top: gap + row * (ch + gap),
                width: cw,
                height: ch,
                transform: `perspective(1400px) rotateY(${(1 - p) * 90}deg)`,
                opacity: p > 0.02 ? 1 : 0,
                borderRadius: 6,
                overflow: "hidden",
              }}
            >
              {photo ? (
                <KenBurns
                  photo={photo}
                  boxW={cw}
                  boxH={ch}
                  from={{ scale: 1.0, x: 0.5, y: 0.45 }}
                  to={{ scale: 1.08 + random(`mz-${i}`) * 0.08, x: 0.5, y: 0.45 }}
                  duration={16 * fps}
                />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    background: `linear-gradient(160deg, ${C.red}, ${C.darkRed})`,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div style={{ fontFamily: F.script, fontSize: 74, color: C.cream }}>Calahorra</div>
                  <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 84, color: C.gold, marginTop: -10 }}>2026</div>
                </div>
              )}
            </div>
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(6,26,19,${dim})` }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <LetterReveal
          text="¡Gracias, Calahorra!"
          delay={5.6 * fps}
          stagger={2.5}
          style={{ fontFamily: F.script, fontSize: 200, color: C.gold, textShadow: "0 0 40px rgba(229,185,92,0.5), 0 10px 30px rgba(0,0,0,0.8)" }}
        />
        <GoldRule delay={7 * fps} width={640} />
        <FadeUp delay={7.4 * fps} style={{ marginTop: 20 }}>
          <div style={{ fontFamily: F.sans, fontWeight: 500, fontSize: 42, color: C.cream, textShadow: "0 4px 16px rgba(0,0,0,0.8)" }}>
            por hacer tan especial este Mercado Navideño
          </div>
        </FadeUp>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const EndCard: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <NightBg tint="#174a36" />
      <Sparkles count={30} seed="end" />
      <StringLights delay={0} y={-10} dip={60} />
      <Ornaments
        items={[
          { x: 1700, len: 220, r: 44, color: C.red, delay: 20 },
          { x: 1830, len: 120, r: 30, color: C.gold, delay: 30 },
          { x: 90, len: 140, r: 32, color: C.gold, delay: 26 },
        ]}
      />
      <div style={{ position: "absolute", left: 150, top: 250 }}>
        <Wreath size={640} delay={6} speed={0.9} />
      </div>
      <AbsoluteFill style={{ left: 850, width: 980, justifyContent: "center", alignItems: "center", textAlign: "center", paddingTop: 80 }}>
        <LetterReveal
          text="¡Feliz Navidad!"
          delay={1.2 * fps}
          stagger={3}
          style={{ fontFamily: F.script, fontSize: 150, color: C.gold, textShadow: "0 0 40px rgba(229,185,92,0.45)" }}
        />
        <FadeUp delay={2.8 * fps}>
          <div style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: 66, color: C.cream, marginTop: -6 }}>y próspero 2027</div>
        </FadeUp>
        <div style={{ marginTop: 34 }}>
          <GoldRule delay={3.6 * fps} width={600} />
        </div>
        <FadeUp delay={4.2 * fps} style={{ marginTop: 24 }}>
          <div style={{ fontFamily: F.sans, fontWeight: 700, fontSize: 32, letterSpacing: 8, color: C.lightGold }}>MERCADO NAVIDEÑO</div>
          <div style={{ fontFamily: F.sans, fontWeight: 500, fontSize: 32, letterSpacing: 8, color: C.cream, marginTop: 10 }}>CALAHORRA · 2026</div>
        </FadeUp>
        <FadeUp delay={6 * fps} style={{ marginTop: 50 }}>
          <div style={{ fontFamily: F.hand, fontWeight: 700, fontSize: 56, color: C.cream, opacity: 0.9 }}>¡Nos vemos en la próxima!</div>
        </FadeUp>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
