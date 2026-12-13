// R13: wizard. Al primo avvio tutti i passi, dopo un aggiornamento solo quelli nuovi (v = versione di arrivo).
// Ogni passo mette a fuoco un elemento (sel) con una nuvoletta della mascotte. Pulsante «?» per rivederlo.
// Funzione nuova visibile = un passo nuovo qui, con v = la versione che la porta (R13, skill rilascio).
import { t } from "./i18n.js";
import { reducedMotion } from "./ui.js";

export const STEPS = [
  { id: "welcome", v: "0.1.0" },
  { id: "mascot", v: "0.1.0", sel: "#mascot" },
  { id: "views", v: "0.1.0", sel: "#vToday .toggle" },
  { id: "organize", v: "0.1.0", sel: "#organize" },
  { id: "tabs", v: "0.1.0", sel: '#tabs [data-view="vTasks"]' },
  { id: "tools", v: "0.1.0", sel: ".tools" },
  { id: "end", v: "0.1.0" },
];
const KEY = "scattotto:tourSeen";
export const cmp = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
/** Passi da mostrare: tutti se seen è vuoto, altrimenti solo seen < v ≤ current (con «novità» in testa). */
export function pick(seen, current, steps = STEPS) {
  if (!seen) return steps.filter(s => cmp(s.v, current) <= 0);
  const news = steps.filter(s => cmp(s.v, seen) > 0 && cmp(s.v, current) <= 0 && s.id !== "welcome" && s.id !== "end");
  return news.length ? [{ id: "news" }, ...news, { id: "end" }] : [];
}
/**
 * Posizione del riquadro di focus e della scheda (funzione pura, testata).
 * rect: elemento; view: {w, h, top} area visibile (top = altezza delle barre fisse in alto);
 * card: {w, h}. La scheda va sotto o sopra senza coprire l'elemento; se non c'è spazio, sul lato più grande.
 */
export function place(rect, view, card, { pad = 8, gap = 12, margin = 12 } = {}) {
  const hole = {
    left: Math.max(margin / 2, rect.left - pad), top: Math.max(view.top, rect.top - pad),
    right: Math.min(view.w - margin / 2, rect.right + pad), bottom: Math.min(view.h, rect.bottom + pad),
  };
  hole.width = Math.max(0, hole.right - hole.left); hole.height = Math.max(0, hole.bottom - hole.top);
  const below = view.h - margin - (hole.bottom + gap), above = hole.top - gap - (view.top + margin);
  let side, top;
  if (card.h <= below) { side = "below"; top = hole.bottom + gap; }
  else if (card.h <= above) { side = "above"; top = hole.top - gap - card.h; }
  else { side = below >= above ? "below" : "above"; top = side === "below" ? view.h - margin - card.h : view.top + margin; } // copre il meno possibile
  top = Math.max(view.top + margin, Math.min(top, view.h - margin - card.h));
  return { hole, card: { top, side } };
}
/** Altezza delle barre fisse o «sticky» in cima (esclusa la guida e la barra che contiene l'elemento stesso). */
export function topBars(skip, target) {
  let h = 0;
  for (const el of document.elementsFromPoint(innerWidth / 2, 2)) {
    if (skip?.contains(el) || (target && el.contains(target))) continue;
    const st = getComputedStyle(el).position;
    if (st === "fixed" || st === "sticky") h = Math.max(h, el.getBoundingClientRect().bottom);
  }
  return Math.max(0, Math.min(h, innerHeight / 3));
}

export const seen = () => { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } };
export const markSeen = v => { try { localStorage.setItem(KEY, v); } catch {} };

