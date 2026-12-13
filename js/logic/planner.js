// Logica pura del pianificatore (niente DOM). Tempi in minuti dalla mezzanotte del giorno pianificato.
// Regola: le attività, in ordine di punteggio, vanno nel primo spazio libero dove entrano; dopo ognuna una pausa breve.

export const PRIORITY = { alta: 1, media: 2, bassa: 3 };
export const DEFAULT_PREFS = {
  wake: 7 * 60, sleep: 23 * 60,
  meals: [{ start: 13 * 60, minutes: 45 }, { start: 20 * 60, minutes: 45 }],
  breaks: [{ after: 90, minutes: 15 }, { after: 50, minutes: 10 }, { after: 25, minutes: 5 }],
};

/** Pausa dopo un'attività lunga `minutes` (la prima soglia raggiunta, dalla più alta). */
export function breakAfter(minutes, breaks = DEFAULT_PREFS.breaks) {
  for (const b of [...breaks].sort((a, c) => c.after - a.after)) if (minutes >= b.after) return b.minutes;
  return 0;
}

/** Ordine: priorità, poi scadenza più vicina (senza scadenza in fondo), poi più lunga, poi id. */
export function orderTasks(tasks) {
  const dl = t => t.deadline || "9999-12-31";
  return [...tasks].sort((a, b) =>
    (a.priority ?? 2) - (b.priority ?? 2) || dl(a).localeCompare(dl(b)) || b.minutes - a.minutes || String(a.id).localeCompare(String(b.id)));
}

/** Intervalli liberi [{start,end}] tra `from` e `to`, togliendo gli intervalli occupati. */
export function freeIntervals(from, to, busy) {
  const sorted = busy.map(b => ({ start: Math.max(from, b.start), end: Math.min(to, b.end) }))
    .filter(b => b.end > b.start).sort((a, b) => a.start - b.start);
  const out = [];
  let cur = from;
  for (const b of sorted) {
    if (b.start > cur) out.push({ start: cur, end: b.start });
    cur = Math.max(cur, b.end);
  }
  if (cur < to) out.push({ start: cur, end: to });
  return out;
}

/**
 * Bozza della giornata.
 * input: { busy:[{start,end,label?}], tasks:[{id,title,priority,minutes,deadline?}], prefs?, from? }
 * Ritorna { blocks:[{type:'task'|'break', start, end, id?}], unplaced:[id], free:[{start,end}] }.
 */
export function planDay({ busy = [], tasks = [], prefs = {}, from } = {}) {
  const p = { ...DEFAULT_PREFS, ...prefs };
  const meals = p.meals.map(m => ({ start: m.start, end: m.start + m.minutes }));
  let free = freeIntervals(Math.max(p.wake, from ?? 0), p.sleep, [...busy, ...meals]);
  const blocks = [], unplaced = [];
  for (const t of orderTasks(tasks)) {
    const i = free.findIndex(f => f.end - f.start >= t.minutes);
    if (t.minutes <= 0 || i < 0) { unplaced.push(t.id); continue; }
    const f = free[i], end = f.start + t.minutes;
    blocks.push({ type: "task", id: t.id, start: f.start, end });
    const pause = Math.min(breakAfter(t.minutes, p.breaks), f.end - end);
    if (pause > 0) blocks.push({ type: "break", start: end, end: end + pause });
    const rest = { start: end + pause, end: f.end };
    free = [...free.slice(0, i), ...(rest.end > rest.start ? [rest] : []), ...free.slice(i + 1)];
  }
  blocks.sort((a, b) => a.start - b.start);
  return { blocks, unplaced, free };
}

/** "08:05" ↔ 485 */
export const toMinutes = hhmm => { const [h, m] = String(hhmm).split(":").map(Number); return h * 60 + m; };
export const toHHMM = min => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
