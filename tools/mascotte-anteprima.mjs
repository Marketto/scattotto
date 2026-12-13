// R00/R01: anteprima della mascotte per la pagina di proposte: 240, 96 e 48 px (anche la mini), su chiaro e su scuro,
// con tre espressioni. Serve a vedere subito se si legge in piccolo e se regge il tema scuro.
//   npm run mascotte -- [--modulo js/mascot.js] [--dest docs/proposte/mascotte.png] [--umori happy,joy,sleep]
// Il modulo esporta mascotSVG({ mood, size, uid, mini }): così si confrontano anche varianti in prova (es. docs/proposte/A.mjs).
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL, fileURLToPath } from "node:url";
import sharp from "sharp";

/** Foglio PNG: righe chiaro/scuro; colonne = umori a 240 px, poi 96 e 48 px (normale) e 48 px (mini). */
export async function sheet(mascotSVG, { moods = ["happy", "joy", "sleep"], bg = ["#fff7fb", "#1d1a2b"] } = {}) {
  const big = 240, pad = 16, cols = moods.length, W = pad + cols * (big + pad) + 96 + pad + 48 + pad + 48 + pad, H = pad + bg.length * (big + pad);
  const png = async (svg, s) => sharp(Buffer.from(svg)).resize(s, s).png().toBuffer();
  const layers = [];
  for (const [r, color] of bg.entries()) {
    const y = pad + r * (big + pad);
    layers.push({ input: { create: { width: W - 2 * pad, height: big, channels: 4, background: color } }, left: pad, top: y });
    for (const [i, mood] of moods.entries()) layers.push({ input: await png(mascotSVG({ mood, uid: `a${r}${i}` }), big), left: pad + i * (big + pad), top: y });
    let x = pad + cols * (big + pad);
    layers.push({ input: await png(mascotSVG({ uid: `b${r}` }), 96), left: x, top: y + (big - 96) / 2 }); x += 96 + pad;
    layers.push({ input: await png(mascotSVG({ uid: `c${r}` }), 48), left: x, top: y + (big - 48) / 2 }); x += 48 + pad;
    layers.push({ input: await png(mascotSVG({ uid: `d${r}`, mini: true }), 48), left: x, top: y + (big - 48) / 2 });
  }
  return sharp({ create: { width: W, height: H, channels: 4, background: "#ffffff" } }).composite(layers).png().toBuffer();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { values: o } = parseArgs({ options: { modulo: { type: "string", default: "js/mascot.js" }, dest: { type: "string", default: "docs/proposte/mascotte.png" }, umori: { type: "string", default: "happy,joy,sleep" } } });
  const { mascotSVG } = await import(pathToFileURL(path.resolve(o.modulo)).href);
  fs.mkdirSync(path.dirname(o.dest), { recursive: true });
  fs.writeFileSync(o.dest, await sheet(mascotSVG, { moods: o.umori.split(",") }));
  console.log(`Anteprima → ${o.dest} (240 px per ${o.umori}; 96 e 48 px; mini a 48 px; chiaro e scuro)`);
}
