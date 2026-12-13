import test from "node:test";
import assert from "node:assert/strict";
import { buildMascot, MOODS, palette, tint, COATS, coat } from "../js/mascot-kit.js";
import { mascotSVG } from "../js/mascot.js";
import { checkMascot } from "../tools/mascotte-check.mjs";

const SPECS = [
  { style: "soft", ears: "round", tail: "puff" },
  { style: "cel", ears: "pointy", tail: "long", crown: "mane", muzzle: true, whiskers: true },
  { style: "soft", ears: "long", crown: "tuft", pattern: "spots" },
  { style: "cel", ears: "feline", tail: "long", muzzle: "feline", cheeks: "ruff", pattern: "rosettes", depth: true, whiskers: true },
  { style: "soft", ears: "feline", tail: "long", muzzle: "feline", pattern: "cheetah", depth: true },
];
const COL = { body: "#ffd6a5", cheek: "#ff9eb5", iris: "#6a5acd" };

test("il modello passa il controllo della mascotte (anche col colore segnaposto)", () => {
  assert.deepEqual(checkMascot(mascotSVG({ uid: "t1" }), mascotSVG({ uid: "t2", mini: true })), []);
});

test("ogni combinazione del kit passa il controllo, in tutti gli umori", () => {
  for (const [i, spec] of SPECS.entries()) for (const mood of MOODS) {
    const full = buildMascot({ ...spec, colors: COL }, { mood, uid: `s${i}${mood}` });
    const mini = buildMascot({ ...spec, colors: COL }, { mood, uid: `m${i}${mood}`, mini: true });
    assert.deepEqual(checkMascot(full, mini), [], `${spec.style}/${spec.ears}/${mood}`);
    assert.match(full, new RegExp(`data-mood="${mood}"`));
  }
});

