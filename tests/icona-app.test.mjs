// R04: proporzioni dell'icona (tools/icona-app.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { adatta, iconaSVG, ICONA, togliEffetti, copre, diLato, nelCerchio, CERCHIO } from "../tools/icona-app.mjs";
import { iconGradient, contrast } from "../tools/colors.mjs";
import { palette } from "../js/mascot-kit.js";

test("mascotte alta 82%, centrata: margini uguali sopra e sotto, a destra e a sinistra", () => {
  const box = { x: 12, y: 14, width: 96, height: 102 };
  const { k, tx, ty } = adatta(box);
  const top = box.y * k + ty, bottom = (box.y + box.height) * k + ty, cx = (box.x + box.width / 2) * k + tx;
  assert.ok(Math.abs((bottom - top) / 120 - ICONA.alt) < 0.001);
  assert.ok(Math.abs(top - (120 - bottom)) < 0.01);
  assert.ok(Math.abs(cx - 60) < 0.01);
});

test("mascotte larga: limitata all'86% in larghezza", () => {
  const { k } = adatta({ x: 0, y: 40, width: 120, height: 60 });
  assert.ok(Math.abs(120 * k / 120 - ICONA.larMax) < 0.001);
});

test("maskable e adattiva: tutto l'ingombro dentro il cerchio sicuro, anche largo e centrato sugli occhi", () => {
  // Il vecchio controllo guardava un quadrato: gli angoli (orecchie, accessorio) uscivano dal cerchio del telefono.
  const boxes = [{ x: 12, y: 14, width: 96, height: 102 }, { x: 122, y: 210, width: 860, height: 690 }, { x: 0, y: 0, width: 300, height: 120 }];
  for (const box of boxes) for (const forma of ["maskable", "adattiva"]) {
    const t = adatta(box, 120, { [forma]: true, occhi: box.x + box.width * 0.42 });
    assert.ok(nelCerchio(box, 120, forma, t), `${forma} ${JSON.stringify(box)}`);
  }
  // Una maskable usata come primo piano adattivo di Android esce dal cerchio (un caso reale).
  const box = boxes[1], m = adatta(box, 120, { maskable: true });
  assert.ok(!nelCerchio(box, 120, "adattiva", m));
});

test("gradiente pastello di tre tinte: contorno ≥ 3:1, corpo distinguibile", () => {
  for (const body of ["#ffb38a", "#ffd9e8", "#a8e6cf", "#6a3fd8", "#23284f", "#c98a5a", "#ffffff"]) {
    const line = palette({ body }).line, g = iconGradient(body, line);
    assert.equal(g.length, 3);
    for (const c of g) assert.ok(contrast(line, c) >= 3 || contrast(body, c) >= 3, `${body} → ${c}`);
    assert.ok(new Set(g).size === 3 || contrast(body, g[0]) >= 3, `${body}: gradiente vero o ripiego con contrasto`);
  }
});

test("icona: gradiente, puntini, niente scintille animate", () => {
  const svg = iconaSVG({ inner: '<g class="m-fx m-twinkles"><path d="M1 1"/></g><circle r="5"/>', box: { x: 0, y: 0, width: 100, height: 100 }, stops: ["#111111", "#222222", "#333333"] });
  assert.match(svg, /linearGradient/); assert.match(svg, /rx="26"/); assert.doesNotMatch(svg, /m-twinkles/);
  assert.equal(togliEffetti('<g class="m-fx m-twinkles"><path/></g>x'), "x");
  const r = iconaSVG({ inner: "<circle r='5'/>", box: { x: 0, y: 0, width: 10, height: 10 }, sfondo: '<rect id="mio"/>', inchiostro: "#2a1f3d", extra: '<g id="logo"/>' });
  assert.match(r, /<rect id="mio"\/>/); assert.doesNotMatch(r, /linearGradient id="ibg"/);
  assert.match(r, /filter id="irif"[\s\S]*feMorphology/); assert.match(r, /filter="url\(#irif\)"/); assert.match(r, /id="logo"/);
});

test("centratura sugli occhi: una coda di lato non sposta la mascotte, senza uscire dal bordo", () => {
  const box = { x: 0, y: 0, width: 60, height: 100 };
  const { k, tx } = adatta(box, 120, { occhi: 25 });
  assert.ok(Math.abs(25 * k + tx - 60) < 0.01, "occhi al centro");
  const t2 = adatta(box, 120, { occhi: 2 });
  assert.ok(t2.tx + 60 * t2.k <= 120 * 0.96 + 1e-9, "non esce dal bordo");
});

test("accessorio di lato: mai sopra il viso", () => {
  const corpo = { x: 20, y: 12, width: 80, height: 96 }, viso = { x: 40, y: 30, width: 40, height: 30 };
  const r = diLato(corpo, viso, 30);
  assert.ok(!copre(r, viso)); assert.ok(r.x + r.width <= 120 * 0.96 + 1e-9);
  assert.ok(copre({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 10, height: 10 }));
  assert.ok(!copre({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 0, width: 5, height: 5 }));
});
