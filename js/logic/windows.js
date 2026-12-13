// Richieste di finestra da altre app (formato in docs/finestre.md) e proposta di riorganizzazione. Logica pura.

const FIELDS = ["v", "id", "from", "start", "minutes", "reason"];

/** Valida una richiesta. Ritorna { ok:true, req:{id, from, start:ms, minutes, reason} } o { ok:false, error }. */
export function parseWindowRequest(obj, { allowed = [], now = Date.now() } = {}) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return { ok: false, error: "formato" };
  if (Object.keys(obj).some(k => !FIELDS.includes(k))) return { ok: false, error: "campi-in-piu" };
  const { v, id, from, start, minutes, reason } = obj;
  if (v !== 1) return { ok: false, error: "versione" };
  if (typeof id !== "string" || !id || id.length > 80) return { ok: false, error: "id" };
  if (typeof from !== "string" || !allowed.includes(from)) return { ok: false, error: "mittente" };
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 1440) return { ok: false, error: "durata" };
  if (typeof reason !== "string" || !reason.trim() || reason.length > 60) return { ok: false, error: "motivo" };
  const t = start === "now" ? now : Date.parse(start);
  if (!Number.isFinite(t) || (start !== "now" && !/[zZ]|[+-]\d\d:?\d\d$/.test(start))) return { ok: false, error: "inizio" };
  return { ok: true, req: { id, from, start: t, minutes, reason: reason.trim() } };
}

/** Legge la richiesta dal frammento del link (#finestra=<base64url JSON>). */
export function requestFromHash(hash) {
  const m = /[#&]finestra=([A-Za-z0-9_-]+)/.exec(hash || "");
  if (!m) return null;
  try {
    const b64 = m[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(b64 + "=".repeat((4 - b64.length % 4) % 4)), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}

/**
 * Cosa cambiare per liberare [start, end) (minuti del giorno).
 * items: [{ kind:'task'|'recurring'|'event', id, start, end }]
 * Attività pianificate → 'postpone' (il pianificatore le rimette dopo); ricorrenze ed eventi → 'move-or-cancel' (decide l'utente).
 */
export function planWindow(items, { start, end }) {
  return items.filter(i => i.start < end && i.end > start)
    .sort((a, b) => a.start - b.start)
    .map(i => ({ id: i.id, kind: i.kind, action: i.kind === "task" ? "postpone" : "move-or-cancel" }));
}
