// R22: finestre dell'app al posto di alert/confirm/prompt; esito della finestra e nessun alert nel modello.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { esito } from "../js/finestra.js";

test("esito: annullata = null, conferma = ok, con campo = testo", () => {
  assert.equal(esito("", null), null);
  assert.equal(esito("no", "x"), null);
  assert.equal(esito("ok", null), "ok");
  assert.equal(esito("ok", ""), "");
  assert.equal(esito("ok", "Nome"), "Nome");
});

test("nessun alert(), confirm() o prompt() del browser nel codice dell'app", () => {
  const trovati = [];
  const giro = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(vendor|node_modules)$/.test(e.name)) giro(p); }
    else if (/\.(m?js|html)$/.test(e.name)) fs.readFileSync(p, "utf8").split("\n").forEach((l, i) => {
      if (/(^|[^\w.$])(window\.)?(alert|confirm|prompt)\s*\(/.test(l.replace(/\/\/.*$/, ""))) trovati.push(`${p}:${i + 1}`);
    });
  } };
  giro("js");
  for (const f of fs.readdirSync(".").filter(f => f.endsWith(".html"))) fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => {
    if (/(^|[^\w.$])(window\.)?(alert|confirm|prompt)\s*\(/.test(l)) trovati.push(`${f}:${i + 1}`);
  });
  assert.deepEqual(trovati.filter((v, i, a) => a.indexOf(v) === i), [], "usa avvisa/conferma/chiedi di js/finestra.js");
});
