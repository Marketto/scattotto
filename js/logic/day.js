// La giornata (logica pura): blocchi fissi (pasti, sonno), bozza delle attività, adesso/dopo, finestre chieste da altre app.
// Tempi in minuti dalla mezzanotte; le date sono "AAAA-MM-GG" locali.
import { planDay, DEFAULT_PREFS, PRIORITY } from "./planner.js";
import { planWindow } from "./windows.js";

export const localDate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const minuteOf = d => d.getHours() * 60 + d.getMinutes();

/** Pasti e sonno come blocchi della linea del tempo. */
export function fixedBlocks(prefs = {}) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  return [
    ...p.meals.map((m, i) => ({ type: "meal", id: `meal${i}`, start: m.start, end: m.start + m.minutes })),
    { type: "sleep", id: "sleep", start: p.sleep, end: Math.max(p.sleep, 1440) },
  ];
}

const toPlannerTask = t => ({ id: t.id, priority: PRIORITY[t.priority] ?? 2, minutes: t.minutes, deadline: t.deadline });
const byStart = (a, b) => a.start - b.start || (a.type === "break") - (b.type === "break");

/**
 * Bozza della giornata da `from` (adesso): attività aperte meno quelle tolte, attorno a finestre già accettate.
 * Ritorna { blocks (fissi + finestre + attività + pause, ordinati), unplaced:[id] }.
 */
export function proposeDay({ tasks = [], prefs = {}, from = 0, windows = [], exclude = [], recurring = [] }) {
  const open = tasks.filter(t => !t.done && !exclude.includes(t.id)).map(toPlannerTask);
  const busy = [...windows, ...recurring].map(w => ({ start: w.start, end: w.end }));
  const r = planDay({ busy, tasks: open, prefs, from });
  const win = windows.map(w => ({ type: "window", id: w.id, start: w.start, end: w.end, reason: w.reason, from: w.from }));
  return { blocks: [...fixedBlocks(prefs), ...recurringBlocks(recurring), ...win, ...r.blocks].sort(byStart), unplaced: r.unplaced };
}

/** Occorrenze ricorrenti di oggi (da occurrencesOn) come blocchi. */
export const recurringBlocks = occ => occ.map(o => ({ type: "recurring", id: o.ruleId, title: o.title, start: o.start, end: o.end }));

/** Giornata da mostrare: attività, pause e finestre della bozza + pasti, sonno e ricorrenze sempre aggiornati. */
export function dayView(plan, prefs, occ) {
  const own = (plan?.blocks || []).filter(b => ["task", "break", "window"].includes(b.type));
  return [...fixedBlocks(prefs), ...recurringBlocks(occ), ...own].sort(byStart);
}

/** Blocco in corso e i prossimi `n` (pause comprese) a partire da `now`. */
export function nowAndNext(blocks, now, n = 3) {
  const current = blocks.find(b => b.start <= now && now < b.end && b.type !== "sleep") || null;
  const next = blocks.filter(b => b.start >= (current ? current.end : now) && b !== current).sort(byStart).slice(0, n);
  return { current, next, left: current ? current.end - now : 0, progress: current ? (now - current.start) / (current.end - current.start) : 0 };
}

/**
 * Richiesta di finestra accettata: cosa rimandare e dove finisce.
 * plan: blocchi attuali; req: { id, from, start, minutes, reason } con start in minuti di oggi.
 * Ritorna { window, moves:[{ id, kind, from, to|null }] } (to null = non entra oggi: domani).
 */
export function windowProposal({ plan, tasks, prefs = {}, req, now, windows = [], exclude = [], recurring = [] }) {
  const window = { id: req.id, from: req.from, reason: req.reason, start: req.start, end: Math.min(1440, req.start + req.minutes) };
  const items = plan.filter(b => ["task", "event", "recurring"].includes(b.type)).map(b => ({ kind: b.type, id: b.id, start: b.start, end: b.end }));
  const hit = planWindow(items, window);
  const after = proposeDay({ tasks, prefs, from: now, windows: [...windows, window], exclude, recurring });
  const at = id => after.blocks.find(b => b.type === "task" && b.id === id);
  const moves = hit.map(h => ({ id: h.id, kind: h.kind, from: plan.find(b => b.id === h.id).start, to: h.kind === "task" ? (at(h.id)?.start ?? null) : null }));
  return { window, moves, blocks: after.blocks, unplaced: after.unplaced };
}
