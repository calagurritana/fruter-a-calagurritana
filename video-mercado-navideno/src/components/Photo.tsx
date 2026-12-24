import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F, clamp } from "../theme";

export const PHOTOS = {
  personajes: { src: "fotos/01-personajes-huerta.jpg", w: 2200, h: 1238 },
  madreHija: { src: "fotos/02-corona-madre-hija.jpg", w: 1650, h: 2200 },
  nino: { src: "fotos/03-corona-nino.jpg", w: 1650, h: 2200 },
  mesaTaller: { src: "fotos/04-mesa-taller.jpg", w: 1650, h: 2200 },
  rubia: { src: "fotos/05-corona-rubia.jpg", w: 1650, h: 2200 },
  tallerFila: { src: "fotos/06-taller-fila.jpg", w: 1650, h: 2200 },
  cata: { src: "fotos/07-cata-vino.jpg", w: 2200, h: 1650 },
  salaPena: { src: "fotos/08-sala-pena.jpg", w: 1650, h: 2200 },
  salaPanoramica: { src: "fotos/09-sala-panoramica.jpg", w: 2200, h: 1650 },
  chef: { src: "fotos/10-chef.jpg", w: 1512, h: 2016 },
  mesaAsistentes: { src: "fotos/11-mesa-asistentes.jpg", w: 2200, h: 1650 },
} as const;

export type PhotoKey = keyof typeof PHOTOS;
export const ALL_PHOTOS = Object.keys(PHOTOS) as PhotoKey[];

/**
 * Foto a pantalla completa (o en un marco) con efecto Ken Burns.
 * Los hijos se posicionan en coordenadas de la propia foto (0–1),
 * así las anotaciones se mueven con el zoom.
 */
export const KenBurns: React.FC<{
  photo: PhotoKey;
  boxW?: number;
  boxH?: number;
  from?: { scale: number; x: number; y: number };
  to?: { scale: number; x: number; y: number };
  duration?: number;
  delay?: number;
  children?: (px: (fx: number, fy: number) => { left: number; top: number }) => React.ReactNode;
  style?: React.CSSProperties;
}> = ({ photo, boxW = 1920, boxH = 1080, from = { scale: 1.05, x: 0.5, y: 0.5 }, to = { scale: 1.18, x: 0.5, y: 0.5 }, duration = 300, delay = 0, children, style }) => {
  const frame = useCurrentFrame() - delay;
  const p = PHOTOS[photo];
  const t = interpolate(frame, [0, duration], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const scale = from.scale + (to.scale - from.scale) * t;
  const fx = from.x + (to.x - from.x) * t;
  const fy = from.y + (to.y - from.y) * t;
  // tamaño "cover"
  const cover = Math.max(boxW / p.w, boxH / p.h);
  const iw = p.w * cover * scale;
  const ih = p.h * cover * scale;
  // centrar el punto focal y limitar para no mostrar bordes
  let left = boxW / 2 - fx * iw;
  let top = boxH / 2 - fy * ih;
  left = Math.min(0, Math.max(boxW - iw, left));
  top = Math.min(0, Math.max(boxH - ih, top));
  const px = (ax: number, ay: number) => ({ left: ax * iw, top: ay * ih });
  return (
    <div style={{ position: "relative", width: boxW, height: boxH, overflow: "hidden", ...style }}>
      <div style={{ position: "absolute", left, top, width: iw, height: ih }}>
        <Img src={staticFile(p.src)} style={{ width: iw, height: ih, display: "block" }} />
        {children && <div style={{ position: "absolute", inset: 0 }}>{children(px)}</div>}
      </div>
    </div>
  );
};

/** Fondo desenfocado de la propia foto, para encajar retratos en 16:9. */
export const BlurBackdrop: React.FC<{ photo: PhotoKey; dim?: number }> = ({ photo, dim = 0.45 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.night }}>
      <Img
        src={staticFile(PHOTOS[photo].src)}
        style={{
          position: "absolute",
          inset: -80,
          width: "calc(100% + 160px)",
          height: "calc(100% + 160px)",
          objectFit: "cover",
          filter: `blur(38px) brightness(${dim}) saturate(1.2)`,
          scale: `${1.1 + frame * 0.0004}`,
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(0,0,0,0.5) 100%)" }} />
    </AbsoluteFill>
  );
};

