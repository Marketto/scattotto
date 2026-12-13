// Blocca commit e pubblicazione se nei file finiscono dati sensibili (R20). Identico in app-forge e nel modello.
// Repo pubblico: l'unica identità ammessa è l'utente GitHub con indirizzo noreply.
//   node tools/privacy-check.mjs                 file tracciati e nuovi (npm test, CI)
//   node tools/privacy-check.mjs --staged        solo ciò che sta per essere committato (hook git pre-commit)
//   node tools/privacy-check.mjs --aggiungi "Mario Rossi"   termine da non pubblicare (salvato come impronta)
// Termini protetti: .privacy/termini.sha256, una impronta SHA-256 per riga del termine normalizzato
// (solo lettere e numeri): i termini non compaiono in chiaro, ma sono impronte senza sale, quindi chi ha già un elenco
// di nomi può verificarli: non è un segreto, è solo una protezione dalle pubblicazioni per errore. Parole intere, 1–5 parole.
import fs from "node:fs";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const MAX_BYTES = 2 * 1024 * 1024;
export const RULES = [
  [/sk-ant-[A-Za-z0-9_-]{20,}/, "chiave API Anthropic"],
  [/\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}/, "chiave API"],
  [/\b(ghp|gho|ghs|github_pat)_[A-Za-z0-9_]{20,}/, "token GitHub"],
  [/AIza[0-9A-Za-z_-]{30,}/, "chiave Google"],
  [/\bAKIA[0-9A-Z]{16}\b/, "chiave AWS"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "chiave privata"],
  [/\bIT ?\d{2} ?[A-Z] ?(?:\d ?){10}(?:[0-9A-Z] ?){11}[0-9A-Z]\b/, "IBAN"],
  [/\b[A-Z]{6}\d{2}[A-EHLMPR-T]\d{2}[A-Z]\d{3}[A-Z]\b/i, "codice fiscale"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, "email"],
  [/"(access|refresh)_token"\s*:\s*"[^"]{20,}/, "token"],
];
const ALLOW_EMAIL = /@users\.noreply\.github\.com$|^noreply@anthropic\.com$|@example\.(com|org)$|^git@github\.com$|@\d+x\.(png|jpe?g|webp|svg)$/i;
const BINARY = /\.(png|jpe?g|webp|gif|ico|woff2?|ttf|otf|pdf|mp[34]|m4a|ogg|wav|zip)$/i;
const SKIP = f => f.startsWith("vendor/") || f.startsWith("node_modules/") || /package-lock\.json$/.test(f) || f.endsWith("privacy-check.mjs");

// Stessa normalizzazione per il testo e per i termini: minuscolo, solo lettere e numeri separati da uno spazio.
export const norm = s => s.toLowerCase().normalize("NFKC").split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ");
export const hash = s => crypto.createHash("sha256").update(norm(s)).digest("hex");

/** Problemi di un testo: [{ what, sample }]. `terms` = Set di impronte dei termini protetti. */
export function scanText(txt, terms = new Set()) {
  const out = [];
  for (const [re, what] of RULES) {
    const hits = (txt.match(new RegExp(re.source, re.flags + "g")) || []).filter(x => !(what === "email" && ALLOW_EMAIL.test(x)));
    if (hits.length) out.push({ what, sample: hits[0].slice(0, 10) + "…" });
  }
  if (terms.size) {
    const words = norm(txt).split(" ");
    found: for (let i = 0; i < words.length; i++)
      for (let n = 1; n <= 5 && i + n <= words.length; n++)
        if (terms.has(hash(words.slice(i, i + n).join(" ")))) { out.push({ what: "termine protetto", sample: `parola ${i + 1}` }); break found; }
  }
  return out;
}

// Niente shell: i nomi dei file non diventano mai comandi; -z per i nomi con accenti, spazi e simboli.
const git = args => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 * MAX_BYTES });
function listFiles(staged) {
  try { return git(staged ? ["diff", "--cached", "--name-only", "-z", "--diff-filter=ACMR"] : ["ls-files", "-z", "-co", "--exclude-standard"]).split("\0").filter(Boolean); }
  catch {
    if (staged) { console.error("git non disponibile: --staged serve dentro un repo git"); process.exit(1); }
    console.error("git non disponibile: controllo tutti i file (anche quelli che .gitignore escluderebbe)");
    const out = [];
    (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = d === "." ? e.name : `${d}/${e.name}`; if (e.isDirectory()) { if (!["node_modules", ".git", "_site"].includes(e.name)) walk(p); } else out.push(p); } })(".");
    return out;
  }
}
const sizeOf = (f, staged) => staged ? Number(git(["cat-file", "-s", ":" + f]).trim()) : fs.statSync(f).size;
const readFile = (f, staged) => staged ? execFileSync("git", ["show", ":" + f], { maxBuffer: 2 * MAX_BYTES }) : fs.readFileSync(f);

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2), TERMS = ".privacy/termini.sha256";
  const add = args.indexOf("--aggiungi");
  if (add >= 0) {
    if (!args[add + 1] || !norm(args[add + 1])) { console.error("Uso: --aggiungi \"termine da non pubblicare\""); process.exit(1); }
    fs.mkdirSync(".privacy", { recursive: true });
    fs.appendFileSync(TERMS, hash(args[add + 1] || "") + "\n");
    console.log("Termine aggiunto (solo l'impronta) in " + TERMS);
    process.exit(0);
  }
  const staged = args.includes("--staged");
  const terms = new Set(fs.existsSync(TERMS) ? fs.readFileSync(TERMS, "utf8").split(/\s+/).filter(Boolean) : []);
  let bad = 0;
  for (const f of listFiles(staged).filter(f => !SKIP(f))) {
    if (!staged && (!fs.existsSync(f) || fs.statSync(f).isDirectory())) continue;
    if (/^\.env/.test(f.split("/").pop())) { bad++; console.log(`${f}: file .env da non pubblicare`); }
    if (/\.(jks|keystore|p12|pfx|pem|key)$|(^|\/)key\.properties$/i.test(f)) { bad++; console.log(`${f}: chiave o certificato da non pubblicare (es. chiave di firma Android)`); }
    let size, buf;
    try { size = sizeOf(f, staged); } catch { bad++; console.log(`${f}: non riesco a leggerlo`); continue; }
    if (size > MAX_BYTES) { bad++; console.log(`${f}: file troppo grande (${(size / 1048576).toFixed(1)} MB, max 2)`); continue; }
    if (BINARY.test(f)) continue;
    try { buf = readFile(f, staged); } catch { bad++; console.log(`${f}: non riesco a leggerlo`); continue; }
    for (const p of scanText(buf.toString("utf8"), f === TERMS ? new Set() : terms)) { bad++; console.log(`${f}: ${p.what} → ${p.sample}`); }
  }
  console.log(bad ? "Dati sensibili trovati!" : "Privacy OK");
  process.exit(bad ? 1 : 0);
}
