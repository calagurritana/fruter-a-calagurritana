import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, F, clamp } from "../theme";
import { FadeUp, GoldRule, LetterReveal, Sparkles } from "./Text";

export const NightBg: React.FC<{ tint?: string }> = ({ tint = C.pine }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse at 50% 40%, ${tint} 0%, ${C.night} 60%, #061a13 100%)`,
    }}
  >
    <AbsoluteFill
      style={{
        opacity: 0.08,
        backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
        backgroundSize: "36px 36px",
      }}
    />
  </AbsoluteFill>
);

/** Muestra hijos entre dos fotogramas con fundido de entrada/salida. */
export const Visible: React.FC<{ from: number; to: number; fade?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  from,
  to,
  fade = 12,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  if (frame < from || frame > to) return null;
  const o = interpolate(frame, [from, from + fade, to - fade, to], [0, 1, 1, 0], clamp);
  return <AbsoluteFill style={{ opacity: o, ...style }}>{children}</AbsoluteFill>;
};

/** Portada de capítulo con icono animado. */
export const ChapterCard: React.FC<{
  n: number;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  iconHeight?: number;
}> = ({ n, title, subtitle, icon, iconHeight = 330 }) => {
  return (
    <AbsoluteFill>
      <NightBg />
      <Sparkles count={22} seed={`ch${n}`} />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 90 }}>
        <div style={{ height: iconHeight, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>{icon}</div>
        <FadeUp delay={10} style={{ marginTop: 40 }}>
          <div style={{ fontFamily: F.sans, fontWeight: 700, fontSize: 30, letterSpacing: 14, color: C.gold, textAlign: "center" }}>
            CAPÍTULO {n}
          </div>
        </FadeUp>
        <LetterReveal
          text={title}
          delay={16}
          stagger={1.2}
          style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 100, color: C.cream, marginTop: 14, textShadow: "0 8px 30px rgba(0,0,0,0.5)" }}
        />
        <div style={{ marginTop: 14 }}>
          <GoldRule delay={30} width={560} />
        </div>
        <FadeUp delay={38} style={{ marginTop: 6 }}>
          <div style={{ fontFamily: F.script, fontSize: 80, color: C.gold, textShadow: "0 0 24px rgba(229,185,92,0.35)" }}>{subtitle}</div>
        </FadeUp>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Pequeña huella de perro (para el capítulo 1). */
export const Paw: React.FC<{ size?: number; color?: string }> = ({ size = 50, color = "white" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <ellipse cx={50} cy={64} rx={22} ry={19} fill={color} />
    <ellipse cx={24} cy={40} rx={9} ry={12} fill={color} />
    <ellipse cx={42} cy={26} rx={9} ry={12} fill={color} />
    <ellipse cx={60} cy={26} rx={9} ry={12} fill={color} />
    <ellipse cx={77} cy={40} rx={9} ry={12} fill={color} />
  </svg>
);
