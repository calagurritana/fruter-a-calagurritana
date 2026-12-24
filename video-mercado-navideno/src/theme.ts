import "@fontsource/playfair-display/700.css";
import "@fontsource/playfair-display/400-italic.css";
import "@fontsource/great-vibes/400.css";
import "@fontsource/montserrat/500.css";
import "@fontsource/montserrat/700.css";
import "@fontsource/caveat/700.css";

export const C = {
  night: "#0b2a20",
  pine: "#13402f",
  green: "#2f7a4f",
  red: "#c0172f",
  darkRed: "#8e0f22",
  gold: "#e5b95c",
  lightGold: "#f6dc9b",
  cream: "#fbf3e3",
  white: "#ffffff",
};

export const F = {
  serif: '"Playfair Display", Georgia, serif',
  script: '"Great Vibes", cursive',
  sans: '"Montserrat", Arial, sans-serif',
  hand: '"Caveat", cursive',
};

export const FONT_LOADS = [
  '700 60px "Playfair Display"',
  'italic 400 60px "Playfair Display"',
  '400 60px "Great Vibes"',
  '500 60px "Montserrat"',
  '700 60px "Montserrat"',
  '700 60px "Caveat"',
];

export const FPS = 30;
export const W = 1920;
export const H = 1080;

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
