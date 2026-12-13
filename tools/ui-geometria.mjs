// Geometria del controllo del wizard (tools/ui-audit.mjs): funzioni pure, provate in tests/ui-geometria.test.mjs.
// Il riquadro del wizard circonda l'elemento del passo con 8 px di margine per lato.

/** Distanza massima tra il riquadro atteso (elemento + 8 px) e quello disegnato. */
export const scarto = (r, h) => Math.max(Math.abs(r.left - 8 - h.left), Math.abs(r.top - 8 - h.top), Math.abs(r.right + 8 - h.right), Math.abs(r.bottom + 8 - h.bottom));

/** Tra gli elementi sotto il centro del riquadro (dal più esterno al più interno), quello che il riquadro circonda:
 *  sta dentro, ne occupa più di metà e tra questi è il più aderente. Prima si prendeva il più interno, ma una parte
 *  grande del disegno (es. il corpo della mascotte, g.m-body) passava per bersaglio e il riquadro risultava sfalsato. */
export function bersaglio(rects, h) {
  let best = -1, bestD = Infinity;
  rects.forEach((r, i) => {
    const dentro = r.left >= h.left - 2 && r.right <= h.right + 2 && r.top >= h.top - 2 && r.bottom <= h.bottom + 2;
    if (!dentro || r.width * r.height <= 0.5 * h.width * h.height) return;
    const d = scarto(r, h);
    if (d < bestD) { best = i; bestD = d; }
  });
  return best;
}

// R11: barra di navigazione in basso. Si guarda la pagina scorsa fino in fondo.
/** È una barra in basso: fissa o appiccicata, larga (> 60% dello schermo), bassa (< 25%), nel quarto inferiore. */
export const eBarraInBasso = (r, pos, vw, vh) =>
  (pos === "fixed" || pos === "sticky") && r.width > 0.6 * vw && r.height > 0 && r.height < 0.25 * vh && r.bottom > 0.75 * vh;

/** Problemi di una barra in basso: staccata dal bordo inferiore, oppure qualcosa di visibile sotto di lei.
 *  `sotto` = rettangoli degli altri elementi visibili (fuori dalla barra, da dialoghi e avvisi). */
export function problemiBarra(bar, sotto, vh) {
  const out = [], gap = Math.round(vh - bar.bottom);
  if (Math.abs(gap) > 1) out.push(`barra in basso staccata dal bordo inferiore di ${gap} px`);
  const giu = sotto.filter(r => r.height > 0 && r.width > 0 && r.top >= bar.bottom - 1 && r.top < vh); // solo ciò che si vede
  if (giu.length) out.push(`${giu.length} elementi sotto la barra in basso (${giu.slice(0, 3).map(r => r.name || "?").join(", ")})`);
  return out;
}
