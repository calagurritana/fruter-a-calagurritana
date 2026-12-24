import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { NightBg } from "../components/Common";
import { Ornaments } from "../components/Ornaments";
import { StringLights } from "../components/StringLights";
import { FadeUp, GoldRule, LetterReveal, Sparkles } from "../components/Text";
import { C, F, clamp } from "../theme";

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <NightBg />
      <Sparkles count={30} seed="intro" />
      <StringLights delay={6} y={-10} dip={70} />
      <Ornaments
        items={[
          { x: 140, len: 190, r: 46, color: C.red, delay: 30 },
          { x: 330, len: 150, r: 34, color: C.gold, delay: 40 },
          { x: 520, len: 150, r: 26, color: "#2f8a57", delay: 50 },
          { x: 1400, len: 160, r: 28, color: "#2f8a57", delay: 46 },
          { x: 1590, len: 160, r: 38, color: C.red, delay: 36 },
          { x: 1780, len: 200, r: 48, color: C.gold, delay: 28 },
        ]}
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          paddingTop: 60,
          scale: `${interpolate(frame, [0, 16 * fps], [1, 1.05], clamp)}`,
        }}
      >
        <FadeUp delay={2.2 * fps}>
          <div style={{ fontFamily: F.sans, fontWeight: 700, fontSize: 34, letterSpacing: 16, color: C.lightGold, textAlign: "center" }}>
            CALAHORRA · LA RIOJA
          </div>
        </FadeUp>
        <LetterReveal
          text="Mercado Navideño"
          delay={3 * fps}
          stagger={3}
          style={{
            fontFamily: F.script,
            fontSize: 220,
            color: C.gold,
            lineHeight: 1.25,
            marginTop: 10,
            textShadow: "0 0 40px rgba(229,185,92,0.45), 0 10px 30px rgba(0,0,0,0.6)",
          }}
        />
        <GoldRule delay={5.6 * fps} width={700} />
        <FadeUp delay={6.2 * fps} style={{ marginTop: 18 }}>
          <div style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: 64, color: C.cream }}>Navidad 2026</div>
        </FadeUp>
        <FadeUp delay={8.4 * fps} style={{ marginTop: 34 }}>
          <div style={{ fontFamily: F.sans, fontWeight: 500, fontSize: 36, color: C.cream, opacity: 0.85, letterSpacing: 2 }}>
            Así vivimos un fin de semana muy especial
          </div>
        </FadeUp>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
