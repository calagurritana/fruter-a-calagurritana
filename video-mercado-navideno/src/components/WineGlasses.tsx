import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { C, clamp } from "../theme";

const BOWL = "M-62,-250 C-70,-170 -66,-110 -40,-82 C-24,-66 -10,-62 -6,-58 L6,-58 C10,-62 24,-66 40,-82 C66,-110 70,-170 62,-250 Z";

const Glass: React.FC<{ fill: number; color: string; id: string; frame: number }> = ({ fill, color, id, frame }) => {
  const top = -64 - fill * 160;
  const wave = (x: number) => Math.sin(x / 18 + frame / 6) * 4 * fill;
  let d = `M-80,${top + wave(-80)}`;
  for (let x = -80; x <= 80; x += 10) d += ` L${x},${top + wave(x)}`;
  d += " L80,0 L-80,0 Z";
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={BOWL} />
        </clipPath>
        <linearGradient id={`${id}-g`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.85} />
          <stop offset="100%" stopColor={color} stopOpacity={1} />
        </linearGradient>
      </defs>
      <path d={BOWL} fill="rgba(255,255,255,0.08)" />
      <g clipPath={`url(#${id})`}>
        <path d={d} fill={`url(#${id}-g)`} />
      </g>
      <path d={BOWL} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={4} />
      <path d="M-44,-230 C-50,-170 -46,-130 -32,-108" stroke="white" strokeWidth={6} opacity={0.35} fill="none" strokeLinecap="round" />
      <rect x={-5} y={-60} width={10} height={56} fill="rgba(255,255,255,0.8)" />
      <ellipse cx={0} cy={0} rx={52} ry={10} fill="rgba(255,255,255,0.8)" />
    </g>
  );
};

/** Dos copas (blanco y tinto) que se llenan y brindan. */
export const WineGlasses: React.FC<{ delay?: number; size?: number }> = ({ delay = 0, size = 520 }) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const fill = interpolate(frame, [0.2 * fps, 2 * fps], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const clinkT = 2.4 * fps;
  const tilt = spring({ frame: frame - clinkT + 12, fps, config: { damping: 10, stiffness: 120 } });
  const burst = interpolate(frame, [clinkT, clinkT + 18], [0, 1], clamp);
  const appear = spring({ frame, fps, config: { damping: 14 } });
  return (
    <svg width={size} height={size * 0.75} viewBox="-260 -330 520 390" style={{ overflow: "visible", opacity: appear }}>
      <g transform={`translate(${-95 + 22 * tilt} 40) rotate(${16 * tilt})`}>
        <Glass fill={fill * 0.62} color={C.lightGold} id="g-white" frame={frame} />
      </g>
      <g transform={`translate(${95 - 22 * tilt} 40) rotate(${-16 * tilt})`}>
        <Glass fill={fill * 0.55} color="#7a0f22" id="g-red" frame={frame + 20} />
      </g>
      {burst > 0 && burst < 1 && (
        <g transform="translate(0 -250)" opacity={1 - burst}>
          {new Array(12).fill(0).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            const r1 = 20 + burst * 40;
            const r2 = 40 + burst * 110;
            return (
              <line
                key={i}
                x1={Math.cos(a) * r1}
                y1={Math.sin(a) * r1}
                x2={Math.cos(a) * r2}
                y2={Math.sin(a) * r2}
                stroke={C.gold}
                strokeWidth={6}
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}
    </svg>
  );
};
