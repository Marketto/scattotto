// Avvio dell'app: lingue, tema, mascotte, consenso, wizard, strumenti. La logica vive in js/logic/.
import { APP_VERSION } from "./version.js";
import { CONFIG } from "./config.js";
import { t, setLang, chooseLang, preferred, LINGUE, lang } from "./i18n.js";
import { getTheme, setTheme } from "./theme.js";
import { mascotSVG } from "./mascot.js";
import { mountMascot, REACT } from "./mascot-live.js";
import { toast } from "./ui.js";
import { share } from "./share.js";
import { infoPlaces } from "./logic/info.js";
import { setupInstall } from "./install.js";
import { setupUpdates } from "./update.js";
import { STEPS, pick, seen, markSeen, runTour } from "./tour.js";
import { gate, showLegal } from "./legal.js";
import { showAds } from "./ads.js";
import * as usage from "./usage.js";
import * as bg from "./background.js";
import { setMusic, wanted, playing } from "./music.js";
import { load, save } from "./store.js";
import * as today from "./giornata.js";
import * as tasks from "./attivita.js";
import * as rec from "./ricorrenze.js";
import { makeBackup, readBackup } from "./logic/backup.js";

const $ = s => document.querySelector(s);
let state = load();
const notice = ev => toast(t(`mascot.ev.${ev}`));
let mascot = { say: notice, react: ev => notice(REACT[ev] ? ev : "good"), draw: () => {}, destroy: () => {} }; // senza mascotte i messaggi diventano avvisi

// R21: ogni vista aggiorna solo ciò che cambia (liste per chiave in js/lista.js); la pagina non si ricarica mai.
const ctx = { get: () => state, set: s => { state = s; save(state); }, say: (ev, mood) => mascot.say(ev, mood), refresh: () => render() };

function render() {
  today.render();
  tasks.render();
  rec.render();
  for (const id of ["ver", "verSet", "verInfo"]) $("#" + id).textContent = t("ui.version", { v: APP_VERSION });
  ads(); // pubblicità solo con contenuto (vedi ADS_MIN)
}

