// Pubblicità AdSense facoltativa (skill pubblicita). Spenta se CONFIG.ads.client è vuoto.
// Riempie i riquadri <aside class="ad-slot" data-slot="nome"> messi da tools/annunci.mjs nei punti approvati.
// Il codice di AdSense non si modifica: unità «Responsive» di AdSense con la misura esatta per larghezza (answer 9183363).
// Il consenso in EEA/UK/CH lo chiede il messaggio di Google (Privacy e messaggi); AdSense aggiunge il suo link di revoca,
// il pulsante «Impostazioni privacy e cookie» nel piè è un accesso in più dentro l'app.
// Chi chiama decide quando: mai sopra il wizard o una finestra, mai su schermate senza contenuto.
import { CONFIG } from "./config.js";
import { t } from "./i18n.js";

const SRC = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";
const SIZES = [[728, 90], [320, 100]]; // misure fisse standard: le stesse misurate da annunci.mjs proponi

/** Larghezza utile della colonna (senza padding). */
export const inner = el => { if (!el) return innerWidth; const c = getComputedStyle(el); return el.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); };

/** Misura dell'unità per la larghezza disponibile. */
export function size(width) {
  return SIZES.find(([w]) => w <= width) || SIZES[SIZES.length - 1];
}

/** Markup di un'unità: etichetta «Pubblicità» e tag <ins> di AdSense a misura fissa, come da codice di AdSense. */
export function unit({ client, slot, age = 0, width = 320 }, label) {
  const [w, h] = size(width);
  return `<span class="ad-label" data-i18n="ads.label">${label}</span><ins class="adsbygoogle" style="display:inline-block;width:${w}px;height:${h}px" data-ad-client="${client}" data-ad-slot="${slot}"`
    + `${age ? ` data-tag-for-age-treatment="${age}"` : ""}></ins>`;
}

/** Niente impressioni da bot (schermate, audit, test) né in locale: sarebbero traffico non valido. */
export function allowed(nav = navigator, loc = location) {
  return nav.onLine && !nav.webdriver && loc.protocol !== "http:"
    && !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[|.*\.local$)/.test(loc.hostname);
}

/** Pulsante «Impostazioni privacy e cookie»: visibile solo quando lo script di Google è caricato. */
function adsPrivacy() {
  const b = document.getElementById("adsPrivacy");
  if (b) { b.hidden = false; b.onclick = () => { window.googlefc = window.googlefc || {}; (googlefc.callbackQueue = googlefc.callbackQueue || []).push(() => googlefc.showRevocationMessage()); }; }
}

let state = "no"; // no → loading → ok | error (blocco pubblicità, rete instabile: i riquadri restano nascosti)
/** Mostra gli annunci nei riquadri della schermata (una volta per riquadro), quando lo script di AdSense è caricato. */
export function showAds(root = document) {
  const ads = CONFIG.ads;
  if (!/^ca-pub-\d{10,}$/.test(ads?.client || "") || !allowed()) return 0;
  if (state === "no" || state === "error") {
    state = "loading";
    const s = Object.assign(document.createElement("script"), { async: true, src: `${SRC}?client=${ads.client}`, crossOrigin: "anonymous" });
    s.onload = () => { state = "ok"; adsPrivacy(); showAds(root); };
    s.onerror = () => { state = "error"; s.remove(); };
    document.head.append(s);
  }
  if (state !== "ok") return 0;
  let n = 0;
  for (const el of root.querySelectorAll(".ad-slot:not([data-filled])")) {
    const slot = ads.slots?.[el.dataset.slot];
    if (!/^\d+$/.test(slot || "")) continue; // unità non ancora creata in AdSense
    el.innerHTML = unit({ client: ads.client, slot, age: [1, 2].includes(ads.age) ? ads.age : 0, width: inner(el.parentElement) }, t("ads.label"));
    el.dataset.filled = "1";
    (window.adsbygoogle = window.adsbygoogle || []).push({});
    n++;
  }
  return n;
}
