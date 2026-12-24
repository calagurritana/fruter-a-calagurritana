import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ChapterCard, Paw, Visible } from "../components/Common";
import { KenBurns } from "../components/Photo";
import { HandCircle, HandNote, LowerThird } from "../components/Text";
import { VeggieParade } from "../components/Veggies";
import { C, clamp } from "../theme";

export const Chapter1Card: React.FC = () => (
  <ChapterCard
    n={1}
    title="La huerta sale a la calle"
    subtitle="Personajes muy calagurritanos"
    icon={<VeggieParade delay={4} size={150} gap={36} />}
    iconHeight={260}
  />
);

export const Chapter1Photo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = 15.6 * fps;
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <KenBurns photo="personajes" from={{ scale: 1.0, x: 0.5, y: 0.5 }} to={{ scale: 1.25, x: 0.5, y: 0.5 }} duration={dur}>
        {(px) => {
          const head = px(0.51, 0.3);
          const r = px(0.12, 0.24);
          const note = px(0.74, 0.14);
          const dogs = px(0.57, 0.8);
          const dogNote = px(0.78, 0.74);
          return (
            <>
              <Visible from={1.2 * fps} to={9 * fps}>
                <HandCircle x={head.left} y={head.top} rx={r.left} ry={r.top} delay={1.2 * fps} />
                <HandNote
                  text="¡La huerta cobra vida!"
                  x={note.left}
                  y={note.top}
                  delay={1.9 * fps}
                  size={78}
                  color={C.lightGold}
                  arrow={{ dx: head.left + r.left * 0.9 - note.left, dy: head.top - note.top + 10, bend: -30 }}
                />
              </Visible>
              <Visible from={5 * fps} to={10.5 * fps}>
                <HandNote
                  text={"¡Y hasta los dálmatas\nse apuntaron!"}
                  x={dogNote.left}
                  y={dogNote.top}
                  delay={5 * fps}
                  size={62}
                  rotate={-3}
                  arrow={{ sx: -250, sy: 10, dx: dogs.left - dogNote.left, dy: dogs.top - dogNote.top, bend: 30 }}
                />
              </Visible>
            </>
          );
        }}
      </KenBurns>
      {/* huellas que cruzan la parte baja */}
      <AbsoluteFill>
        {new Array(12).fill(0).map((_, i) => {
          const t0 = 6 * fps + i * 6;
          const o = interpolate(frame, [t0, t0 + 6, t0 + 40, t0 + 60], [0, 0.9, 0.9, 0], clamp);
          return (
            <div key={i} style={{ position: "absolute", left: 150 + i * 135, top: 980 - (i % 2) * 34, opacity: o, rotate: "80deg" }}>
              <Paw size={42} />
            </div>
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 35%)" }} />
      <LowerThird title="Calahorra, tierra de huerta" subtitle="Las verduras salieron a saludar a los vecinos" delay={10.2 * fps} />
    </AbsoluteFill>
  );
};
