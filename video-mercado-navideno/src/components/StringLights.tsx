import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp } from "../theme";

const COLORS = ["#ff4d5e", "#ffd166", "#7bdc8f", "#fff4d6", "#ff9f43", "#8fd3ff"];

const quad = (p0: number[], p1: number[], p2: number[], t: number) => [
  (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
  (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
];

export const StringLights: React.FC<{
  delay?: number;
  y?: number;
  swags?: number;
  dip?: number;
  width?: number;
  bulbsPerSwag?: number;
}> = ({ delay = 0, y = -10, swags = 4, dip = 120, width = 1920, bulbsPerSwag = 7 }) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const draw = interpolate(frame, [0, 1.6 * fps], [0, 1], clamp);
  const segW = (width + 80) / swags;
  const segs = new Array(swags).fill(0).map((_, s) => {
    const x0 = -40 + s * segW;
    return { p0: [x0, y], p1: [x0 + segW / 2, y + dip * 2], p2: [x0 + segW, y] };
  });
  const d = segs.map((s, i) => `${i === 0 ? `M${s.p0[0]},${s.p0[1]}` : ""} Q${s.p1[0]},${s.p1[1]} ${s.p2[0]},${s.p2[1]}`).join(" ");
  const total = width + 80;
  const bulbs: { x: number; y: number; i: number }[] = [];
  segs.forEach((s, si) => {
    for (let b = 1; b <= bulbsPerSwag; b++) {
      const [bx, by] = quad(s.p0, s.p1, s.p2, b / (bulbsPerSwag + 1));
      bulbs.push({ x: bx, y: by, i: si * bulbsPerSwag + b });
    }
  });
  return (
    <svg width={width} height={y + dip * 1.4 + 60} style={{ position: "absolute", top: 0, left: 0, overflow: "visible" }}>
      <defs>
        <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <path
        d={d}
        fill="none"
        stroke="#1d1d1d"
        strokeWidth={3}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - draw}
      />
      {bulbs.map((b) => {
        const appear = (b.x + 40) / total;
        const local = frame - appear * 1.6 * fps;
        const s = spring({ frame: local, fps, config: { damping: 12, stiffness: 180 } });
        const twinkle = 0.55 + 0.45 * Math.sin(frame * 0.12 + b.i * 1.9) * Math.sin(frame * 0.05 + b.i);
        const col = COLORS[b.i % COLORS.length];
        return (
          <g key={b.i} transform={`translate(${b.x} ${b.y}) scale(${s})`}>
            <circle cx={0} cy={18} r={22} fill={col} opacity={0.55 * twinkle} filter="url(#glow)" />
            <rect x={-5} y={-2} width={10} height={9} rx={2} fill="#2a2a2a" />
            <ellipse cx={0} cy={17} rx={8} ry={12} fill={col} opacity={0.6 + 0.4 * twinkle} />
            <ellipse cx={-2.5} cy={13} rx={2.5} ry={4} fill="white" opacity={0.7} />
          </g>
        );
      })}
    </svg>
  );
};
