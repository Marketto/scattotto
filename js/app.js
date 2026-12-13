// Avvio dell'app: lingue, tema, mascotte, consenso, wizard, strumenti. La logica vive in js/logic/.
import { APP_VERSION } from "./version.js";
import { CONFIG } from "./config.js";
import { t, setLang, chooseLang, preferred, LINGUE, lang } from "./i18n.js";
import { getTheme, setTheme } from "./theme.js";
import { mascotSVG } from "./mascot.js";
import { mountMascot, REACT } from "./mascot-live.js";
import { toast } from "./ui.js";
import { share } from "./share.js";
import { setupInstall } from "./install.js";
import { setupUpdates } from "./update.js";
import { STEPS, pick, seen, markSeen, runTour } from "./tour.js";
import { gate, showLegal } from "./legal.js";
import { showAds } from "./ads.js";
import * as usage from "./usage.js";
import * as bg from "./background.js";
import { setMusic, wanted, playing } from "./music.js";
import { load, save } from "./store.js";
import { addItem, removeItem } from "./logic/items.js";
import { aggiornaLista, focusDopo } from "./lista.js";
import { makeBackup, readBackup } from "./logic/backup.js";

const $ = s => document.querySelector(s);
let state = load();
const notice = ev => toast(t(`mascot.ev.${ev}`));
let mascot = { say: notice, react: ev => notice(REACT[ev] ? ev : "good"), draw: () => {}, destroy: () => {} }; // senza mascotte i messaggi diventano avvisi

// R21: si aggiorna solo ciò che cambia (elementi per chiave, contatore); la pagina non si ricarica mai
// per un'azione sui dati, così scorrimento, focus e campi restano dove sono.
const crea = i => {
  const li = document.createElement("li");
  const span = document.createElement("span");
  const del = document.createElement("button");
  del.type = "button"; del.className = "icon-btn";
  del.innerHTML = '<i class="ic ic-trash" aria-hidden="true"></i>';
  del.onclick = () => {
    const k = [...$("#list").children].indexOf(li);
    state = removeItem(state, state.items.find(x => String(x.id) === li.dataset.key)?.id); save(state); render();
    focusDopo($("#list"), k, ".icon-btn", $("#item")); // il focus non cade su <body>
    mascot.say("removed", "think");
  };
  li.append(span, del);
  aggiornaVoce(li, i);
  return li;
};
const aggiornaVoce = (li, i) => {
  const [span, del] = li.children;
  if (span.textContent !== i.text) span.textContent = i.text;
  del.setAttribute("aria-label", t("home.remove", { item: i.text }));
};

function render() {
  aggiornaLista($("#list"), state.items, { crea, aggiorna: aggiornaVoce });
  $("#count").textContent = t("home.count", { n: state.items.length });
  $("#ver").textContent = t("ui.version", { v: APP_VERSION });
  ads(); // pubblicità solo con contenuto (vedi ADS_MIN)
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
  const pieno = state.items.length >= ADS_MIN;
  document.querySelectorAll(".ad-slot").forEach(e => { e.hidden = !pieno; }); // lista svuotata: via anche l'annuncio già mostrato
  if (adsOn && pieno && !document.querySelector(".tour, dialog[open]")) showAds();
};
const tour = steps => runTour(steps, { mascotSvg: CONFIG.mascot ? mascotSVG({ size: 64 }) : "", onEnd: () => { markSeen(APP_VERSION); ads(); } });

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
  $("#share").onclick = async () => { if ((await share()) === "shared") usage.track("share"); };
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

  $("#add").onsubmit = e => {
    e.preventDefault();
    const before = state.items.length;
    state = addItem(state, $("#item").value);
    if (state.items.length > before) { save(state); $("#item").value = ""; render(); mascot.say("added"); usage.track("add"); }
    else mascot.say("empty", "think");
  };
  render();

  const ok = await gate({ mascotSvg: CONFIG.mascot ? mascotSVG({ size: 72 }) : "", askStats: usage.available() && usage.consent() === null });
  if (ok && usage.available()) usage.setConsent(ok.stats);
  usage.track("open");
  tour(pick(seen(), APP_VERSION));
  mascot.say("hello");
  adsOn = true; ads(); addEventListener("online", ads);
  setupUpdates();
}
start();
