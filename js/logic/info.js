// R07: dove si mostrano versione e Condividi (scelta fatta alla creazione, CONFIG.version e CONFIG.share).
//  "alto"         nella barra in alto, accanto alla mascotte (predefinito)
//  "mascotte"     tenendo premuta la mascotte della barra in alto (finestra con versione e Condividi); per chi non può tenere premuto
//                 (tastiera, lettori di schermo) restano anche nelle Impostazioni
//  "impostazioni" solo nelle Impostazioni
//  "no"           da nessuna parte
// Niente sotto la barra in basso (R11).

export const POSTI = ["alto", "mascotte", "impostazioni", "no"];
const posto = v => (POSTI.includes(v) ? v : "alto");

/** Da CONFIG ai punti in cui mostrare versione e Condividi. */
export function infoPlaces(cfg = {}) {
  const v = posto(cfg.version), s = posto(cfg.share);
  return {
    verTop: v === "alto", verInfo: v === "mascotte", verSettings: v === "mascotte" || v === "impostazioni",
    shareTop: s === "alto", shareInfo: s === "mascotte", shareSettings: s === "mascotte" || s === "impostazioni",
    longPress: v === "mascotte" || s === "mascotte",
  };
}

