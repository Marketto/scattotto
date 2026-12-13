// R09–R11: controllo dell'interfaccia con Playwright + axe-core (WCAG 2.2 AA).
// Larghezze 320, 390, 768, 1280, 1920 · temi chiaro, scuro, alto contrasto, daltonici · più consenso, wizard,
// tema automatico (sistema scuro e «contrasto alto») e arabo da destra a sinistra.
// Per ogni stato: scorrimento orizzontale, controlli fuori schermo, controlli sovrapposti, bersagli < 44 px, regole axe.
//   node tools/ui-audit.mjs [--shots cartella] [--quick]     → «UI OK» oppure un problema per riga (uscita 1)
import { scarto, bersaglio, eBarraInBasso, problemiBarra } from "./ui-geometria.mjs";
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { join, extname, resolve, sep } from "node:path";
import { createRequire } from "node:module";

const ROOT = resolve(process.cwd());
const AXE = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg("--shots"), QUICK = process.argv.includes("--quick");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css",
  ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const srv = createServer(async (q, s) => {
  const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  const file = resolve(join(ROOT, p.endsWith("/") ? p + "index.html" : p));
  if (!file.startsWith(ROOT + sep)) { s.writeHead(403); return s.end(); }
  try { const b = await readFile(file); s.writeHead(200, { "content-type": MIME[extname(p)] || "text/html" }); s.end(b); }
  catch { s.writeHead(404); s.end(); }
});
await new Promise(r => srv.listen(0, "127.0.0.1", r)); // solo in locale
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
const ID = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")).name;
const WIDTHS = QUICK ? [390, 1280] : [320, 390, 768, 1280, 1920];
const THEMES = QUICK ? ["light", "dark"] : ["light", "dark", "contrast", "cb"];
// Stati in più: tema automatico con il sistema scuro e con «contrasto alto», e arabo (da destra a sinistra).
const EXTRA = QUICK ? [] : [{ theme: "auto", colorScheme: "dark", w: 390 }, { theme: "auto", contrast: "more", w: 390 }, { theme: "light", lang: "ar", w: 390 }, { theme: "light", lang: "ar", w: 1280 }];
const issues = new Map();
const add = (k, v) => { if (!issues.has(k)) issues.set(k, v); };

// Eseguito nella pagina: segna i controlli coperti in quel momento da una barra fissa o «sticky» (in alto o le schede in basso):
// il contenuto che scorre sotto una barra non è un controllo sovrapposto, basta scorrere per raggiungerlo.
const covered = () => {
  document.querySelectorAll("[data-covered]").forEach(e => e.removeAttribute("data-covered"));
  const bars = [...document.querySelectorAll("body *")].filter(e => /^(sticky|fixed)$/.test(getComputedStyle(e).position) && !e.closest("dialog, .tour, .toast"));
  for (const el of document.querySelectorAll("button, a[href], input, select, textarea, [role=button]")) {
    if (bars.some(b => b.contains(el))) continue;
    const r = el.getBoundingClientRect();
    const under = bars.some(b => { const q = b.getBoundingClientRect(); return Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2 && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2; });
    if (under) el.setAttribute("data-covered", ""); // anche solo in parte sotto la barra
  }
};
// Eseguito nella pagina: problemi di layout.
const layout = () => {
  const out = [], W = innerWidth, name = el => (el.getAttribute("aria-label") || el.textContent || el.id || el.tagName).trim().slice(0, 30);
  if (document.documentElement.scrollWidth > W + 1) out.push(`scorrimento orizzontale (${document.documentElement.scrollWidth}px > ${W}px)`);
  const ctl = [...document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, [role=button]")]
    .filter(el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width && r.height && cs.visibility !== "hidden" && !el.closest(".skip,[hidden],[data-covered]"); });
  const top = [...document.querySelectorAll("dialog[open], .tour")].pop(); // la finestra aperta più in alto (anche annidata)
  const scope = top ? ctl.filter(el => top.contains(el)) : ctl;
  for (const el of scope) {
    const r = el.getBoundingClientRect();
    if (r.right > W + 1 || r.left < -1) out.push(`fuori schermo: ${name(el)}`);
    const small = el.matches("input[type=radio], input[type=checkbox]") ? false : (r.width < 43.5 || r.height < 43.5);
    if (small && !el.closest("p, li > span")) out.push(`bersaglio < 44px: ${name(el)} (${Math.round(r.width)}×${Math.round(r.height)})`);
  }
  for (let i = 0; i < scope.length; i++) for (let j = i + 1; j < scope.length; j++) {
    const a = scope[i].getBoundingClientRect(), b = scope[j].getBoundingClientRect();
    if (scope[i].contains(scope[j]) || scope[j].contains(scope[i]) || scope[i].closest("label") === scope[j].closest("label") && scope[i].closest("label")) continue;
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 2 && oy > 2) out.push(`sovrapposti: ${name(scope[i])} / ${name(scope[j])}`);
  }
  return out;
};

