import { test } from "node:test";
import assert from "node:assert/strict";
import { suggestEstimate, median, countMochiList, shoppingMinutes, TYPICAL } from "../js/logic/estimate.js";
import { sleepMinutes, sleepWarnings } from "../js/logic/sleep.js";
import { parseWindowRequest, requestFromHash, planWindow } from "../js/logic/windows.js";

test("stima: storico personale con almeno 3 casi, altrimenti tipico", () => {
  const history = [1.2, 1.5, 1.4].map(r => ({ category: "casa", estimated: 20, actual: 20 * r }));
  assert.deepEqual(suggestEstimate({ category: "casa", minutes: 30, history }), { minutes: 45, source: "storico", n: 3 });
  assert.deepEqual(suggestEstimate({ category: "casa", history }), { minutes: 30, source: "storico", n: 3 });
  assert.deepEqual(suggestEstimate({ category: "sport", history }), { minutes: TYPICAL.sport, source: "tipico", n: 0 });
});

test("oracolo mediana: confronto con la definizione (metà sotto, metà sopra)", () => {
  let seed = 3;
  const rnd = () => (seed = (seed * 69069 + 1) % 4294967296) / 4294967296;
  for (let i = 0; i < 200; i++) {
    const xs = Array.from({ length: 1 + (i % 9) }, () => Math.round(rnd() * 100));
    const m = median(xs);
    assert.ok(xs.filter(x => x < m).length <= xs.length / 2 && xs.filter(x => x > m).length <= xs.length / 2, String(xs));
  }
});

test("spesa da Mochi Spesa: conta solo da comprare, reparti distinti", () => {
  const doc = { schema: 1, items: {
    a: { id: "a", nome: "latte", cat: "dairy" }, b: { id: "b", nome: "yogurt", cat: "dairy" },
    c: { id: "c", nome: "mele", cat: "veg" }, d: { id: "d", nome: "pane", cat: "bread", fatto: true },
    e: { id: "e", nome: "x", cat: "meat", deleted: true } }, luoghi: {} };
  assert.deepEqual(countMochiList(doc), { items: 3, departments: 2 });
  assert.equal(shoppingMinutes({ items: 3, departments: 2, travel: 10 }), 45); // 20+10+4,5+6 = 40,5 → 45
  assert.equal(shoppingMinutes({ items: 0, departments: 0 }), null);
  assert.equal(countMochiList({ items: {} }), null);
});

test("sonno: notte corta e media settimanale", () => {
  assert.equal(sleepMinutes(23 * 60 + 30, 6 * 60 + 30), 420);
  assert.deepEqual(sleepWarnings({ bed: 1410, wake: 390, lastNights: [400, 410, 380] }).map(w => w.code), ["short-night", "low-week"]);
  assert.deepEqual(sleepWarnings({ bed: 1380, wake: 450, lastNights: [480, 470] }), []);
});

test("richiesta di finestra: solo campi ammessi e mittenti abilitati", () => {
  const ok = { v: 1, id: "l-1", from: "lunibu", start: "2026-12-13T09:30:00+01:00", minutes: 120, reason: "Cura dei figli" };
  assert.equal(parseWindowRequest(ok, { allowed: ["lunibu"] }).ok, true);
  assert.equal(parseWindowRequest(ok, { allowed: [] }).error, "mittente");
  assert.equal(parseWindowRequest({ ...ok, temp: 38.5 }, { allowed: ["lunibu"] }).error, "campi-in-piu");
  assert.equal(parseWindowRequest({ ...ok, start: "2026-12-13T09:30" }, { allowed: ["lunibu"] }).error, "inizio");
  assert.equal(parseWindowRequest({ ...ok, start: "now" }, { allowed: ["lunibu"], now: 5 }).req.start, 5);
  assert.equal(parseWindowRequest({ ...ok, minutes: 2 }, { allowed: ["lunibu"] }).error, "durata");
});

test("richiesta dal link e cosa spostare", () => {
  const json = JSON.stringify({ v: 1, id: "x", from: "lunibu", start: "now", minutes: 60, reason: "Cura dei figli" });
  const b64 = Buffer.from(json).toString("base64url");
  assert.equal(requestFromHash(`#finestra=${b64}`).reason, "Cura dei figli");
  assert.equal(requestFromHash("#altro"), null);
  const items = [{ kind: "task", id: "a", start: 500, end: 560 }, { kind: "recurring", id: "w", start: 540, end: 1020 }, { kind: "event", id: "e", start: 700, end: 720 }];
  assert.deepEqual(planWindow(items, { start: 550, end: 670 }), [
    { id: "a", kind: "task", action: "postpone" }, { id: "w", kind: "recurring", action: "move-or-cancel" }]);
});
