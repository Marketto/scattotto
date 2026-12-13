// Skill verifica: tutti i controlli automatici in fila, senza fermarsi al primo errore, con una riga per controllo.
// Un controllo che non può partire (manca Chrome o Playwright) è «NON ESEGUITO» con il motivo, mai «ok».
//   npm run verifica [-- --rapido] [--forge <cartella app-forge>]   --rapido salta i controlli nel browser (interfaccia, audio)
// Uscita 1 se qualcosa fallisce. Dopo restano i controlli a mano della skill verifica (quelli segnati ❔).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const STEPS = [
  ["test", "R19", ["node", "--test", "--test-reporter=./tools/test-reporter.mjs", ...(fs.existsSync("tests") ? fs.readdirSync("tests").filter(f => f.endsWith(".mjs")).map(f => "tests/" + f) : [])]],
  ["lingue", "R08", ["node", "tools/i18n-check.mjs", "--tutte"]],
  ["testi legali", "R14", ["node", "tools/legal-check.mjs", "--tutte"]],
  ["dati sensibili", "R20", ["node", "tools/privacy-check.mjs"]],
  ["documenti", "—", ["node", "tools/docs-check.mjs"]],
  ["mappa", "—", ["node", "tools/mappa.mjs", "--check"]],
  ["mascotte", "R01", ["node", "tools/mascotte-check.mjs"]],
  ["interfaccia", "R09–R13", ["node", "tools/ui-audit.mjs"], "ui"],
  ["audio", "R16", ["node", "tools/audio-check.mjs"], "ui"],
];

const NOT_RUN = [
  [/Executable doesn't exist|browserType\.launch|Failed to launch|chrome.*not found/i, "manca Chrome: imposta CHROMIUM_PATH=/percorso/chrome"],
  [/Cannot find (module|package) '?(playwright|sharp)/i, "dipendenze mancanti: npm install"],
];

/** Esito di un controllo dal codice d'uscita e dall'output: ok, fallito (con le righe utili) o non eseguito (con il motivo). */
export function esito(status, out, { regole = false } = {}) {
  for (const [re, why] of NOT_RUN) if (re.test(out)) return { stato: "non eseguito", dettaglio: why };
  // controlla-app esce sempre con 0: contano le sue righe ⚠️ (manca) e ❔ (da verificare a mano).
  if (regole) {
    const righe = out.split("\n").filter(l => /^(⚠️|❔)/.test(l) && !/·/.test(l));
    // ⚠️ = manca (fallito); ❔ = da guardare a mano (promemoria, non blocca: R12 lo è sempre).
    if (righe.length) return { stato: righe.some(l => l.startsWith("⚠️")) ? "fallito" : "da fare a mano", dettaglio: righe.join("\n  ") };
  }
  if (status === 0) return { stato: "ok", dettaglio: out.trim().split("\n").filter(Boolean).pop() || "" };
  const lines = out.split("\n").map(l => l.trimEnd()).filter(l => l.trim() && !/^\s*at /.test(l) && !/^> /.test(l));
  return { stato: "fallito", dettaglio: lines.slice(0, 8).join("\n  ") + (lines.length > 8 ? `\n  … altre ${lines.length - 8} righe` : "") };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const quick = process.argv.includes("--rapido"), env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  // Il controllo delle regole sui file è di app-forge: si usa se c'è il plugin.
  const i = process.argv.indexOf("--forge"), root = i > 0 ? process.argv[i + 1] : process.env.CLAUDE_PLUGIN_ROOT;
  const forge = root && path.join(root, "tools/controlla-app.mjs");
  const steps = [...STEPS, ...(forge && fs.existsSync(forge) ? [["regole sui file", "R00–R22", ["node", forge, "."], "regole"]] : [])];
  let bad = 0;
  for (const [name, rule, [cmd, ...args], tag] of steps) {
    if (quick && tag === "ui") { console.log(`➖ ${rule} ${name}: saltato (--rapido)`); continue; }
    if (args[0]?.startsWith("tools/") && !fs.existsSync(args[0])) { console.log(`➖ ${rule} ${name}: ${args[0]} non c'è in quest'app`); continue; }
    const r = spawnSync(cmd, args, { encoding: "utf8", env, timeout: 300_000 });
    const e = r.error?.code === "ETIMEDOUT" ? { stato: "fallito", dettaglio: "bloccato oltre 5 minuti" } : r.error ? { stato: "non eseguito", dettaglio: r.error.message } : esito(r.status, (r.stdout || "") + (r.stderr || ""), { regole: tag === "regole" });
    if (e.stato !== "ok" && e.stato !== "da fare a mano") bad++;
    console.log(`${e.stato === "ok" ? "✅" : e.stato === "fallito" ? "⚠️ " : "❔"} ${rule} ${name}: ${e.stato === "ok" ? e.dettaglio : `${e.stato.toUpperCase()}\n  ${e.dettaglio}`}`);
  }
  if (!forge || !fs.existsSync(forge)) { console.log("❔ R00–R22 regole sui file: NON ESEGUITO\n  serve app-forge: npm run verifica -- --forge <cartella>, oppure npx -y github:Marketto/app-forge controlla ."); }
  console.log(bad ? `\n${bad} controlli da sistemare o da eseguire. Poi i controlli a mano della skill verifica.` : "\nTutto verde. Restano i controlli a mano della skill verifica (i ❔ qui sopra).");
  process.exit(bad ? 1 : 0);
}
