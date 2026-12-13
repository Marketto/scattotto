// R01: Scatto (ghepardo). UNICA fonte della mascotte: la usano la pagina (js/mascot-live.js), tools/icons.mjs,
// il wizard e il consenso. Funzione pura se si passa uid (niente DOM; senza uid gli id vengono da un contatore). Si disegna con il kit (js/mascot-kit.js): qui si scelgono solo
// colori, stile e parti dell'animale; i dettagli kawaii (occhi a strati, guance, zampe, stati) li mette il kit.
// Prima di cambiarla: scheda della mascotte e pagina di proposte (skill mascotte-e-icone, R00).
import { buildMascot, tint } from "./mascot-kit.js";

export { tint };

/** Colori: solo body è obbligatorio; il resto ha valori del kit (contorno = tinta scura del corpo, mai nero). */
export const COLORS = {
  body: "#ffd98a", cheek: "#ff9fb8", iris: "#5b3cc4", crown: "", // crown: criniera o aculei (vuoto = tinta scura del corpo)
  iconBg: "", // R04: sfondo dell'icona; vuoto = calcolato da tools/icons.mjs per esaltare il colore della mascotte
};

/** Scheda della mascotte (R01): carattere, stile e parti. Vedi le opzioni in js/mascot-kit.js. */
export const SPEC = {
  name: "Scatto",
  character: "curiosa, gentile, incoraggiante", // tre parole: guidano frasi e animazioni
  style: "soft",          // "soft" (sfumature) o "cel" (bande nette): uno solo, su tutte le parti
  ears: "round",          // "round" | "pointy" | "long" | "none"
  tail: "puff",           // "puff" | "long" | "none"
  crown: "none",          // "none" | "spikes" (aculei) | "mane" (criniera) | "tuft" (ciuffo)
  muzzle: false, whiskers: false, pattern: "none", // "spots"
  // Accessorio che racconta l'app, tenuto tra le zampe: (c, { L, W, fill }) => "<svg…>" oppure null.
  accessory: null,
};

let n = 0;

/**
 * SVG della mascotte. mood: happy | joy | wow | think | sleep | oops | sad | love (tutti nello stesso disegno,
 * si cambia con data-mood senza ridisegnare). mini: versione semplificata per 48 px (favicon, notifiche).
 */
export function mascotSVG({ mood = "happy", size = 140, uid, mini = false } = {}) {
  return buildMascot({ ...SPEC, colors: { body: COLORS.body, cheek: COLORS.cheek, iris: COLORS.iris, crown: COLORS.crown } }, { mood, size, mini, uid: uid || `m${++n}` });
}
