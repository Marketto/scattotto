// R16: volume di musica ed effetti misurato (LUFS) e uniforme tra le app. Serve Chrome (Playwright).
//   npm run audio      misura la melodia di js/music.js e i file audio in assets/; errore se fuori obiettivo
// Melodia: 30 s resi con OfflineAudioContext, allo stesso livello dell'app (GAIN). File: brevi (< 5 s) = effetti,
// lunghi = musica misurata al volume con cui l'app la suona (FILE_VOLUME di js/music.js).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { lufs, peakDb, TARGET } from "./loudness.mjs";

const RATE = 48000, SECONDS = 30;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage();
await page.setContent("<!DOCTYPE html><title>audio</title>");
const music = fs.readFileSync("js/music.js", "utf8");
await page.addScriptTag({ type: "module", content: music + "\nwindow.__music = { note, GAIN, STEP, FILE_VOLUME };" });
await page.waitForFunction(() => window.__music);
const MUSIC_VOLUME = await page.evaluate(() => window.__music.FILE_VOLUME);

async function render(fn, arg) { return page.evaluate(fn, arg); }
const tracks = [];
tracks.push(["melodia (js/music.js)", "music", await render(async ([rate, secs]) => {
  const { note, GAIN, STEP } = window.__music, ctx = new OfflineAudioContext(2, rate * secs, rate);
  const g = ctx.createGain(); g.gain.value = GAIN; g.connect(ctx.destination);
  for (let n = 0, t = 0; t < secs - 1; n++, t += STEP) note(ctx, g, n, t);
  const b = await ctx.startRendering();
  return [Array.from(b.getChannelData(0)), Array.from(b.getChannelData(1))];
}, [RATE, SECONDS])]);
const files = fs.existsSync("assets") ? fs.readdirSync("assets", { recursive: true }).map(String).filter(f => /\.(mp3|ogg|wav|m4a)$/i.test(f)) : [];
for (const f of files) {
  const b64 = fs.readFileSync(path.join("assets", f)).toString("base64");
  const ch = await render(async ([b64, rate]) => {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const buf = await new OfflineAudioContext(2, rate, rate).decodeAudioData(bytes.buffer);
    return Array.from({ length: buf.numberOfChannels }, (_, i) => Array.from(buf.getChannelData(i)));
  }, [b64, RATE]);
  // I brani lunghi si suonano con volume 0.35 (MUSIC_URL in js/music.js): si misura quello che si sente.
  const music = ch[0].length / RATE >= 5;
  tracks.push([`assets/${f}`, music ? "music" : "effect", music ? ch.map(c => c.map(v => v * MUSIC_VOLUME)) : ch, ch]);
}
await browser.close();

let bad = 0;
for (const [name, kind, ch, raw = ch] of tracks) {
  const L = lufs(ch, RATE), P = peakDb(raw), want = TARGET[kind]; // il picco sul file originale: un file che satura non passa
  const ok = Math.abs(L - want) <= TARGET.tol && P < TARGET.peak;
  if (!ok) bad++;
  console.log(`${ok ? "✅" : "❌"} ${name}: ${L.toFixed(1)} LUFS (obiettivo ${want} ±${TARGET.tol}), picco ${P.toFixed(1)} dBFS${ok ? "" : ` → guadagno ${(want - L).toFixed(1)} dB`}`);
}
process.exit(bad ? 1 : 0);
