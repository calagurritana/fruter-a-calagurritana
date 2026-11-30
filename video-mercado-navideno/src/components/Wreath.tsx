import React from "react";
import { interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp } from "../theme";

const GREENS = ["#1f6b45", "#2f8a57", "#3f9c6a", "#17583a", "#5aa784", "#7fb8a0"];

/**
 * Corona navideña que se "construye": hojas que brotan en círculo,
 * después bayas y rodajas de naranja, y por último el lazo.
 */
export const Wreath: React.FC<{ size?: number; delay?: number; speed?: number }> = ({
  size = 400,
  delay = 0,
  speed = 1,
}) => {
  const frame = (useCurrentFrame() - delay) * speed;
  const { fps } = useVideoConfig();
  const N = 96;
  const R = 130;
  const leafDur = 1.8 * fps;
  const leaves = new Array(N).fill(0).map((_, i) => {
    const a = (i / N) * Math.PI * 2 - Math.PI / 2;
    const ring = i % 3;
    const rr = R + (ring - 1) * 19 + (random(`wr-r-${i}`) - 0.5) * 8;
    const rot = (a * 180) / Math.PI + 90 + (ring - 1) * 35 + (random(`wr-a-${i}`) - 0.5) * 30;
    const s = spring({ frame: frame - (i / N) * leafDur, fps, config: { damping: 11, stiffness: 160 } });
    return { x: 200 + Math.cos(a) * rr, y: 200 + Math.sin(a) * rr, rot, s, col: GREENS[Math.floor(random(`wr-c-${i}`) * GREENS.length)], i };
  });
  const berries = new Array(9).fill(0).map((_, k) => {
    const a = (k / 9) * Math.PI * 2 - Math.PI / 2 + 0.2;
    const s = spring({ frame: frame - leafDur - k * 3, fps, config: { damping: 8, stiffness: 200 } });
    return { x: 200 + Math.cos(a) * (R + 4), y: 200 + Math.sin(a) * (R + 4), s, k };
  });
  const oranges = [0.15, 0.4, 0.62, 0.88].map((p, k) => {
    const a = p * Math.PI * 2 - Math.PI / 2;
    const s = spring({ frame: frame - leafDur - 10 - k * 4, fps, config: { damping: 10, stiffness: 160 } });
    return { x: 200 + Math.cos(a) * (R - 6), y: 200 + Math.sin(a) * (R - 6), s, k };
  });
  const bow = spring({ frame: frame - leafDur - 28, fps, config: { damping: 9, stiffness: 120 } });
  const glow = interpolate(frame, [leafDur, leafDur + 40], [0, 1], clamp);
  return (
    <svg width={size} height={size} viewBox="0 0 400 400" style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id="wr-glow">
          <stop offset="55%" stopColor="#e5b95c" stopOpacity={0} />
          <stop offset="72%" stopColor="#e5b95c" stopOpacity={0.35} />
          <stop offset="100%" stopColor="#e5b95c" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={200} cy={200} r={200} fill="url(#wr-glow)" opacity={glow} />
      {leaves.map((l) => (
        <g key={l.i} transform={`translate(${l.x} ${l.y}) rotate(${l.rot}) scale(${l.s})`}>
          <path d="M0,-30 C12,-18 12,8 0,22 C-12,8 -12,-18 0,-30 Z" fill={l.col} />
          <path d="M0,-26 L0,18" stroke="rgba(255,255,255,0.25)" strokeWidth={1.5} />
        </g>
      ))}
      {oranges.map((o) => (
        <g key={o.k} transform={`translate(${o.x} ${o.y}) scale(${o.s})`}>
          <circle r={17} fill="#f39a2b" stroke="#c96b12" strokeWidth={3} />
          <circle r={12} fill="#ffc46b" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((j) => (
            <line key={j} x1={0} y1={0} x2={Math.cos((j * Math.PI) / 4) * 12} y2={Math.sin((j * Math.PI) / 4) * 12} stroke="#f39a2b" strokeWidth={1.5} />
          ))}
        </g>
      ))}
      {berries.map((b) => (
        <g key={b.k} transform={`translate(${b.x} ${b.y}) scale(${b.s})`}>
          <circle cx={-6} cy={2} r={7} fill="#c0172f" />
          <circle cx={6} cy={3} r={7} fill="#d62839" />
          <circle cx={0} cy={-6} r={7} fill="#b0102a" />
          <circle cx={-2} cy={-8} r={2} fill="white" opacity={0.7} />
        </g>
      ))}
      <g transform={`translate(200 ${200 + R + 6}) scale(${bow})`}>
        <path d="M0,0 C-30,-40 -70,-30 -62,-2 C-56,22 -20,14 0,0 Z" fill="#c0172f" stroke="#8e0f22" strokeWidth={3} />
        <path d="M0,0 C30,-40 70,-30 62,-2 C56,22 20,14 0,0 Z" fill="#c0172f" stroke="#8e0f22" strokeWidth={3} />
        <path d="M-6,4 L-30,62 L-18,56 L-10,68 L4,8 Z" fill="#c0172f" stroke="#8e0f22" strokeWidth={2} />
        <path d="M6,4 L30,62 L18,56 L10,68 L-4,8 Z" fill="#d62839" stroke="#8e0f22" strokeWidth={2} />
        <ellipse cx={0} cy={0} rx={12} ry={11} fill="#d62839" stroke="#8e0f22" strokeWidth={3} />
      </g>
    </svg>
  );
};
