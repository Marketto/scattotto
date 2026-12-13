import { test } from "node:test";
import assert from "node:assert/strict";
import { addTask, removeTask, completeTask } from "../js/logic/tasks.js";
import { proposeDay, nowAndNext, windowProposal, fixedBlocks, localDate } from "../js/logic/day.js";
import { suggestEstimate } from "../js/logic/estimate.js";

const prefs = { wake: 420, sleep: 1380, meals: [{ start: 780, minutes: 45 }, { start: 1200, minutes: 45 }] };

test("attività: aggiungi valida, rifiuta vuote o durate assurde, togli", () => {
  let s = { tasks: [], history: [] };
  s = addTask(s, { title: "  Rinnovare la carta  ", priority: "alta", minutes: 30, category: "commissioni", deadline: "2026-12-19" }, 1000);
  assert.deepEqual(s.tasks[0], { id: "trs", title: "Rinnovare la carta", priority: "alta", minutes: 30, category: "commissioni", deadline: "2026-12-19" });
  assert.equal(addTask(s, { title: " ", minutes: 30 }), s);
  assert.equal(addTask(s, { title: "x", minutes: 0 }), s);
  assert.equal(addTask(s, { title: "x", minutes: 30 }, 1000).tasks[1].id, "trs1"); // id unico anche nello stesso istante
  assert.equal(removeTask(s, "trs").tasks.length, 0);
});

test("completare registra il tempo reale e alimenta la stima", () => {
  let s = { tasks: [], history: [] };
  for (const [i, real] of [36, 45, 42].entries()) {
    s = addTask(s, { title: "Commissione " + i, minutes: 30, category: "commissioni" }, 100 + i);
    s = completeTask(s, s.tasks[i].id, real);
  }
  assert.equal(s.history.length, 3);
  assert.equal(completeTask(s, s.tasks[0].id, 99), s); // già fatta: niente doppioni nello storico
  assert.deepEqual(suggestEstimate({ category: "commissioni", minutes: 30, history: s.history }), { minutes: 45, source: "storico", n: 3 });
});

test("bozza della giornata: pasti e sonno fissi, attività dopo adesso, tolte escluse", () => {
  const tasks = [{ id: "a", priority: "alta", minutes: 50 }, { id: "b", priority: "bassa", minutes: 30 }, { id: "c", priority: "media", minutes: 20, done: true }];
  const d = proposeDay({ tasks, prefs, from: 600 });
  assert.deepEqual(d.blocks.filter(b => b.type === "task").map(b => [b.id, b.start]), [["a", 600], ["b", 660]]);
  assert.ok(d.blocks.some(b => b.type === "meal" && b.start === 780) && d.blocks.some(b => b.type === "sleep"));
  assert.deepEqual(proposeDay({ tasks, prefs, from: 600, exclude: ["a"] }).blocks.filter(b => b.type === "task").map(b => b.id), ["b"]);
  assert.deepEqual(fixedBlocks(prefs).map(b => b.type), ["meal", "meal", "sleep"]);
});

test("adesso e dopo", () => {
  const { blocks } = proposeDay({ tasks: [{ id: "a", priority: "alta", minutes: 50 }, { id: "b", priority: "media", minutes: 30 }], prefs, from: 600 });
  const n = nowAndNext(blocks, 620);
  assert.equal(n.current.id, "a");
  assert.equal(n.left, 30);
  assert.deepEqual(n.next.map(b => b.type), ["break", "task", "break"]);
  assert.equal(nowAndNext(blocks, 1390).current, null); // il sonno non è «adesso»
});

test("finestra chiesta: rimanda ciò che si sovrappone, al primo spazio libero", () => {
  const tasks = [{ id: "a", priority: "alta", minutes: 50 }, { id: "b", priority: "media", minutes: 60 }];
  const plan = proposeDay({ tasks, prefs, from: 600 }).blocks; // a 10:00–10:50, b 11:00–12:00
  const r = windowProposal({ plan, tasks, prefs, now: 600, req: { id: "x", from: "lunibu", reason: "Cura dei figli", start: 600, minutes: 120 } });
  assert.deepEqual(r.window, { id: "x", from: "lunibu", reason: "Cura dei figli", start: 600, end: 720 });
  assert.deepEqual(r.moves, [{ id: "a", kind: "task", from: 600, to: 720 }, { id: "b", kind: "task", from: 660, to: 825 }]);
  // nessuna attività dentro la finestra
  assert.ok(r.blocks.filter(b => b.type === "task").every(b => b.end <= 600 || b.start >= 720));
  const late = windowProposal({ plan, tasks, prefs, now: 600, req: { id: "y", from: "lunibu", reason: "x", start: 600, minutes: 780 } });
  assert.deepEqual(late.moves.map(m => m.to), [null, null]); // non entrano più oggi: domani
});

test("data locale", () => assert.equal(localDate(new Date(2026, 11, 3, 23, 59)), "2026-12-03"));

import { dayView } from "../js/logic/day.js";
test("ricorrenze: occupano il tempo, entrano nella giornata e nella finestra si possono annullare", () => {
  const occ = [{ ruleId: "w", title: "Lavoro", start: 540, end: 1020 }];
  const tasks = [{ id: "a", priority: "alta", minutes: 50 }];
  const d = proposeDay({ tasks, prefs, from: 480, recurring: occ });
  assert.equal(d.blocks.find(b => b.type === "task").start, 480); // prima del lavoro c'è posto
  assert.equal(proposeDay({ tasks, prefs, from: 500, recurring: occ }).blocks.find(b => b.type === "task").start, 1020); // poi solo dopo
  assert.ok(d.blocks.some(b => b.type === "recurring" && b.id === "w"));
  assert.deepEqual(dayView({ blocks: d.blocks }, prefs, occ).filter(b => b.type === "recurring").length, 1);
  const r = windowProposal({ plan: d.blocks, tasks, prefs, now: 480, recurring: occ, req: { id: "x", from: "lunibu", reason: "x", start: 600, minutes: 60 } });
  assert.deepEqual(r.moves, [{ id: "w", kind: "recurring", from: 540, to: null }]);
});
