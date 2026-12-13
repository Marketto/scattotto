import { test } from "node:test";
import assert from "node:assert/strict";
import { occurrencesOn, cancelRange, moveOccurrence, restoreOccurrence, weekday, addDays, matches } from "../js/logic/recurrence.js";

const lavoro = { id: "w", title: "Lavoro", freq: "weekly", days: [1, 2, 3, 4, 5], start: 540, minutes: 480, from: "2026-12-01" };
const scuola = { id: "s", title: "Scuola", freq: "weekly", days: [1, 2, 3, 4, 5], start: 480, minutes: 20, from: "2026-12-01" };

test("occorrenze del giorno, ordinate", () => {
  assert.deepEqual(occurrencesOn([lavoro, scuola], "2026-12-14").map(o => o.ruleId), ["s", "w"]); // lunedì
  assert.deepEqual(occurrencesOn([lavoro, scuola], "2026-12-13"), []); // domenica
});

test("malattia: annulla un intervallo senza toccare la regola", () => {
  const w = cancelRange(lavoro, "2026-12-14", "2026-12-16");
  assert.equal(occurrencesOn([w], "2026-12-15").length, 0);
  assert.equal(occurrencesOn([w], "2026-12-17").length, 1);
  assert.equal(lavoro.exceptions, undefined);
});

test("visita medica: sposta un'occorrenza, poi la ripristina", () => {
  const s = moveOccurrence(scuola, "2026-12-14", { start: 600 });
  assert.deepEqual(occurrencesOn([s], "2026-12-14")[0], { ruleId: "s", title: "Scuola", start: 600, end: 620, moved: true });
  assert.equal(occurrencesOn([restoreOccurrence(s, "2026-12-14")], "2026-12-14")[0].start, 480);
  assert.equal(moveOccurrence(scuola, "2026-12-13", { start: 1 }), scuola); // domenica: niente da spostare
});

test("giornaliera, mensile, fine", () => {
  const d = { id: "d", freq: "daily", start: 0, minutes: 10, from: "2026-12-10", until: "2026-12-12" };
  assert.deepEqual(["2026-12-09", "2026-12-10", "2026-12-12", "2026-12-13"].map(x => matches(d, x)), [false, true, true, false]);
  const m = { id: "m", freq: "monthly", start: 0, minutes: 10, from: "2026-01-31" };
  assert.deepEqual(["2026-02-28", "2026-03-31"].map(x => matches(m, x)), [false, true]);
});

// Oracolo (R19): giorno della settimana contando i giorni da una domenica nota, invece che con Date.
test("oracolo: giorno della settimana su 3 anni", () => {
  for (let i = -500; i < 600; i++) {
    const d = addDays("2026-12-13", i); // 13/12/2026 è domenica
    assert.equal(weekday(d), ((i % 7) + 7) % 7, d);
  }
});

import { nextOccurrences, makeRule } from "../js/logic/recurrence.js";
test("prossime occorrenze con stato", () => {
  const r = moveOccurrence(cancelRange(lavoro, "2026-12-15", "2026-12-16"), "2026-12-18", { start: 600 });
  assert.deepEqual(nextOccurrences(r, "2026-12-14", 5).map(o => [o.date, o.status, o.start]), [
    ["2026-12-14", "ok", 540], ["2026-12-15", "cancel", 540], ["2026-12-16", "cancel", 540], ["2026-12-17", "ok", 540], ["2026-12-18", "moved", 600]]);
  assert.deepEqual(nextOccurrences({ ...lavoro, until: "2026-12-15" }, "2026-12-14", 5).length, 2);
});
test("nuova regola: valida o null", () => {
  assert.deepEqual(makeRule({ id: "r", title: " Scuola ", freq: "weekly", days: [5, 1, 1], start: 480, minutes: 20, from: "2026-12-14" }),
    { id: "r", title: "Scuola", freq: "weekly", days: [1, 5], start: 480, minutes: 20, from: "2026-12-14", exceptions: {} });
  assert.equal(makeRule({ id: "r", title: "x", freq: "weekly", days: [], start: 480, minutes: 20, from: "2026-12-14" }), null);
  assert.equal(makeRule({ id: "r", title: "", freq: "daily", start: 480, minutes: 20, from: "2026-12-14" }), null);
  assert.equal(makeRule({ id: "r", title: "x", freq: "daily", start: 480, minutes: 2, from: "2026-12-14" }), null);
});
