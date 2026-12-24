import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

export type OrnamentSpec = { x: number; len: number; r: number; color: string; delay: number };

export const Ornament: React.FC<OrnamentSpec & { i: number }> = ({ x, len, r, color, delay, i }) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const drop = spring({ frame, fps, config: { damping: 9, stiffness: 70, mass: 1.2 } });
  const swing = Math.sin((frame + i * 13) / 22) * 4 * (0.4 + 0.6 * Math.exp(-Math.max(0, frame) / 90));
  const id = `orn-${i}`;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 0,
        width: r * 2,
        marginLeft: -r,
        transformOrigin: `${r}px 0px`,
        translate: `0px ${(drop - 1) * (len + r * 2 + 40)}px`,
        rotate: `${swing}deg`,
      }}
    >
      <svg width={r * 2} height={len + r * 2 + 10} style={{ overflow: "visible" }}>
        <defs>
          <radialGradient id={id} cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="white" stopOpacity={0.9} />
            <stop offset="18%" stopColor={color} stopOpacity={1} />
            <stop offset="100%" stopColor="black" stopOpacity={0.55} />
          </radialGradient>
          <radialGradient id={`${id}-b`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={color} />
          </radialGradient>
        </defs>
        <line x1={r} y1={0} x2={r} y2={len} stroke="#e5b95c" strokeWidth={2} opacity={0.8} />
        <rect x={r - r * 0.28} y={len - 4} width={r * 0.56} height={r * 0.32} rx={3} fill="#d4a94c" />
        <circle cx={r} cy={len + r} r={r} fill={`url(#${id}-b)`} />
        <circle cx={r} cy={len + r} r={r} fill={`url(#${id})`} />
        <path
          d={`M${r * 0.15},${len + r * 0.85} Q${r},${len + r * 1.25} ${r * 1.85},${len + r * 0.85}`}
          stroke="#f6dc9b"
          strokeWidth={r * 0.1}
          fill="none"
          opacity={0.7}
        />
      </svg>
    </div>
  );
};

export const Ornaments: React.FC<{ items: OrnamentSpec[] }> = ({ items }) => (
  <>
    {items.map((o, i) => (
      <Ornament key={i} i={i} {...o} />
    ))}
  </>
);
