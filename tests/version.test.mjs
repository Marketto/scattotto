// La versione è scritta in più posti: devono coincidere, altrimenti i telefoni non ricevono l'aggiornamento (R06).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { APP_VERSION } from "../js/version.js";

test("versione uguale ovunque", () => {
  assert.match(APP_VERSION, /^\d+\.\d+\.\d+$/, "js/version.js: versione a tre numeri");
  assert.equal(JSON.parse(fs.readFileSync("package.json", "utf8")).version, APP_VERSION, "package.json");
  assert.equal(/^## (\S+)/m.exec(fs.readFileSync("CHANGELOG.md", "utf8"))?.[1], APP_VERSION, "CHANGELOG.md: la prima voce è la versione attuale");
  assert.match(fs.readFileSync("sw.js", "utf8"), /const VERSION = "dev";/, "sw.js: la versione la mette pages.yml");
  if (fs.existsSync("twa-manifest.json")) assert.equal(JSON.parse(fs.readFileSync("twa-manifest.json", "utf8")).appVersionName, APP_VERSION, "twa-manifest.json (Android)");
});
