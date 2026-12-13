// R08: testi in tutte le lingue con UNA patch, senza aprire 42 file.
//   node tools/i18n-merge.mjs patch.json          { "en": { "chiave": "testo" }, "it": { … }, … } → locales/*.json
//   node tools/i18n-merge.mjs --remove k1 k2      toglie chiavi da tutte le lingue
//   node tools/i18n-check.mjs --todo              ciò che manca, già nel formato della patch
// Le chiavi restano nell'ordine di en.json; i file restano formattati allo stesso modo.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const DIR = new URL("../locales/", import.meta.url);
const read = code => { try { return JSON.parse(fs.readFileSync(new URL(`${code}.json`, DIR), "utf8")); } catch { return null; } };
const write = (code, obj) => fs.writeFileSync(new URL(`${code}.json`, DIR), JSON.stringify(obj, null, 2) + "\n");

/** Applica la patch a un oggetto di lingua, con l'ordine delle chiavi di `ref` (en). */
export function mergeLang(cur = {}, add = {}, ref = {}) {
  const all = { ...cur, ...add }, out = {};
  for (const k of Object.keys(ref)) if (k in all) out[k] = all[k];
  for (const k of Object.keys(all)) if (!(k in out)) out[k] = all[k];
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const langs = fs.readdirSync(DIR).filter(f => f.endsWith(".json")).map(f => f.slice(0, -5));
  if (args[0] === "--remove") {
    for (const c of langs) { const d = read(c); for (const k of args.slice(1)) delete d[k]; write(c, d); }
    console.log(`Tolte ${args.length - 1} chiavi da ${langs.length} lingue`);
  } else if (args[0]) {
    const patch = JSON.parse(fs.readFileSync(args[0] === "-" ? 0 : args[0], "utf8")); // «-» = patch da stdin (heredoc)
    const en = mergeLang(read("en") || {}, patch.en || {}, {});
    write("en", en);
    let n = 0;
    for (const [code, add] of Object.entries(patch)) if (code !== "en" && !code.startsWith("_") && add && typeof add === "object") { write(code, mergeLang(read(code) || {}, add, en)); n++; }
    console.log(`Patch applicata: en + ${n} lingue. Controllo: node tools/i18n-check.mjs`);
  } else { console.log("Uso: node tools/i18n-merge.mjs patch.json | --remove chiave…"); process.exit(1); }
}
