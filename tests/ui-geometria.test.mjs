// Controllo del wizard (tools/ui-audit.mjs): quale elemento circonda il riquadro e di quanto è sfalsato.
import test from "node:test";
import assert from "node:assert/strict";
import { bersaglio, scarto } from "../tools/ui-geometria.mjs";

const R = (left, top, right, bottom) => ({ left, top, right, bottom, width: right - left, height: bottom - top });

test("passo della mascotte: il bersaglio è #mascot, non il corpo del disegno (caso misurato a 390 px)", () => {
  const hole = R(112, 78, 278, 244);
  // Dal più esterno al più interno, come document.querySelectorAll: contenitore, #mascot, svg, g.m-body, ellisse.
  const rects = [R(16, 78, 374, 288), R(120, 86, 270, 236), R(120, 86, 270, 236), R(133, 105, 259, 231), R(150, 120, 240, 200)];
  const i = bersaglio(rects, hole);
  assert.ok(i === 1 || i === 2, `scelto l'elemento ${i}`);
  assert.equal(scarto(rects[i], hole), 0);
  assert.equal(scarto(rects[3], hole), 19, "il corpo del disegno dà i 19 px segnalati");
});

test("riquadro davvero sfalsato: lo scarto si vede ancora", () => {
  const hole = R(100, 66, 290, 256); // 12 px più largo per lato del dovuto
  const rects = [R(120, 86, 270, 236)];
  assert.equal(bersaglio(rects, hole), 0);
  assert.equal(scarto(rects[0], hole), 12);
});

test("nessun elemento abbastanza grande dentro il riquadro: -1", () => {
  assert.equal(bersaglio([R(150, 150, 160, 160)], R(100, 100, 300, 300)), -1);
});

test("barra in basso: riconosciuta, attaccata al bordo, niente sotto", async () => {
  const { eBarraInBasso, problemiBarra } = await import("../tools/ui-geometria.mjs");
  const vh = 780, bar = R(0, 708, 390, 780);
  assert.equal(eBarraInBasso(bar, "sticky", 390, vh), true);
  assert.equal(eBarraInBasso(bar, "static", 390, vh), false, "una barra nel flusso non è fissa");
  assert.equal(eBarraInBasso(R(0, 0, 390, 60), "sticky", 390, vh), false, "la barra in alto non conta");
  assert.deepEqual(problemiBarra(bar, [{ ...R(10, 300, 200, 330), name: "p" }], vh), []);
  // il caso della schermata: barra in mezzo, versione e link sotto
  const giu = problemiBarra(R(0, 560, 390, 640), [{ ...R(60, 660, 160, 690), name: "#ver «Versione 0.1.0»" }, { ...R(170, 660, 330, 690), name: "button «Privacy»" }], vh);
  assert.equal(giu.length, 2);
  assert.match(giu[0], /staccata dal bordo inferiore di 140 px/);
  assert.match(giu[1], /2 elementi sotto la barra in basso \(#ver/);
});
