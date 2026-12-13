// R06: la cache offline elenca solo file che esistono (altrimenti l'installazione del service worker fallisce
// e i telefoni non ricevono più aggiornamenti) e tutti i moduli di js/ (altrimenti l'app offline si rompe).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const sw = fs.readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const core = JSON.parse(sw.match(/const CORE = (\[[\s\S]*?\]);/)[1]);
const here = p => new URL("../" + p, import.meta.url);
// Tutti i file di una cartella e delle sottocartelle (es. js/sync/ portato da un'altra app) con quell'estensione.
const files = (dir, ext) => !fs.existsSync(here(dir)) ? [] : fs.readdirSync(here(dir), { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? files(`${dir}/${e.name}`, ext) : e.name.endsWith(ext) ? [`${dir}/${e.name}`] : []);
// File o cartelle (con «/» finale) che non vanno in cache perché grandi o caricati a richiesta, es. "vendor/ocr/", col motivo.
const NOT_CACHED = [];

test("sw.js: ogni file della cache esiste", () => {
  // Nel modello di app-forge le icone non ci sono ancora: le crea npm run icons alla nascita dell'app.
  const noIcons = !files("icons", ".png").length;
  for (const f of core) if (f !== "./" && !(noIcons && f.startsWith("icons/"))) assert.ok(fs.existsSync(here(f)), `manca ${f}: il service worker non si installerebbe`);
});
test("sw.js: tutti i moduli, gli stili e i font sono in cache", () => {
  for (const f of [...files("js", ".js"), ...files("vendor", ".js"), ...files("css", ".css"), ...files("fonts", ".woff2")])
    if (!NOT_CACHED.some(n => f === n || (n.endsWith("/") && f.startsWith(n)))) assert.ok(core.includes(f), `${f} non è in CORE di sw.js (o aggiungilo a NOT_CACHED col motivo)`);
});