/** Retrato en tarjeta con borde crema, sombra y ligera entrada. */
export const PhotoCard: React.FC<{
  photo: PhotoKey;
  height: number;
  x: number;
  y: number;
  delay?: number;
  rotate?: number;
  zoomTo?: number;
  duration?: number;
  focus?: { x: number; y: number };
}> = ({ photo, height, x, y, delay = 0, rotate = 0, zoomTo = 1.12, duration = 300, focus = { x: 0.5, y: 0.5 } }) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const p = PHOTOS[photo];
  const width = (height * p.w) / p.h;
  const s = spring({ frame, fps, config: { damping: 15, stiffness: 90 } });
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: width + 28,
        height: height + 28,
        padding: 14,
        background: C.cream,
        borderRadius: 10,
        boxShadow: "0 30px 70px rgba(0,0,0,0.55)",
        rotate: `${rotate + (1 - s) * 6}deg`,
        scale: `${0.85 + 0.15 * s}`,
        opacity: interpolate(frame, [0, 12], [0, 1], clamp),
      }}
    >
      <KenBurns photo={photo} boxW={width} boxH={height} from={{ scale: 1, ...focus }} to={{ scale: zoomTo, ...focus }} duration={duration} delay={delay} style={{ borderRadius: 4 }} />
    </div>
  );
};

/** Polaroid con pie manuscrito. */
export const Polaroid: React.FC<{
  photo: PhotoKey;
  size: number;
  caption?: string;
  focus?: { x: number; y: number };
  style?: React.CSSProperties;
}> = ({ photo, size, caption, focus = { x: 0.5, y: 0.5 }, style }) => (
  <div
    style={{
      position: "absolute",
      width: size + 36,
      padding: "18px 18px 0 18px",
      height: size + 36 + (caption ? 84 : 46),
      background: "#fdfbf5",
      boxShadow: "0 24px 50px rgba(0,0,0,0.5)",
      borderRadius: 4,
      ...style,
    }}
  >
    <KenBurns photo={photo} boxW={size} boxH={size} from={{ scale: 1, ...focus }} to={{ scale: 1, ...focus }} duration={1} />
    {caption && (
      <div style={{ fontFamily: F.hand, fontWeight: 700, fontSize: Math.round(size * 0.12), color: "#333", textAlign: "center", marginTop: 12 }}>{caption}</div>
    )}
  </div>
);

/** Recorte circular de una foto con anillo dorado que se dibuja. */
export const CircleCrop: React.FC<{
  photo: PhotoKey;
  d: number;
  focus: { x: number; y: number };
  zoom: number;
  delay?: number;
}> = ({ photo, d, focus, zoom, delay = 0 }) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12, stiffness: 120 } });
  const ring = interpolate(frame, [4, 30], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const p = PHOTOS[photo];
  const iw = d * zoom * (1 + Math.max(0, frame) * 0.0008);
  const ih = (iw * p.h) / p.w;
  let left = d / 2 - focus.x * iw;
  let top = d / 2 - focus.y * ih;
  left = Math.min(0, Math.max(d - iw, left));
  top = Math.min(0, Math.max(d - ih, top));
  return (
    <div style={{ position: "relative", width: d, height: d, scale: `${s}` }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }}>
        <Img src={staticFile(p.src)} style={{ position: "absolute", left, top, width: iw, height: ih }} />
      </div>
      <svg width={d + 24} height={d + 24} style={{ position: "absolute", left: -12, top: -12, rotate: "-90deg" }}>
        <circle cx={(d + 24) / 2} cy={(d + 24) / 2} r={d / 2 + 6} fill="none" stroke={C.gold} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ring} />
      </svg>
    </div>
  );
};
