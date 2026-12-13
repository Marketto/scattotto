// R21: aggiornaLista riusa i nodi esistenti (niente lista ricostruita) e mette i nuovi al posto giusto.
import test from "node:test";
import assert from "node:assert/strict";
import { aggiornaLista, focusDopo } from "../js/lista.js";

// DOM minimo: abbastanza per insertBefore, remove, children, firstElementChild, nextElementSibling.
function box() {
  const b = { kids: [],
    get children() { return this.kids; },
    get firstElementChild() { return this.kids[0] || null; },
    insertBefore(n, ref) { const i = this.kids.indexOf(n); if (i >= 0) this.kids.splice(i, 1); n.parent = this;
      const j = ref ? this.kids.indexOf(ref) : -1; j >= 0 ? this.kids.splice(j, 0, n) : this.kids.push(n); } };
  return b;
}
const nodo = (testo) => ({ dataset: {}, testo, focused: false,
  get nextElementSibling() { const k = this.parent.kids; return k[k.indexOf(this) + 1] || null; },
  remove() { const k = this.parent.kids; k.splice(k.indexOf(this), 1); },
  querySelector() { return this; }, focus() { this.focused = true; } });
const opt = { crea: i => nodo(i.t), aggiorna: (n, i) => { n.testo = i.t; } };

test("aggiunta, modifica, eliminazione e riordino riusano i nodi", () => {
  const b = box();
  aggiornaLista(b, [{ id: 1, t: "a" }, { id: 2, t: "b" }, { id: 3, t: "c" }], opt);
  const [n1, n2, n3] = b.kids;
  const r = aggiornaLista(b, [{ id: 3, t: "C" }, { id: 1, t: "a" }, { id: 4, t: "d" }], opt);
  assert.deepEqual(b.kids.map(n => n.testo), ["C", "a", "d"]);
  assert.equal(b.kids[0], n3, "stesso nodo, solo il testo cambia");
  assert.equal(b.kids[1], n1);
  assert.deepEqual(r.tolti, [n2]);
  assert.equal(r.aggiunti.length, 1);
  assert.equal(b.kids[2].dataset.key, "4");
});

test("nessun cambio: nessun nodo spostato o creato", () => {
  const b = box(), items = [{ id: 1, t: "a" }, { id: 2, t: "b" }];
  aggiornaLista(b, items, opt);
  let mosse = 0; const ins = b.insertBefore.bind(b); b.insertBefore = (n, r) => { mosse++; ins(n, r); };
  const r = aggiornaLista(b, items, opt);
  assert.equal(mosse, 0); assert.equal(r.aggiunti.length + r.tolti.length, 0);
});

test("focus dopo l'eliminazione: elemento successivo, poi precedente, poi riserva", () => {
  const b = box();
  aggiornaLista(b, [{ id: 1, t: "a" }, { id: 2, t: "b" }], opt);
  assert.equal(focusDopo(b, 0), b.kids[0]);
  assert.equal(focusDopo(b, 5), b.kids[1], "tolto l'ultimo: va al precedente");
  const vuoto = box(), riserva = nodo("campo");
  assert.equal(focusDopo(vuoto, 0, null, riserva), riserva);
  assert.ok(riserva.focused);
});
