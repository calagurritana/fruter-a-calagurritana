// Renderiza fotogramas sueltos para revisar el montaje.
// Uso: REMOTION_CHROME=... node scripts/stills.mjs outDir seg1 seg2 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";

const [outDir, ...secs] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const opts = { serveUrl, browserExecutable: process.env.REMOTION_CHROME, chromiumOptions: { gl: "swangle" } };
const composition = await selectComposition({ ...opts, id: "MercadoNavideno" });
for (const s of secs) {
  const frame = Math.round(parseFloat(s) * composition.fps);
  const output = path.join(outDir, `t${String(s).padStart(5, "0")}.jpg`);
  await renderStill({ ...opts, composition, frame, output, imageFormat: "jpeg", scale: 0.5 });
  console.log("ok", output);
}
