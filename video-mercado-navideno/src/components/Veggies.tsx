import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

const Pepper = () => (
  <g>
    <path d="M100,52 C60,40 34,70 40,120 C46,168 76,190 100,176 C124,190 154,168 160,120 C166,70 140,40 100,52 Z" fill="#d7192f" />
    <path d="M100,60 C92,100 92,150 100,176" stroke="#9c0f20" strokeWidth={4} fill="none" opacity={0.5} />
    <path d="M62,80 C56,100 58,130 66,150" stroke="white" strokeWidth={8} opacity={0.3} fill="none" strokeLinecap="round" />
    <path d="M86,54 C88,40 100,36 110,40 C116,30 122,22 128,20" stroke="#2f7a3f" strokeWidth={10} fill="none" strokeLinecap="round" />
    <path d="M78,56 C90,46 112,46 124,58 C110,62 92,62 78,56 Z" fill="#3c8f4a" />
  </g>
);

const Carrot = () => (
  <g>
    <path d="M76,60 C100,52 128,56 132,76 L104,186 C100,194 94,194 92,186 Z" fill="#f08a24" transform="rotate(-12 100 120)" />
    <g stroke="#c86812" strokeWidth={4} strokeLinecap="round" transform="rotate(-12 100 120)">
      <line x1={88} y1={90} x2={104} y2={92} />
      <line x1={96} y1={120} x2={110} y2={118} />
      <line x1={98} y1={150} x2={108} y2={152} />
    </g>
    <path d="M92,58 C80,30 70,22 60,18 M102,56 C102,30 106,18 112,8 M110,58 C124,34 136,28 148,26" stroke="#3c9a4c" strokeWidth={9} strokeLinecap="round" fill="none" />
  </g>
);

const Tomato = () => (
  <g>
    <circle cx={100} cy={112} r={66} fill="#e23b2e" />
    <ellipse cx={74} cy={92} rx={14} ry={22} fill="white" opacity={0.3} transform="rotate(30 74 92)" />
    <path d="M100,50 L112,62 L132,58 L118,70 L128,86 L106,76 L100,92 L94,76 L72,86 L82,70 L68,58 L88,62 Z" fill="#2f8a3f" />
    <path d="M100,52 C100,40 104,32 110,28" stroke="#2f7a3f" strokeWidth={7} strokeLinecap="round" fill="none" />
  </g>
);

const Artichoke = () => (
  <g>
    {[
      [100, 170, 52, 0],
      [70, 150, 40, -25],
      [130, 150, 40, 25],
      [100, 140, 46, 0],
      [76, 118, 36, -20],
      [124, 118, 36, 20],
      [100, 108, 40, 0],
      [100, 76, 32, 0],
    ].map(([x, y, s, r], i) => (
      <path
        key={i}
        d={`M${x},${y} C${x - s * 0.7},${y - s * 0.4} ${x - s * 0.4},${y - s * 1.1} ${x},${y - s * 1.3} C${x + s * 0.4},${y - s * 1.1} ${x + s * 0.7},${y - s * 0.4} ${x},${y} Z`}
        fill={i % 2 ? "#6f9a4a" : "#5b8a3c"}
        stroke="#3d6628"
        strokeWidth={3}
        transform={`rotate(${r} ${x} ${y})`}
      />
    ))}
    <rect x={94} y={168} width={12} height={22} rx={4} fill="#4c7a32" />
  </g>
);

const Cauliflower = () => (
  <g>
    <path d="M40,120 C30,170 80,190 100,186 C120,190 170,170 160,120 C140,150 60,150 40,120 Z" fill="#3f8f50" />
    <path d="M30,110 C20,150 50,176 76,170 C60,150 50,130 30,110 Z M170,110 C180,150 150,176 124,170 C140,150 150,130 170,110 Z" fill="#2f7a3f" />
    {[
      [100, 90, 30],
      [70, 104, 24],
      [130, 104, 24],
      [84, 76, 22],
      [116, 76, 22],
      [100, 120, 24],
      [64, 124, 18],
      [136, 124, 18],
    ].map(([x, y, r], i) => (
      <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? "#f3ead2" : "#fbf5e4"} stroke="#e2d6b4" strokeWidth={3} />
    ))}
  </g>
);

const ITEMS = [Pepper, Artichoke, Carrot, Cauliflower, Tomato];

/** Fila de verduras que entran botando al ritmo y luego "bailan". */
export const VeggieParade: React.FC<{ delay?: number; size?: number; gap?: number; beat?: number }> = ({
  delay = 0,
  size = 170,
  gap = 30,
  beat = 15,
}) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: "flex", gap }}>
      {ITEMS.map((Item, i) => {
        const s = spring({ frame: frame - i * beat, fps, config: { damping: 8, stiffness: 140 } });
        const bob = Math.abs(Math.sin(((frame - i * 7) * Math.PI) / (beat * 2))) * -14 * Math.min(1, Math.max(0, (frame - i * beat) / 30));
        return (
          <div
            key={i}
            style={{
              width: size,
              height: size,
              scale: `${s}`,
              translate: `0px ${(1 - s) * 120 + bob}px`,
              rotate: `${Math.sin((frame + i * 11) / 9) * 6}deg`,
            }}
          >
            <svg viewBox="0 0 200 200" width={size} height={size}>
              <Item />
            </svg>
          </div>
        );
      })}
    </div>
  );
};