// Funzioni pure della geometria del wizard, portate nella pagina così come sono (stesso codice dei test).
const GEO = `(() => { const scarto = ${scarto}; const bersaglio = ${bersaglio}; const eBarraInBasso = ${eBarraInBasso}; const problemiBarra = ${problemiBarra};
  window.__geo = { scarto, bersaglio, eBarraInBasso, problemiBarra }; })()`;

// R11/R07: una barra di navigazione in basso resta attaccata al bordo inferiore e sotto non c'è niente
// (né versione, né link, né note). Si controlla con la pagina scorsa fino in fondo.
const barraCheck = () => {
  scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  const vw = innerWidth, vh = innerHeight, g = window.__geo, out = [];
  const fuori = el => el.closest("dialog, .tour, .toast, [hidden]") || getComputedStyle(el).visibility === "hidden";
  // nascosto da un contenitore che scorre da solo (main con overflow): non si vede, non conta
  const tagliato = el => { const r = el.getBoundingClientRect();
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      if (!/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowY)) continue;
      const q = a.getBoundingClientRect(); if (r.top >= q.bottom - 1 || r.bottom <= q.top + 1) return true; }
    return false; };
  const bars = [...document.querySelectorAll("body *")].filter(el => !fuori(el) && g.eBarraInBasso(el.getBoundingClientRect(), getComputedStyle(el).position, vw, vh));
  for (const bar of bars.filter(b => !bars.some(o => o !== b && o.contains(b)))) {
    const sotto = [...document.querySelectorAll("body *")].filter(el => !bar.contains(el) && !el.contains(bar) && !fuori(el) && !el.closest("svg *")
      && (el.matches("img, svg, input, select, textarea, button, a") || (el.childElementCount === 0 && el.textContent.trim())) && !tagliato(el))
      .map(el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, width: r.width, height: r.height, name: (el.id ? "#" + el.id : el.tagName.toLowerCase()) + (el.textContent.trim() ? ` «${el.textContent.trim().slice(0, 20)}»` : "") }; });
    out.push(...g.problemiBarra(bar.getBoundingClientRect(), sotto, vh));
  }
  scrollTo({ top: 0, behavior: "instant" });
  return out;
};

// Eseguito nella pagina durante un passo del wizard.
const wizardCheck = () => {
  const out = [], hole = document.querySelector(".tour-hole"), card = document.querySelector(".tour-card");
  if (!hole || getComputedStyle(hole).display === "none") return out;
  const h = hole.getBoundingClientRect(), c = card.getBoundingClientRect();
  // l'elemento evidenziato è quello sotto il centro del riquadro, ignorando la guida
  const el = document.elementsFromPoint(h.left + h.width / 2, h.top + h.height / 2).find(e => !e.closest(".tour"));
  if (!el) return ["riquadro: nessun elemento sotto il riquadro"];
  // bersaglio() e scarto() arrivano da tools/ui-geometria.mjs (iniettate nella pagina come window.__geo).
  const cands = [...document.querySelectorAll("*")].filter(e => !e.closest(".tour") && e.contains(el));
  const tgt = cands[window.__geo.bersaglio(cands.map(e => e.getBoundingClientRect()), h)];
  if (!tgt) out.push("riquadro sfalsato: non racchiude un elemento");
  else {
    const r = tgt.getBoundingClientRect(), d = window.__geo.scarto(r, h);
    if (d > 3 && h.top > 0 && h.bottom < innerHeight && h.left > 6 && h.right < innerWidth - 6) out.push(`riquadro sfalsato di ${Math.round(d)}px`);
    const ov = Math.min(c.bottom, r.bottom) - Math.max(c.top, r.top);
    if (ov > 4 && Math.min(c.right, r.right) - Math.max(c.left, r.left) > 4) out.push(`scheda sopra l'elemento (${Math.round(ov)}px)`);
  }
  if (c.top < 0 || c.bottom > innerHeight + 1) out.push("scheda fuori schermo");
  return out;
};

