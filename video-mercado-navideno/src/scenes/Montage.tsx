import React from "react";
import { AbsoluteFill, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { NightBg } from "../components/Common";
import { PhotoKey, Polaroid } from "../components/Photo";
import { C, F, clamp } from "../theme";

const ITEMS: { photo: PhotoKey; x: number; y: number; focus?: { x: number; y: number } }[] = [
  { photo: "personajes", x: 330, y: 300, focus: { x: 0.5, y: 0.35 } },
  { photo: "madreHija", x: 780, y: 270 },
  { photo: "cata", x: 1200, y: 310, focus: { x: 0.55, y: 0.5 } },
  { photo: "chef", x: 1620, y: 290, focus: { x: 0.45, y: 0.4 } },
  { photo: "nino", x: 360, y: 780 },
  { photo: "salaPanoramica", x: 800, y: 790 },
  { photo: "tallerFila", x: 1220, y: 770 },
  { photo: "mesaAsistentes", x: 1640, y: 800, focus: { x: 0.35, y: 0.5 } },
];

export const Montage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const size = 330;
  const banner = spring({ frame: frame - 4.4 * fps, fps, config: { damping: 12, stiffness: 110 } });
  return (
    <AbsoluteFill>
      <NightBg tint="#5a1420" />
      <AbsoluteFill style={{ scale: `${interpolate(frame, [0, 12 * fps], [1, 1.07], clamp)}` }}>
        {ITEMS.map((it, i) => {
          const f = frame - 10 - i * 15;
          const s = spring({ frame: f, fps, config: { damping: 13, stiffness: 120 } });
          const rot = (random(`pol-${i}`) - 0.5) * 22;
          return (
            <Polaroid
              key={i}
              photo={it.photo}
              size={size}
              focus={it.focus}
              style={{
                left: it.x - (size + 36) / 2,
                top: it.y - (size + 82) / 2,
                opacity: f < 0 ? 0 : interpolate(f, [0, 6], [0, 1], clamp),
                scale: `${1.6 - 0.6 * s}`,
                rotate: `${rot + (1 - s) * 25}deg`,
                translate: `0px ${(1 - s) * -120}px`,
              }}
            />
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "rgba(0,0,0,0.5)", opacity: interpolate(frame, [4.2 * fps, 5 * fps], [0, 1], clamp) }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            scale: `${banner}`,
            rotate: `${(1 - banner) * -8 - 2}deg`,
            background: `linear-gradient(180deg, ${C.red}, ${C.darkRed})`,
            padding: "26px 90px 40px",
            borderTop: `5px solid ${C.gold}`,
            borderBottom: `5px solid ${C.gold}`,
            boxShadow: "0 30px 60px rgba(0,0,0,0.55)",
          }}
        >
          <div style={{ fontFamily: F.script, fontSize: 130, color: C.cream, lineHeight: 1.1, textAlign: "center" }}>
            Un fin de semana para recordar
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
