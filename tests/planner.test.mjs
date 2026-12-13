import { test } from "node:test";
import assert from "node:assert/strict";
import { planDay, breakAfter, freeIntervals, orderTasks, toMinutes, toHHMM } from "../js/logic/planner.js";

const prefs = { wake: 480, sleep: 1080, meals: [{ start: 780, minutes: 60 }] }; // 8–18, pranzo 13–14

test("riempie le ore libere per priorità, con pause, senza toccare impegni e pasti", () => {
  const r = planDay({
    prefs,
    busy: [{ start: 540, end: 600 }], // 9–10 riunione
    tasks: [
      { id: "b", priority: 3, minutes: 30 },
      { id: "a", priority: 1, minutes: 50 },
      { id: "c", priority: 2, minutes: 20 },
    ],
  });
  // a (alta, 50 min): 8:00–8:50 + pausa 10; c e b dopo la riunione
  assert.deepEqual(r.blocks.map(b => [b.type, b.id ?? "", toHHMM(b.start), toHHMM(b.end)]), [
    ["task", "a", "08:00", "08:50"], ["break", "", "08:50", "09:00"],
    ["task", "c", "10:00", "10:20"],
    ["task", "b", "10:20", "10:50"], ["break", "", "10:50", "10:55"],
  ]);
  assert.deepEqual(r.unplaced, []);
});

test("ciò che non entra finisce in unplaced; si parte da 'from'", () => {
  const r = planDay({ prefs, from: 1000, tasks: [{ id: "x", priority: 1, minutes: 120 }, { id: "y", minutes: 60 }] });
  assert.deepEqual(r.unplaced, ["x"]);
  assert.equal(r.blocks[0].start, 1000);
});

test("pause: 5 dopo 25, 10 dopo 50, 15 dopo 90", () => {
  assert.deepEqual([10, 25, 49, 50, 89, 90, 200].map(m => breakAfter(m)), [0, 5, 5, 10, 10, 15, 15]);
});

test("ordine: priorità, scadenza, durata", () => {
  const o = orderTasks([
    { id: "1", priority: 2, minutes: 10 }, { id: "2", priority: 2, minutes: 10, deadline: "2026-12-14" },
    { id: "3", priority: 1, minutes: 5 }, { id: "4", priority: 2, minutes: 40 },
  ]);
  assert.deepEqual(o.map(t => t.id), ["3", "2", "4", "1"]);
});

test("orari", () => {
  assert.equal(toMinutes("08:05"), 485);
  assert.equal(toHHMM(485), "08:05");
  assert.deepEqual(freeIntervals(0, 100, [{ start: 10, end: 20 }, { start: 15, end: 30 }]), [{ start: 0, end: 10 }, { start: 30, end: 100 }]);
});

// Oracolo (R19): la stessa regola simulata minuto per minuto, scritta in modo diverso e semplice.
function oracle({ busy, tasks, prefs: p }) {
  const occ = new Array(1440).fill(true);
  for (let m = p.wake; m < p.sleep; m++) occ[m] = false;
  for (const b of [...busy, ...p.meals.map(x => ({ start: x.start, end: x.start + x.minutes }))])
    for (let m = b.start; m < b.end; m++) occ[m] = true;
  const out = [], unplaced = [];
  for (const t of orderTasks(tasks)) {
    let s = -1;
    for (let m = 0; m + t.minutes <= 1440 && s < 0; m++) {
      let ok = true;
      for (let k = m; k < m + t.minutes; k++) if (occ[k]) { ok = false; break; }
      if (ok) s = m;
    }
    if (s < 0) { unplaced.push(t.id); continue; }
    for (let k = s; k < s + t.minutes; k++) occ[k] = true;
    out.push(["task", t.id, s, s + t.minutes]);
    let pause = 0;
    while (pause < breakAfter(t.minutes) && !occ[s + t.minutes + pause] && s + t.minutes + pause < 1440) pause++;
    for (let k = 0; k < pause; k++) occ[s + t.minutes + k] = true;
    if (pause) out.push(["break", "", s + t.minutes, s + t.minutes + pause]);
  }
  return { blocks: out.sort((a, b) => a[2] - b[2]), unplaced };
}

test("oracolo: 300 giornate casuali coincidono con la simulazione minuto per minuto", () => {
  let seed = 7;
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let i = 0; i < 300; i++) {
    const p = { wake: 360 + rnd(120), sleep: 1200 + rnd(180), meals: [{ start: 720 + rnd(90), minutes: 30 + rnd(31) }] };
    const busy = Array.from({ length: rnd(4) }, () => { const s = 420 + rnd(700); return { start: s, end: s + 15 + rnd(120) }; });
    const tasks = Array.from({ length: 1 + rnd(8) }, (_, k) => ({ id: "t" + k, priority: 1 + rnd(3), minutes: 5 + rnd(150) }));
    const got = planDay({ busy, tasks, prefs: p });
    const exp = oracle({ busy, tasks, prefs: p });
    assert.deepEqual(got.blocks.map(b => [b.type, b.id ?? "", b.start, b.end]), exp.blocks, `giornata ${i}`);
    assert.deepEqual(got.unplaced, exp.unplaced, `giornata ${i}`);
  }
});
