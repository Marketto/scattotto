// R21 Aggiornamenti in pagina: una lista si aggiorna elemento per elemento (per chiave), senza ricostruire
// la pagina né la lista intera. Gli elementi che restano sono gli stessi nodi: scorrimento, focus,
// selezione e testo nei campi non si perdono. Funziona con qualsiasi contenitore DOM (anche finto nei test).

/**
 * Allinea i figli di `box` a `items`.
 * crea(item) → nuovo nodo; aggiorna(nodo, item) → cambia solo il contenuto che serve.
 * Restituisce { aggiunti, tolti } (nodi), utile per il focus e le animazioni.
 */
export function aggiornaLista(box, items, { chiave = i => i.id, crea, aggiorna = () => {} }) {
  const vecchi = new Map([...box.children].map(n => [n.dataset.key, n]));
  const aggiunti = [];
  let prima = box.firstElementChild;
  for (const item of items) {
    const k = String(chiave(item));
    let n = vecchi.get(k);
    if (n) { vecchi.delete(k); aggiorna(n, item); }
    else { n = crea(item); n.dataset.key = k; aggiunti.push(n); }
    if (n !== prima) box.insertBefore(n, prima); // sposta solo se fuori posto
    else prima = prima.nextElementSibling;
  }
  const tolti = [...vecchi.values()];
  for (const n of tolti) n.remove();
  return { aggiunti, tolti };
}

/**
 * Dopo un'eliminazione il focus non deve cadere su <body> (R09, R21): va all'elemento che ha preso
 * il posto di quello tolto, altrimenti al precedente, altrimenti a `riserva`.
 * `indice` = posizione dell'elemento tolto; `sel` = cosa mettere a fuoco dentro l'elemento.
 */
export function focusDopo(box, indice, sel, riserva) {
  const kids = [...box.children];
  const dest = kids[Math.min(indice, kids.length - 1)];
  const el = dest ? (sel ? dest.querySelector(sel) : dest) : riserva;
  el?.focus({ preventScroll: true });
  return el || null;
}
