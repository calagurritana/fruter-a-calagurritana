import React from "react";
import { Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F, clamp } from "../theme";

/** Texto que aparece letra a letra (sube + desenfoque). */
export const LetterReveal: React.FC<{
  text: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, stagger = 2, style }) => {
  const frame = useCurrentFrame() - delay;
  return (
    <div style={{ whiteSpace: "pre", ...style }}>
      {text.split("").map((ch, i) => {
        const f = frame - i * stagger;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: interpolate(f, [0, 12], [0, 1], clamp),
              translate: `0px ${interpolate(f, [0, 18], [40, 0], { ...clamp, easing: Easing.out(Easing.back(1.6)) })}px`,
              filter: `blur(${interpolate(f, [0, 12], [8, 0], clamp)}px)`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

/** Aparición suave genérica (opacidad + desplazamiento). */
export const FadeUp: React.FC<{
  delay?: number;
  dist?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ delay = 0, dist = 40, style, children }) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 200 } });
  return (
    <div style={{ opacity: interpolate(frame, [0, 15], [0, 1], clamp), translate: `0px ${(1 - s) * dist}px`, ...style }}>
      {children}
    </div>
  );
};

/** Línea dorada con rombo central que crece desde el centro. */
export const GoldRule: React.FC<{ delay?: number; width?: number }> = ({ delay = 0, width = 520 }) => {
  const frame = useCurrentFrame() - delay;
  const p = interpolate(frame, [0, 24], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <svg width={width} height={24} viewBox={`0 0 ${width} 24`}>
      <line x1={width / 2 - (width / 2 - 20) * p} x2={width / 2 - 18} y1={12} y2={12} stroke={C.gold} strokeWidth={2.5} opacity={p} />
      <line x1={width / 2 + 18} x2={width / 2 + (width / 2 - 20) * p} y1={12} y2={12} stroke={C.gold} strokeWidth={2.5} opacity={p} />
      <rect x={width / 2 - 7} y={5} width={14} height={14} fill={C.gold} transform={`rotate(45 ${width / 2} 12) scale(1)`} style={{ transformOrigin: `${width / 2}px 12px`, scale: `${p}` }} />
    </svg>
  );
};

/** Destellos/estrellitas que parpadean en un área. */
export const Sparkles: React.FC<{ count?: number; seed?: string; area?: { x: number; y: number; w: number; h: number }; color?: string }> = ({
  count = 18,
  seed = "sp",
  area = { x: 0, y: 0, w: 1920, h: 1080 },
  color = C.lightGold,
}) => {
  const frame = useCurrentFrame();
  return (
    <>
      {new Array(count).fill(0).map((_, i) => {
        const x = area.x + random(`${seed}-x-${i}`) * area.w;
        const y = area.y + random(`${seed}-y-${i}`) * area.h;
        const per = 40 + random(`${seed}-p-${i}`) * 60;
        const ph = random(`${seed}-ph-${i}`) * per;
        const k = Math.max(0, Math.sin(((frame + ph) / per) * Math.PI * 2));
        const s = 10 + random(`${seed}-s-${i}`) * 22;
        return (
          <svg key={i} width={s} height={s} viewBox="-10 -10 20 20" style={{ position: "absolute", left: x, top: y, opacity: k, scale: `${0.4 + k * 0.6}`, rotate: `${frame * 1.5}deg` }}>
            <path d="M0,-10 C1,-2 2,-1 10,0 C2,1 1,2 0,10 C-1,2 -2,1 -10,0 C-2,-1 -1,-2 0,-10 Z" fill={color} />
          </svg>
        );
      })}
    </>
  );
};

/** Rótulo inferior tipo "lower third" con barra roja y dorada. */
export const LowerThird: React.FC<{ title: string; subtitle?: string; delay?: number; out?: number; align?: "left" | "right" }> = ({
  title,
  subtitle,
  delay = 0,
  out = 99999,
  align = "left",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inn = spring({ frame: frame - delay, fps, config: { damping: 16 } });
  const o = interpolate(frame, [out, out + 12], [1, 0], clamp);
  return (
    <div style={{ position: "absolute", ...(align === "left" ? { left: 110 } : { right: 110 }), bottom: 110, opacity: o }}>
      <div
        style={{
          background: `linear-gradient(90deg, ${C.darkRed}, ${C.red})`,
          padding: "20px 44px 22px 34px",
          borderLeft: `10px solid ${C.gold}`,
          borderRadius: 6,
          boxShadow: "0 18px 40px rgba(0,0,0,0.45)",
          translate: `${(inn - 1) * (align === "left" ? 700 : -700)}px 0px`,
          clipPath: `inset(0 ${(1 - inn) * 100}% 0 0)`,
        }}
      >
        <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: 56, color: C.cream, lineHeight: 1.1 }}>{title}</div>
        {subtitle && (
          <div style={{ fontFamily: F.sans, fontWeight: 500, fontSize: 32, color: C.lightGold, marginTop: 6, letterSpacing: 1 }}>{subtitle}</div>
        )}
      </div>
    </div>
  );
};

/** Etiqueta manuscrita con flecha dibujada. */
export const HandNote: React.FC<{
  text: string;
  x: number;
  y: number;
  delay?: number;
  arrow?: { dx: number; dy: number; bend?: number; sx?: number; sy?: number };
  size?: number;
  color?: string;
  rotate?: number;
}> = ({ text, x, y, delay = 0, arrow, size = 64, color = "white", rotate = -4 }) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 10, stiffness: 140 } });
  const draw = interpolate(frame, [6, 26], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: x, top: y }}>
      {arrow && (
        <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
          <path
            d={`M${arrow.sx ?? 0},${arrow.sy ?? 0} Q${((arrow.sx ?? 0) + arrow.dx) / 2 + (arrow.bend ?? 40)},${((arrow.sy ?? 0) + arrow.dy) / 2 - (arrow.bend ?? 40)} ${arrow.dx},${arrow.dy}`}
            stroke={color}
            strokeWidth={6}
            fill="none"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - draw}
            style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.6))" }}
          />
          {draw > 0.95 && (
            <circle cx={arrow.dx} cy={arrow.dy} r={9} fill={color} style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.6))" }} />
          )}
        </svg>
      )}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          translate: "-50% -50%",
          fontFamily: F.hand,
          fontWeight: 700,
          fontSize: size,
          color,
          whiteSpace: "pre",
          textAlign: "center",
          lineHeight: 1,
          textShadow: "0 4px 14px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.9)",
          scale: `${s}`,
          rotate: `${rotate}deg`,
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** Círculo dibujado a mano alrededor de algo. */
export const HandCircle: React.FC<{ x: number; y: number; rx: number; ry: number; delay?: number; color?: string }> = ({
  x,
  y,
  rx,
  ry,
  delay = 0,
  color = C.gold,
}) => {
  const frame = useCurrentFrame() - delay;
  const draw = interpolate(frame, [0, 22], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const d = `M${x + rx},${y} C${x + rx},${y - ry * 1.3} ${x - rx * 1.1},${y - ry * 1.2} ${x - rx},${y + ry * 0.1} C${x - rx * 0.9},${y + ry * 1.3} ${x + rx * 1.2},${y + ry * 1.1} ${x + rx * 1.05},${y - ry * 0.35}`;
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
      <path
        d={d}
        stroke={color}
        strokeWidth={7}
        fill="none"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - draw}
        style={{ filter: "drop-shadow(0 3px 8px rgba(0,0,0,0.6))" }}
      />
    </svg>
  );
};
