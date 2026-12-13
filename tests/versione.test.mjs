// tools/versione.mjs (skill rilascio) e coerenza del wizard con la versione (R06, R13).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { next, changelog, addStep, cmp } from "../tools/versione.mjs";
import { STEPS } from "../js/tour.js";
import { APP_VERSION } from "../js/version.js";

test("prossima versione", () => {
  assert.equal(next("1.2.3", "patch"), "1.2.4");
  assert.equal(next("1.2.3", "minor"), "1.3.0");
  assert.equal(next("1.2.3", "major"), "2.0.0");
  assert.equal(next("1.2.3", "1.4.0"), "1.4.0");
  assert.throws(() => next("1.2.3", "boh"));
  assert.ok(cmp("0.10.0", "0.9.0") > 0, "confronto numerico, non di testo");
});

test("voce del CHANGELOG in cima, una volta sola", () => {
  const c = "# Novità\n\nTesto.\n\n## 0.1.0\n- Prima.\n";
  const out = changelog(c, "0.2.0", ["Esporta in CSV"]);
  assert.match(out, /^# Novità\n\nTesto\.\n\n## 0\.2\.0\n- Esporta in CSV\n\n## 0\.1\.0/);
  assert.throws(() => changelog(out, "0.2.0", ["x"]), /già la voce/);
});

test("passo del wizard prima di «end», senza doppioni", () => {
  const src = 'export const STEPS = [\n  { id: "welcome", v: "0.1.0" },\n  { id: "end", v: "0.1.0" },\n];';
  const out = addStep(src, "export", "#export", "0.2.0");
  assert.match(out, /\{ id: "export", v: "0\.2\.0", sel: "#export" \},\n {2}\{ id: "end"/);
  assert.throws(() => addStep(out, "export", "#x", "0.3.0"), /già il passo/);
});

test("nessun passo del wizard oltre la versione dell'app (non comparirebbe mai)", () => {
  for (const s of STEPS) assert.ok(cmp(s.v, APP_VERSION) <= 0, `passo «${s.id}»: v ${s.v} > ${APP_VERSION}`);
});

test("ogni passo del wizard ha titolo e testo in italiano e in inglese", () => {
  for (const l of ["it", "en"]) {
    const j = JSON.parse(fs.readFileSync(`locales/${l}.json`, "utf8"));
    for (const s of STEPS) for (const k of ["t", "p"]) assert.ok(j[`tour.${s.id}.${k}`], `${l}: manca tour.${s.id}.${k}`);
  }
});


test("versione.mjs: tutto o niente, selettori con «=», niente versioni più basse", async () => {
  const os = await import("node:os"), path = await import("node:path"), { spawnSync } = await import("node:child_process");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "versione-"));
  for (const f of ["js", "locales", "tools"]) fs.mkdirSync(path.join(dir, f));
  for (const f of fs.readdirSync("js").filter(f => f.endsWith(".js"))) fs.copyFileSync(`js/${f}`, path.join(dir, "js", f));
  for (const f of ["package.json", "CHANGELOG.md", "locales/it.json", "locales/en.json", "tools/versione.mjs"]) fs.copyFileSync(f, path.join(dir, f));
  const run = (...a) => spawnSync("node", ["tools/versione.mjs", ...a], { cwd: dir, encoding: "utf8" });
  const snap = () => ["js/version.js", "package.json", "CHANGELOG.md", "js/tour.js"].map(f => fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
  const before = snap();
  assert.notEqual(run("patch", "--note", "x", "--passo", "welcome").status, 0, "passo già presente: errore");
  assert.equal(snap(), before, "un errore non lascia file a metà");
  assert.notEqual(run("0.0.1", "--note", "x").status, 0, "versione più bassa rifiutata");
  const ok = run("minor", "--note", "Nuovo", "--passo", "f=[data-t=f]");
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(fs.readFileSync(path.join(dir, "js/tour.js"), "utf8"), /id: "f", v: "\d+\.\d+\.0", sel: "\[data-t=f\]"/);
  assert.match(ok.stdout, /tour\.f\.t/, "ricorda i testi del passo da scrivere");
  fs.rmSync(dir, { recursive: true, force: true });
});
