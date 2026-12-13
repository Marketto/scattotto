// Sonno (logica pura). Orari in minuti dalla mezzanotte; la sveglia può essere il giorno dopo.
// Solo promemoria di organizzazione: nessun consiglio medico.

export const TARGET = 450;     // 7 h 30 min, modificabile
export const WEEK_MIN = 420;   // media settimanale sotto cui avvisare (7 h)

export const sleepMinutes = (bed, wake) => ((wake - bed) % 1440 + 1440) % 1440;

/** Avvisi: [{ code:'short-night'|'low-week', minutes }] */
export function sleepWarnings({ bed, wake, target = TARGET, lastNights = [], weekMin = WEEK_MIN }) {
  const out = [], tonight = sleepMinutes(bed, wake);
  if (tonight < target) out.push({ code: "short-night", minutes: tonight });
  const nights = lastNights.slice(-7);
  if (nights.length >= 3) {
    const avg = Math.round(nights.reduce((s, n) => s + n, 0) / nights.length);
    if (avg < weekMin) out.push({ code: "low-week", minutes: avg });
  }
  return out;
}
