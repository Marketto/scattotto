// R01: Rosetta (giaguaro, stile cel), scelta nella pagina di proposte del 13/12/2026 (docs/proposte/2026-12-13-mascotte-v2). UNICA fonte della mascotte: la usano la pagina (js/mascot-live.js), tools/icons.mjs,
// il wizard e il consenso. Funzione pura se si passa uid (niente DOM; senza uid gli id vengono da un contatore). Si disegna con il kit (js/mascot-kit.js): qui si scelgono solo
// colori, stile e parti dell'animale; i dettagli kawaii (occhi a strati, guance, zampe, stati) li mette il kit.
// Prima di cambiarla: scheda della mascotte e pagina di proposte (skill mascotte-e-icone, R00).
import { buildMascot, tint } from "./mascot-kit.js";

export { tint };

/** Colori: solo body è obbligatorio; il resto ha valori del kit (contorno = tinta scura del corpo, mai nero). */
export const COLORS = {
  body: "#eba54e", cheek: "#ff9aa8", iris: "#2f8f86", crown: "", // crown: criniera o aculei (vuoto = tinta scura del corpo)
  iconBg: "", // R04: sfondo dell'icona; vuoto = calcolato da tools/icons.mjs per esaltare il colore della mascotte
};

/** Scheda della mascotte (R01): carattere, stile e parti. Vedi le opzioni in js/mascot-kit.js. */
export const SPEC = {
  name: "Rosetta",
  character: "calma, concentrata, gentile", // tre parole: guidano frasi e animazioni
  style: "cel",           // bande nette
  ears: "feline", tail: "long", crown: "none",
  muzzle: "feline", whiskers: true, cheeks: "ruff",
  pattern: "rosettes", depth: true, seed: 5,
  // Accessorio che racconta l'app: agenda verde menta con spunte, nella zampa sinistra (la coda resta a destra).
  accessory: (c, { L, W }) => `<g transform="translate(-68 0) rotate(10 93 95)"><rect x="82" y="82" width="22" height="26" rx="3" fill="#7cc9bd" ${L(W.part)}/><rect x="85" y="85" width="16" height="20" rx="1.5" fill="#fffaf0"/><g stroke="#2f8f86" stroke-width="1.4" stroke-linecap="round" fill="none"><path d="M87 89.5l1.5 1.5 2.5-3M87 95l1.5 1.5 2.5-3"/><path d="M93 90h6M93 95.5h6M87 101h12"/></g><g fill="${c.line}"><circle cx="86" cy="82" r="1"/><circle cx="91" cy="82" r="1"/><circle cx="96" cy="82" r="1"/><circle cx="101" cy="82" r="1"/></g></g>`,
};

let n = 0;

/**
 * SVG della mascotte. mood: happy | joy | wow | think | sleep | oops | sad | love (tutti nello stesso disegno,
 * si cambia con data-mood senza ridisegnare). mini: versione semplificata per 48 px (favicon, notifiche).
 */
export function mascotSVG({ mood = "happy", size = 140, uid, mini = false } = {}) {
  return buildMascot({ ...SPEC, colors: { body: COLORS.body, cheek: COLORS.cheek, iris: COLORS.iris, crown: COLORS.crown } }, { mood, size, mini, uid: uid || `m${++n}` });
}