// Schede (al massimo 5, R12): Oggi, Attività, Ricorrenze
function setupTabs() {
  const tabs = [...document.querySelectorAll("#tabs button")];
  for (const b of tabs) b.onclick = () => {
    for (const x of tabs) { const on = x === b; on ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"); $(`#${x.dataset.view}`).hidden = !on; }
    render(); $("#main").focus({ preventScroll: true });
  };
}

function setupSettings() {
  const dlg = $("#settings"), sel = $("#lang");
  for (const [code, v] of Object.entries(LINGUE)) sel.add(new Option(v.name, code));
  sel.value = lang();
  sel.onchange = async () => { await chooseLang(sel.value); render(); mascot.say("hello"); };
  const current = getTheme();
  dlg.querySelectorAll('input[name="theme"]').forEach(r => { r.checked = r.value === current; r.onchange = () => setTheme(r.value); });
  $("#statsRow").hidden = !usage.available();
  // R17: cosa succede fuori dall'app, con «Cambia» per rispondere di nuovo
  const bgShow = () => { const s = bg.state(); $("#bgRow").hidden = s === "off"; $("#bgState").textContent = t(`bg.state.${s}`); $("#bgChange").hidden = s === "ios"; };
  $("#bgChange").onclick = async () => { await bg.ask({ again: true }); setTimeout(bgShow, 800); };
  dlg.addEventListener("toggle", bgShow); bgShow();
  $("#stats").checked = usage.consent() === true;
  // Proposta del mattino e richieste da Lunibù (R-PIA-03, R-FIN-04)
  $("#morning").checked = !state.morningOff;
  $("#morning").onchange = e => ctx.set({ ...state, morningOff: !e.target.checked });
  $("#lunibu").checked = (state.senders || []).includes("lunibu");
  $("#lunibu").onchange = e => ctx.set({ ...state, senders: e.target.checked ? [...new Set([...(state.senders || []), "lunibu"])] : (state.senders || []).filter(x => x !== "lunibu") });
  $("#stats").onchange = e => usage.setConsent(e.target.checked);
  $("#settingsBtn").onclick = () => dlg.showModal();
  // Link «sostieni il progetto» (scelto alla creazione, CONFIG.support): niente pubblicità, nessun dato inviato.
  if (/^https:\/\//.test(CONFIG.support?.url || "")) Object.assign($("#supportLink"), { href: CONFIG.support.url, hidden: false });
  $("#tourAgain").onclick = () => { dlg.close(); tour(STEPS); };
  // R18: esporta/importa da file
  $("#exportBtn").onclick = () => {
    const url = URL.createObjectURL(new Blob([makeBackup(CONFIG.id, APP_VERSION, state)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: `${CONFIG.id}-${new Date().toISOString().slice(0, 10)}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    usage.track("export");
  };
  $("#importBtn").onclick = () => $("#importFile").click();
  $("#importFile").onchange = async e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try {
      const before = state;
      state = readBackup(await f.text(), CONFIG.id); save(state); render(); dlg.close(); mascot.say("imported", "wow"); usage.track("import");
      toast(t("backup.done"), { label: t("backup.undo"), run: () => { state = before; save(state); render(); } }); // si può annullare
    }
    catch { toast(t("backup.bad")); }
  };
}

// Pubblicità (se scelta): mai sopra il wizard, solo con contenuto vero (ADS_MIN elementi) e dopo il consenso dell'app.
const ADS_MIN = 3;
let adsOn = false; // diventa vero dopo il consenso iniziale dell'app (gate)
const ads = () => {
  const pieno = state.tasks.length >= ADS_MIN;
  document.querySelectorAll(".ad-slot").forEach(e => { e.hidden = !pieno; }); // lista svuotata: via anche l'annuncio già mostrato
  if (adsOn && pieno && !document.querySelector(".tour, dialog[open]")) showAds();
};
const tour = steps => runTour(steps, { mascotSvg: CONFIG.mascot ? mascotSVG({ size: 64 }) : "", onEnd: () => { markSeen(APP_VERSION); ads(); } });

/** Pressione lunga (≈0,55 s senza spostare il dito) o menu contestuale (tasto destro, Maiusc+F10): apre `fn`.
 *  Il tocco breve resta quello di prima: dopo una pressione lunga il clic che segue viene ignorato. */
function longPress(el, fn) {
  let timer, start, fired = false;
  const fire = () => { if (!fired) { fired = true; fn(); } };
  el.addEventListener("pointerdown", e => { fired = false; start = [e.clientX, e.clientY]; clearTimeout(timer); timer = setTimeout(fire, 550); });
  el.addEventListener("pointermove", e => { if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) clearTimeout(timer); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(ev, () => clearTimeout(timer));
  el.addEventListener("click", e => { if (fired) { e.stopImmediatePropagation(); e.preventDefault(); fired = false; } }, true);
  el.addEventListener("contextmenu", e => { e.preventDefault(); fire(); setTimeout(() => { fired = false; }, 400); });
}

/** R07: versione e Condividi dove li ha scelti il proprietario (CONFIG.version, CONFIG.share). */
function setupInfo() {
  const p = infoPlaces(CONFIG), doShare = async () => { if ((await share()) === "shared") usage.track("share"); };
  $("#ver").hidden = !p.verTop; $("#verSet").hidden = !p.verSettings; $("#verInfo").hidden = !p.verInfo;
  $("#share").hidden = !p.shareTop; $("#shareSet").hidden = !p.shareSettings; $("#shareInfo").hidden = !p.shareInfo;
  for (const id of ["share", "shareSet", "shareInfo"]) $("#" + id).onclick = doShare;
  // solo la mascotte della barra in alto: tenere premuta quella grande è già l'abbraccio (js/mascot-live.js)
  if (p.longPress) longPress($("#logo"), () => { if (!$("#info").open) $("#info").showModal(); });
}

async function start() {
  await setLang(preferred());
  setTheme(getTheme());
  if (CONFIG.mascot) {
    $("#logo").innerHTML = mascotSVG({ size: 44, mini: true, uid: "logo" });
    mascot = mountMascot($("#mascot"), $("#bubble"));
    $("#logo").onclick = () => mascot.say("cheer");
  } else {
    $(".hero").hidden = true;
    $("#logo").innerHTML = '<img src="icons/icon.svg" alt="" width="44" height="44">';
  }

  setupSettings();
  setupInfo();
  $("#help").onclick = () => tour(STEPS);
  $("#legalBtn").onclick = showLegal;
  setupInstall($("#install"), () => mascot.say("installed", "wow"));
  if (CONFIG.music) {
    const btn = $("#music");
    const paint = () => { btn.setAttribute("aria-pressed", String(playing())); btn.firstElementChild.className = `ic ic-${playing() ? "music" : "music-off"}`; };
    btn.hidden = false; btn.onclick = () => { setMusic(!playing()); paint(); }; paint();
    // I browser chiedono un tocco prima dell'audio: riaccende la musica al primo tocco, tranne sul suo pulsante.
    if (wanted()) addEventListener("pointerdown", e => { if (!btn.contains(e.target) && !playing()) { setMusic(true); paint(); } }, { once: true });
  }

  setupTabs();
  today.setupToday(ctx);
  tasks.setupTasks(ctx);
  rec.setupRec(ctx);
  render();

  const ok = await gate({ mascotSvg: CONFIG.mascot ? mascotSVG({ size: 72 }) : "", askStats: usage.available() && usage.consent() === null });
  if (ok && usage.available()) usage.setConsent(ok.stats);
  usage.track("open");
  tour(pick(seen(), APP_VERSION));
  mascot.say("hello");
  await today.windowFromLink(); // richiesta di finestra arrivata con il link (es. da Lunibù)
  if (!document.querySelector(".tour, dialog[open]")) today.morningCheck();
  adsOn = true; ads(); addEventListener("online", ads);
  setupUpdates();
}
start();
