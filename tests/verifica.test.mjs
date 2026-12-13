// tools/verifica.mjs (skill verifica): ogni controllo è ok, fallito o non eseguito, mai «ok» per sbaglio.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
test("verifica: ok, fallito con le righe utili, non eseguito con il motivo", async () => {
  const { esito, STEPS } = await import("../tools/verifica.mjs");
  assert.equal(esito(0, "> x\nTraduzioni OK\n").stato, "ok");
  const f = esito(1, "> npm\nLingue mancanti (40/42)\n    at foo (x.js:1)\n");
  assert.equal(f.stato, "fallito"); assert.match(f.dettaglio, /Lingue mancanti/); assert.doesNotMatch(f.dettaglio, /at foo|> npm/);
  assert.deepEqual(esito(1, "browserType.launch: Executable doesn't exist at /x"), { stato: "non eseguito", dettaglio: "manca Chrome: imposta CHROMIUM_PATH=/percorso/chrome" });
  assert.equal(esito(0, "Error: Cannot find package 'playwright'").stato, "non eseguito", "un controllo che non parte non è mai ok");
  const r = esito(0, "# app\n\n✅ R01 ok\n⚠️  R08 lingue — mancano 40\n❔ R12 semplice\n\n✅ ok · ⚠️ manca · ❔ da verificare", { regole: true });
  assert.equal(r.stato, "fallito", "controlla-app esce con 0 ma ha ⚠️"); assert.match(r.dettaglio, /R08[^]*R12/); assert.doesNotMatch(r.dettaglio, /·/);
  assert.equal(esito(0, "❔ R12 semplice", { regole: true }).stato, "da fare a mano");
  for (const [, , [, file]] of STEPS) if (file?.startsWith("tools/")) assert.ok(fs.existsSync(file), `${file} esiste`);
});
