import React from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";

export const Snow: React.FC<{ count?: number; opacity?: number; seed?: string }> = ({
  count = 140,
  opacity = 1,
  seed = "snow",
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity }}>
      {new Array(count).fill(0).map((_, i) => {
        const depth = random(`${seed}-d-${i}`);
        const size = 2 + depth * depth * 9;
        const speed = 35 + depth * 110;
        const x0 = random(`${seed}-x-${i}`) * width;
        const y0 = random(`${seed}-y-${i}`) * (height + 40);
        const sway = 10 + random(`${seed}-s-${i}`) * 30;
        const freq = 0.3 + random(`${seed}-f-${i}`) * 0.8;
        const y = ((y0 + speed * t) % (height + 40)) - 20;
        const x = (x0 + Math.sin(t * freq * 2 * Math.PI * 0.4 + i) * sway + t * 12 + width) % width;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: "50%",
              background: "white",
              opacity: 0.35 + depth * 0.55,
              filter: size > 8 ? "blur(2px)" : size > 5 ? "blur(0.8px)" : undefined,
              boxShadow: "0 0 6px rgba(255,255,255,0.6)",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
