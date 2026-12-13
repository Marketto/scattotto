// R06, R13, R14: nuova versione in un colpo solo, senza dimenticare nessun posto (skill rilascio).
//   npm run versione -- patch|minor|major|X.Y.Z --note "Esporta in CSV" [--note "…"] [--passo export=#export] [--policy|--no-policy]
// Aggiorna: js/version.js, package.json (e package-lock.json), CHANGELOG.md (voce nuova in cima),
// twa-manifest.json se c'è (appVersionName e appVersionCode + 1), js/tour.js con --passo (passo con v = nuova versione),
// POLICY_VERSION in js/legal.js se i testi legali sono cambiati dal tag della versione precedente o non sono ancora
// committati (o con --policy): gli utenti riaccettano.
// Stampa cosa resta da fare a mano (testi del passo nelle lingue). Non fa commit: quello resta alla skill rilascio.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { cmp } from "../js/tour.js";
export { cmp };

/** Prossima versione: patch (correzione), minor (funzione), major (cambio grosso) o una versione esplicita. */
export function next(v, part) {
  if (/^\d+\.\d+\.\d+$/.test(part)) return part;
  const [a, b, c] = v.split(".").map(Number);
  if (part === "major") return `${a + 1}.0.0`;
  if (part === "minor") return `${a}.${b + 1}.0`;
  if (part === "patch") return `${a}.${b}.${c + 1}`;
  throw new Error(`Parte di versione sconosciuta: ${part} (patch, minor, major o X.Y.Z)`);
}

/** Voce nuova in cima al CHANGELOG (prima della prima «## »). */
export function changelog(text, v, notes) {
  if (new RegExp(`^## ${v.replaceAll(".", "\\.")}\\b`, "m").test(text)) throw new Error(`CHANGELOG.md ha già la voce ${v}`);
  const entry = `## ${v}\n${notes.map(n => `- ${n}`).join("\n")}\n\n`, i = text.search(/^## /m);
  return i < 0 ? text.trimEnd() + "\n\n" + entry : text.slice(0, i) + entry + text.slice(i);
}

/** Passo del wizard con v = nuova versione, prima del passo finale «end». */
export function addStep(src, id, sel, v) {
  if (new RegExp(`id:\\s*"${id}"`).test(src)) throw new Error(`js/tour.js ha già il passo «${id}»`);
  const line = `  { id: "${id}", v: "${v}"${sel ? `, sel: ${JSON.stringify(sel)}` : ""} },\n`;
  const end = src.search(/^\s*\{\s*id:\s*"end"/m);
  if (end < 0) throw new Error("js/tour.js: passo «end» non trovato");
  return src.slice(0, end) + line + src.slice(end);
}

const git = (...a) => { try { return execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; } };

function main(argv) {
  const part = argv.find((a, i) => !a.startsWith("--") && !["--note", "--passo"].includes(argv[i - 1]));
  const vals = k => argv.flatMap((a, i) => (a === k && argv[i + 1] ? [argv[i + 1]] : []));
  const notes = vals("--note"), steps = vals("--passo");
  if (!part) throw new Error("Uso: npm run versione -- patch|minor|major|X.Y.Z --note \"…\"");
  if (!notes.length) throw new Error("Serve almeno una --note per il CHANGELOG (cosa cambia per chi usa l'app).");
  const old = /APP_VERSION = "([^"]+)"/.exec(fs.readFileSync("js/version.js", "utf8"))[1], v = next(old, part);
  if (cmp(v, old) <= 0) throw new Error(`La nuova versione (${v}) deve essere più alta di ${old}.`);
  const done = [], todo = [], pending = new Map();
  // Tutto o niente: i nuovi contenuti si preparano in memoria e si scrivono solo se nessun passo fallisce.
  const read = file => pending.get(file) ?? fs.readFileSync(file, "utf8");
  const edit = (file, fn) => { pending.set(file, fn(read(file))); done.push(file); };

  edit("js/version.js", s => s.replace(/APP_VERSION = "[^"]+"/, `APP_VERSION = "${v}"`));
  edit("package.json", s => s.replace(/("version":\s*)"[^"]+"/, `$1"${v}"`));
  if (fs.existsSync("package-lock.json")) edit("package-lock.json", s => { const j = JSON.parse(s); j.version = v; if (j.packages?.[""]) j.packages[""].version = v; return JSON.stringify(j, null, 2) + "\n"; });
  edit("CHANGELOG.md", s => changelog(s, v, notes));
  if (fs.existsSync("twa-manifest.json")) edit("twa-manifest.json", s => { const j = JSON.parse(s); j.appVersionName = v; j.appVersionCode = (Number(j.appVersionCode) || 0) + 1; return JSON.stringify(j, null, 2) + "\n"; });

  for (const p of steps) {
    const j = p.indexOf("="), id = j < 0 ? p : p.slice(0, j), sel = j < 0 ? "" : p.slice(j + 1); // il selettore può avere «=»
    edit("js/tour.js", s => addStep(s, id, sel, v));
    for (const l of ["it", "en"]) { const j = JSON.parse(fs.readFileSync(`locales/${l}.json`, "utf8")); for (const k of ["t", "p"]) if (!j[`tour.${id}.${k}`]) todo.push(`locales/${l}.json: "tour.${id}.${k}"`); }
  }
  // Passi del wizard «dal futuro»: non comparirebbero mai a chi aggiorna.
  for (const m of read("js/tour.js").matchAll(/id:\s*"([^"]+)",\s*v:\s*"([^"]+)"/g)) if (cmp(m[2], v) > 0) todo.push(`js/tour.js: il passo «${m[1]}» ha v ${m[2]}, oltre ${v}`);

  // Testi legali cambiati dall'ultima versione pubblicata (tag v<vecchia>) o non ancora committati → POLICY_VERSION (R14).
  const tag = git("rev-parse", "-q", "--verify", `v${old}`);
  const sinceTag = tag ? (git("diff", "--name-only", `v${old}`, "--", "locales/legal") || "").trim() : "";
  const legalChanged = sinceTag !== "" || (git("status", "--porcelain", "--", "locales/legal") || "").trim() !== "";
  if (fs.existsSync("js/legal.js") && !argv.includes("--no-policy") && (argv.includes("--policy") || legalChanged)) {
    edit("js/legal.js", s => s.replace(/POLICY_VERSION = "[^"]+"/, `POLICY_VERSION = "${v}"`));
    done.push(`(POLICY_VERSION: ${argv.includes("--policy") ? "--policy" : "testi legali cambiati"}, gli utenti riaccettano)`);
  } else if (legalChanged) todo.push("testi legali cambiati ma POLICY_VERSION no (--no-policy): va bene solo per un refuso");
  else if (!tag && !argv.includes("--no-policy")) todo.push(`non trovo il tag v${old} (git fetch --tags): non posso sapere se i testi legali sono già cambiati in un commit; se sì, rilancia con --policy`);

  for (const [file, text] of pending) fs.writeFileSync(file, text);

  console.log(`Versione ${old} → ${v}\nAggiornati: ${[...new Set(done)].join(", ")}`);
  console.log(todo.length ? `Da fare a mano:\n- ${todo.join("\n- ")}` : "Niente da fare a mano. Ora: npm test, poi commit e push (skill rilascio).");
}


if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); }
}