export function runTour(steps, { mascotSvg = "", onEnd } = {}) {
  if (!steps.length) return;
  const box = document.createElement("div");
  box.className = "tour"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "tourT");
  box.innerHTML = `<div class="tour-hole" aria-hidden="true"></div><div class="tour-card"><div class="tour-mascot" aria-hidden="true">${mascotSvg}</div>
    <h2 id="tourT"></h2><p id="tourP"></p><div class="tour-dots" aria-hidden="true"></div><p class="sr" id="tourN" aria-live="polite"></p>
    <div class="btns"><button type="button" class="btn ghost" data-t="skip"></button><button type="button" class="btn soft" data-t="prev"></button><button type="button" class="btn" data-t="next"></button></div></div>`;
  document.body.append(box);
  const hole = box.querySelector(".tour-hole"), card = box.querySelector(".tour-card"), $ = s => box.querySelector(s);
  let i = 0, raf = 0, target = null; const back = document.activeElement;
  // Il riquadro segue l'elemento a ogni fotogramma finché il passo è aperto: scorrimento in corso,
  // barre che compaiono, nuvolette, tastiera, rotazione… non lo sfalsano mai.
  const vv = () => window.visualViewport;
  function track() {
    raf = requestAnimationFrame(track);
    if (!target || !target.isConnected) return;
    const r = target.getBoundingClientRect();
    const v = { w: vv()?.width || innerWidth, h: vv()?.height || innerHeight, top: topBars(box, target) };
    const { hole: hp, card: c } = place(r, v, { w: card.offsetWidth, h: card.offsetHeight });
    const px = n => Math.round(n) + "px";
    Object.assign(hole.style, { display: "block", left: px(hp.left), top: px(hp.top), width: px(hp.width), height: px(hp.height) });
    card.style.top = px(c.top); card.dataset.side = c.side;
  }
  const stopTrack = () => { cancelAnimationFrame(raf); raf = 0; };

  async function show(dir = 1) {
    const s = steps[i], el = s.sel && document.querySelector(s.sel);
    if (s.sel && (!el || !el.getClientRects().length)) { const d = dir || 1; i += d; if (i < 0) { i = 0; return show(1); } return i >= steps.length ? end() : show(d); }
    $("#tourT").textContent = t(`tour.${s.id}.t`);
    $("#tourP").textContent = t(`tour.${s.id}.p`);
    $("#tourN").textContent = t("tour.step", { i: i + 1, n: steps.length });
    $(".tour-dots").innerHTML = steps.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("");
    $('[data-t="prev"]').hidden = i === 0;
    $('[data-t="skip"]').hidden = i === steps.length - 1;
    $('[data-t="next"]').textContent = t(i === steps.length - 1 ? "tour.done" : "tour.next");
    $('[data-t="prev"]').textContent = t("tour.prev");
    $('[data-t="skip"]').textContent = t("tour.skip");
    if (el) {
      target = el; box.classList.add("spot");
      // Lascia spazio per le barre fisse in alto e per la scheda sotto l'elemento.
      const bars = topBars(box, el), r = el.getBoundingClientRect(), room = innerHeight - bars - card.offsetHeight - 40;
      const y = r.height <= room ? r.top - bars - Math.max(16, (room - r.height) / 2) : r.top - bars - 16;
      scrollBy({ top: y, behavior: reducedMotion() ? "auto" : "smooth" });
      if (!raf) track();
    } else { target = null; stopTrack(); hole.style.display = "none"; card.style.top = ""; delete card.dataset.side; box.classList.remove("spot"); }
    card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
    $('[data-t="next"]').focus();
  }
  function end() { stopTrack(); box.remove(); removeEventListener("keydown", key, true); removeEventListener("resize", re); back?.focus?.(); onEnd?.(); }
  function key(e) {
    if (e.key === "Escape") { e.preventDefault(); end(); }
    if (e.key === "Tab") { const f = [...card.querySelectorAll("button:not([hidden])")], a = f.indexOf(document.activeElement); e.preventDefault(); f[(a + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
  }
  const re = () => { if (!target) show(0); }; // con un elemento il riquadro lo segue già da solo
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-t]"); if (!b) return;
    if (b.dataset.t === "skip") return end();
    if (b.dataset.t === "prev") { i = Math.max(0, i - 1); return show(-1); }
    if (++i >= steps.length) return end();
    show(1);
  });
  addEventListener("keydown", key, true); addEventListener("resize", re);
  show(1);
}
