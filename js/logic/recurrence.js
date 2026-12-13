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
