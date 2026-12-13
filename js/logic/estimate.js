// Stime dei tempi (logica pura): storico personale, valori tipici, spesa da Mochi Spesa.

export const TYPICAL = { casa: 30, lavoro: 50, studio: 45, commissioni: 40, telefonate: 15, sport: 60, altro: 30 };
const round5 = n => Math.max(5, Math.ceil(n / 5) * 5);

export function median(xs) {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : NaN;
}

/**
 * Proposta di durata. history: [{category, estimated, actual}] (minuti).
 * Con almeno 3 casi della categoria: stima dell'utente × mediana(reale/stimato); senza stima: mediana dei reali.
 * Altrimenti il valore tipico della categoria. Ritorna { minutes, source: 'storico'|'tipico', n }.
 */
export function suggestEstimate({ category = "altro", minutes, history = [] } = {}) {
  const same = history.filter(h => h.category === category && h.estimated > 0 && h.actual > 0);
  if (same.length >= 3) {
    const value = minutes > 0 ? minutes * median(same.map(h => h.actual / h.estimated)) : median(same.map(h => h.actual));
    return { minutes: round5(value), source: "storico", n: same.length };
  }
  return { minutes: minutes > 0 ? round5(minutes) : (TYPICAL[category] ?? TYPICAL.altro), source: "tipico", n: same.length };
}

/** Articoli da comprare e reparti distinti dal file di Mochi Spesa (Mochi Sync Format v1). Sola lettura. */
export function countMochiList(doc) {
  if (!doc || typeof doc !== "object" || !(Number(doc.schema) >= 1)) return null;
  const open = Object.values(doc.items || {}).filter(i => i && !i.deleted && !i.fatto);
  return { items: open.length, departments: new Set(open.map(i => i.cat || "other")).size };
}

/** Minuti per la spesa: tragitto andata e ritorno + 10 (cassa, parcheggio) + 1,5 per articolo + 3 per reparto. */
export function shoppingMinutes({ items, departments, travel = 10 }) {
  if (!(items > 0)) return null; // lista vuota o illeggibile: si chiede all'utente
  return round5(2 * travel + 10 + 1.5 * items + 3 * departments);
}