test("due mascotte nella stessa pagina non condividono id (anche senza uid)", () => {
  const ids = s => [...s.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  for (const [a, b] of [[mascotSVG({ uid: "a" }), mascotSVG({ uid: "b" })], [mascotSVG(), mascotSVG()], [mascotSVG({ mini: true }), mascotSVG()]]) {
    const x = ids(a), y = ids(b);
    assert.ok(x.length > 0);
    assert.equal(x.filter(i => y.includes(i)).length, 0);
  }
});

test("la palette ricava tinte coerenti e un contorno non nero", () => {
  const p = palette(COL);
  assert.match(p.line, /^#[0-9a-f]{6}$/i);
  assert.notEqual(p.line.toLowerCase(), "#000000");
});

test("il controllo trova ogni difetto", () => {
  const full = mascotSVG({ uid: "d1" }), mini = mascotSVG({ uid: "d2", mini: true });
  const cases = [
    ["gruppo mancante", full.replace(/class="m-look"/g, 'class="x"'), mini, /m-look/],
    ["stato spento", full.replace(/\[data-mood="joy"\] \.m-st-joy/g, ""), mini, /«joy» non si accende/],
    ["stato mancante", full.replace(/m-st-sad/g, "x"), mini, /«sad»/],
    ["due stili", full.replace(/m-(soft|cel)"/, "m-soft m-cel\""), mini, /un solo stile/],
    ["id doppio", full.replace("</svg>", '<g id="dup"/><g id="dup"/></svg>'), mini, /id ripetuti/],
    ["contorno nero", full.replace(/--m-line,\s*#[0-9a-f]+/gi, "--m-line, #000000"), mini, /nero puro/],
    ["senza contorno", full.replace(/--m-line/g, "--x"), mini, /m-ol/],
    ["riflessi", full.replace(/<g class="m-shine">[\s\S]*?<\/g>/g, '<g class="m-shine"></g>'), mini, /due riflessi/],
    ["senza mini", full, null, /versione mini/],
    ["mini con zampe", full, mini.replace("</svg>", '<g class="m-paws"/></svg>'), /non deve avere \.m-paws/],
    ["mini sottile", full, mini.replace(/(class="m-ol"[^>]*stroke-width=")[\d.]+/g, "$11"), /troppo sottili/],
  ];
  assert.deepEqual(checkMascot(full, mini), [], "la mascotte del modello è a posto");
  for (const [name, f, m, re] of cases) assert.ok(checkMascot(f, m).some(b => re.test(b)), name);
  assert.ok(checkMascot(full, mini, { iris: "red" }).some(b => /colore «iris»/.test(b)), "colore non valido");
  assert.deepEqual(checkMascot(full, mini, { body: "__COLORE__", iris: "#abc" }), [], "segnaposto e #rgb vanno bene");
});

test("ogni frase usata dalla mascotte esiste in italiano e in inglese", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../js/mascot-live.js", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const keys = new Set([...src.matchAll(/mascot\.ev\.(\w+)/g), ...(src + app).matchAll(/\bsay\("(\w+)"/g)].map(m => m[1]));
  for (const k of src.match(/REACT = \{([\s\S]*?)\};/)[1].matchAll(/(\w+):\s*\[/g)) keys.add(k[1]);
  assert.ok(["hug", "done", "cheer", "hello"].every(k => keys.has(k)), "chiavi lette dal sorgente (anche da say)");
  for (const lang of ["it", "en"]) {
    const loc = JSON.parse(fs.readFileSync(new URL(`../locales/${lang}.json`, import.meta.url)));
    for (const k of keys) assert.ok(loc[`mascot.ev.${k}`], `${lang}: manca mascot.ev.${k}`);
  }
});

test("tint accetta #rgb e #rrggbb", () => {
  assert.equal(tint("#fc8", 0), "#ffcc88");
  assert.equal(tint("#ffcc88", 0), "#ffcc88");
  assert.equal(tint("#000000", 1), "#ffffff");
  const a = palette({ body: "#fc8" }).line, b = palette({ body: "#ffcc88" }).line;
  assert.equal(a, b, "il contorno non cambia tra #rgb e #rrggbb");
});

test("felini: manto ritagliato su testa, corpo e coda; muso e orecchie feline", () => {
  for (const pattern of ["cheetah", "rosettes"]) {
    const svg = buildMascot({ colors: COL, ears: "feline", tail: "long", muzzle: "feline", cheeks: "ruff", pattern, depth: true }, { uid: "f" + pattern });
    for (const zone of ["ch", "cb", "tl"]) assert.match(svg, new RegExp(`clip-path="url\\(#f${pattern}-${zone}\\)"`), `${pattern} ${zone}`);
    assert.ok(svg.includes(coat(pattern, "head", palette(COL))), "manto della testa");
  }
  const p = palette(COL);
  // ogni rosetta = un centro + 5 macchie; il ghepardo ha solo macchie piene
  assert.equal((coat("rosettes", "body", p).match(/<ellipse/g) || []).length, COATS.rosettes.body.length * 5);
  assert.equal((coat("cheetah", "head", p).match(/<circle/g) || []).length, COATS.cheetah.head.length);
  assert.equal(coat("nessuno", "head", p), "");
  // le macchie della testa stanno lontane da occhi (44/76, 54) e muso (60, 65)
  for (const [x, y] of [...COATS.cheetah.head, ...COATS.rosettes.head, ...COATS.rosettes.dots]) {
    for (const [ex, ey, r] of [[44, 54, 12], [76, 54, 12], [60, 65, 11]]) assert.ok(Math.hypot(x - ex, y - ey) > r, `${x},${y}`);
  }
});

test("senza le opzioni nuove il disegno non cambia (compatibile con le mascotte già fatte)", () => {
  const old = buildMascot({ colors: COL, ears: "round", tail: "long", muzzle: true }, { uid: "o" });
  assert.ok(!/-tl\)|M56\.2 59\.6|M24 54l-7 3/.test(old));
});