async function audit(page, where) {
  await page.evaluate(covered);
  for (const p of await page.evaluate(layout)) add(`${where}: ${p}`.replace(/@\d+px/, ""), `${where} · ${p}`);
  await page.addScriptTag({ content: AXE });
  const res = await page.evaluate(async () => (await axe.run({ include: [["body"]], exclude: [["[data-covered]"]] }, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } })).violations
    .map(v => ({ id: v.id, n: v.nodes.length, t: v.nodes[0]?.target?.join(" ") })));
  for (const v of res) add(`axe ${v.id} ${where.split("@")[0]}`, `${where} · axe ${v.id} (${v.n}): ${v.t}`);
}

// R21: inserire ed eliminare dati non ricarica la pagina, non sposta la visuale e non perde il focus.
// Adatta le azioni a ogni app (qui: lista del modello); la prova è la stessa: segno nella pagina, scorrimento, focus.
// Scattotto: si aggiunge un'attività dal foglio «Nuova attività» (Salva chiude il foglio, il focus torna su «Nuova attività»).
async function addTask(page, title) {
  await page.click("#newTask"); await page.fill("#tTitle", title); await page.click("#tSave"); await page.waitForTimeout(60);
}
async function r21(page) {
  const out = [];
  for (let k = 0; k < 14; k++) await addTask(page, `Voce ${k} per riempire la pagina`);
  await page.waitForTimeout(200);
  if (await page.evaluate(() => document.activeElement?.id) !== "newTask") out.push("dopo l'inserimento il focus non torna su «Nuova attività»");
  await page.evaluate(() => { window.__r21 = 1; document.querySelector("header, main").__r21 = 1; scrollTo(0, Math.min(400, document.documentElement.scrollHeight - innerHeight - 200)); });
  await page.waitForTimeout(150);
  const y0 = await page.evaluate(() => scrollY);
  const btn = await page.evaluateHandle(() => [...document.querySelectorAll("#tasks .del")].find(b => { const r = b.getBoundingClientRect(); return r.top > 120 && r.bottom < innerHeight - 120; }));
  if (!(await btn.evaluate(b => !!b))) return ["nessun pulsante di eliminazione visibile a metà pagina"];
  await btn.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(250);
  await page.click("dialog.finestra button[value=ok]"); await page.waitForTimeout(250); // R22: conferma con la finestra dell'app
  const r = await page.evaluate(() => ({ y: scrollY, stessa: window.__r21 === 1 && document.querySelector("header, main").__r21 === 1,
    focus: document.activeElement === document.body ? "body" : document.activeElement?.className || document.activeElement?.tagName }));
  if (!r.stessa) out.push("la pagina è stata ricaricata o ricostruita (segno perso)");
  if (Math.abs(r.y - y0) > 2) out.push(`dopo l'eliminazione la visuale si è spostata di ${Math.round(r.y - y0)} px`);
  if (r.focus === "body") out.push("dopo l'eliminazione il focus è finito su <body>");
  // Tastiera: la pagina si accorcia quando compare (Chrome Android).
  if (!/interactive-widget=resizes-content/.test(await page.getAttribute('meta[name="viewport"]', "content") || "")) out.push("meta viewport senza interactive-widget=resizes-content: con la tastiera la pagina non si accorcia");
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(150);
  return out;
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const RUNS = [...THEMES.flatMap(theme => WIDTHS.map(w => ({ theme, w }))), ...EXTRA];
for (const run of RUNS) {
  const { w } = run, theme = run.theme + (run.lang ? "-" + run.lang : "") + (run.contrast ? "-contrasto" : "") + (run.colorScheme ? "-" + run.colorScheme : "");
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 700 ? 780 : 900 }, locale: run.lang === "ar" ? "ar" : "it-IT", reducedMotion: "reduce",
    colorScheme: run.colorScheme || "light", ...(run.contrast ? { contrast: run.contrast } : {}) });
  await ctx.addInitScript(([id, th, lang]) => {
    if (!localStorage.getItem(`${id}:theme`)) localStorage.setItem(`${id}:theme`, th);
    if (lang && !localStorage.getItem(`${id}:lang`)) localStorage.setItem(`${id}:lang`, lang);
  }, [ID, run.theme, run.lang || ""]);
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto(URL0); await page.waitForTimeout(600);
  // Primo avvio: consenso (solo una volta per tema, a 390 px).
  if (w === 390) {
    if (await page.locator("dialog#gate[open]").count()) {
      await audit(page, `consenso ${theme}@${w}`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/consenso-${theme}-${w}.png` });
      await page.check("#gateOk"); await page.check("#gateDisc"); await page.click("#gateGo"); await page.waitForTimeout(400);
    }
    if (await page.locator(".tour").count()) {
      // R13: ogni passo del wizard — riquadro allineato all'elemento, scheda che non lo copre, niente fuori schermo.
      for (let k = 0; k < 12 && await page.locator(".tour").count(); k++) {
        await page.waitForTimeout(700); // fine dello scorrimento
        await page.evaluate(GEO);
        const wiz = await page.evaluate(wizardCheck);
        for (const p of wiz) add(`wizard ${theme} ${p.split(":")[0]}`, `wizard ${theme}@${w} · passo ${k + 1}: ${p}`);
        if (k === 1) { await audit(page, `wizard ${theme}@${w}`); if (SHOTS) await page.screenshot({ path: `${SHOTS}/wizard-${theme}-${w}.png` }); }
        await page.click('.tour [data-t="next"]');
      }
    }
  }
  while (await page.locator("dialog#gate[open]").count()) { await page.check("#gateOk"); await page.check("#gateDisc"); await page.click("#gateGo"); await page.waitForTimeout(300); }
  while (await page.locator(".tour").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(150); }
  // Attività, proposta della giornata (con il cestino scoperto), Oggi nelle due viste
  await page.click('#tabs button[data-view="vTasks"]');
  await addTask(page, "Attività di prova con un nome abbastanza lungo da andare a capo");
  await addTask(page, "Seconda attività");
  if (w === 390 && run.theme === "light" && !run.lang && !run.colorScheme) for (const p of await r21(page)) add(`R21 ${p}`, `R21 aggiornamenti in pagina@${w}: ${p}`);
  await audit(page, `attività ${theme}@${w}`);
  await page.evaluate(GEO);
  for (const p of await page.evaluate(barraCheck)) add(`barra ${p.split(" (")[0]}`, `barra in basso ${theme}@${w}: ${p}`);
  await page.click('#tabs button[data-view="vRec"]');
  await page.click("#newRule"); await page.fill("#rTitle", "Lavoro"); await page.waitForTimeout(100);
  await audit(page, `nuova ricorrenza ${theme}@${w}`);
  await page.click("#rSave"); await page.waitForTimeout(150);
  await audit(page, `ricorrenze ${theme}@${w}`);
  await page.click('#tabs button[data-view="vToday"]');
  await page.click("#organize"); await page.waitForTimeout(250);
  await page.focus("#propList .slide"); await page.keyboard.press("Delete"); await page.waitForTimeout(250);
  await audit(page, `proposta ${theme}@${w}`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/proposta-${theme}-${w}.png` });
  await page.click("#propOk"); await page.waitForTimeout(250);
  await audit(page, `principale ${theme}@${w}`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/principale-${theme}-${w}.png`, fullPage: true });
  await page.click("#vFocus"); await page.waitForTimeout(150);
  await audit(page, `adesso ${theme}@${w}`);
  await page.click("#vTimeline");
  await page.click("#settingsBtn"); await page.waitForTimeout(200);
  await audit(page, `impostazioni ${theme}@${w}`);
  if (SHOTS && w === 390) await page.screenshot({ path: `${SHOTS}/impostazioni-${theme}-${w}.png` });
  for (const e of errors) add(`errore ${e}`, `errore JavaScript: ${e}`);
  await ctx.close();
}
await browser.close(); srv.close();
if (issues.size) { for (const v of issues.values()) console.log(v); console.log(`UI: ${issues.size} problemi`); process.exit(1); }
console.log(`UI OK (${WIDTHS.length} larghezze × ${THEMES.length} temi${EXTRA.length ? ` + ${EXTRA.length} stati: automatico scuro e contrasto alto, arabo` : ""})`);
