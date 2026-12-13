// Ricorrenze con eccezioni (logica pura). Date "AAAA-MM-GG", orari in minuti dalla mezzanotte.
// Regola: { id, title, freq:'daily'|'weekly'|'monthly', days?:[0..6] (0 = domenica), monthDay?, start, minutes,
//           from, until?, exceptions?: { "AAAA-MM-GG": { cancel:true } | { start, minutes } } }

const DAY = 86400000;
const parse = d => Date.parse(`${d}T00:00:00Z`);
export const addDays = (d, n) => new Date(parse(d) + n * DAY).toISOString().slice(0, 10);
export const weekday = d => new Date(parse(d)).getUTCDay();

/** La regola cade in quel giorno (prima delle eccezioni)? */
export function matches(rule, date) {
  if (date < rule.from || (rule.until && date > rule.until)) return false;
  if (rule.freq === "daily") return true;
  if (rule.freq === "weekly") return (rule.days || [weekday(rule.from)]).includes(weekday(date));
  if (rule.freq === "monthly") return Number(date.slice(8)) === (rule.monthDay ?? Number(rule.from.slice(8)));
  return false;
}

/** Occorrenze di un giorno, eccezioni applicate: [{ruleId, title, start, end, moved}] */
export function occurrencesOn(rules, date) {
  const out = [];
  for (const r of rules) {
    if (!matches(r, date)) continue;
    const ex = r.exceptions?.[date];
    if (ex?.cancel) continue;
    const start = ex?.start ?? r.start, minutes = ex?.minutes ?? r.minutes;
    out.push({ ruleId: r.id, title: r.title, start, end: start + minutes, moved: !!ex });
  }
  return out.sort((a, b) => a.start - b.start);
}

/** Annulla le occorrenze da `fromDate` a `toDate` compresi (malattia, ferie). Non tocca la regola. */
export function cancelRange(rule, fromDate, toDate = fromDate) {
  const exceptions = { ...rule.exceptions };
  for (let d = fromDate; d <= toDate; d = addDays(d, 1)) if (matches(rule, d)) exceptions[d] = { cancel: true };
  return { ...rule, exceptions };
}

/** Sposta un'occorrenza (visita medica): nuovo orario e/o durata solo per quel giorno. */
export function moveOccurrence(rule, date, { start, minutes } = {}) {
  if (!matches(rule, date)) return rule;
  const ex = { start: start ?? rule.start, minutes: minutes ?? rule.minutes };
  return { ...rule, exceptions: { ...rule.exceptions, [date]: ex } };
}

/** Ripristina l'occorrenza originale di quel giorno. */
export function restoreOccurrence(rule, date) {
  const { [date]: _, ...exceptions } = rule.exceptions || {};
  return { ...rule, exceptions };
}

/** Prossime `n` occorrenze da `from` compreso (fino a un anno), con lo stato: ok | cancel | moved. */
export function nextOccurrences(rule, from, n = 7) {
  const out = [];
  for (let d = from, i = 0; out.length < n && i < 366; d = addDays(d, 1), i++) {
    if (!matches(rule, d)) continue;
    const ex = rule.exceptions?.[d];
    const start = ex?.start ?? rule.start, minutes = ex?.minutes ?? rule.minutes;
    out.push({ date: d, start, end: start + minutes, status: ex?.cancel ? "cancel" : ex ? "moved" : "ok" });
  }
  return out;
}

/** Nuova regola valida o null. days solo per weekly (0 = domenica). */
export function makeRule({ id, title, freq, days, start, minutes, from }) {
  const text = String(title ?? "").trim().slice(0, 80);
  if (!text || !["daily", "weekly", "monthly"].includes(freq)) return null;
  if (!(start >= 0 && start < 1440) || !(minutes >= 5 && minutes <= 1440) || !/^\d{4}-\d\d-\d\d$/.test(from || "")) return null;
  const ds = freq === "weekly" ? [...new Set((days || []).map(Number).filter(x => x >= 0 && x <= 6))].sort() : undefined;
  if (freq === "weekly" && !ds.length) return null;
  return { id, title: text, freq, ...(ds ? { days: ds } : {}), start, minutes, from, exceptions: {} };
}
