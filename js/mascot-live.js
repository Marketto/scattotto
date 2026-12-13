// R01–R02: mascotte viva e interattiva. Il disegno si crea una volta: umori e gesti cambiano
// con data-mood e con classi (niente ridisegno, niente scatti). Sguardo e riflessi seguono il dito con attenuazione.
// Gesti: tocco = salto o un trucco a turno; trascinare sopra = carezza (fusa, cuori); tenere premuto = abbraccio.
// Eventi dell'app (react): start, good, half, almost, oops, done → umore, gesto, frase ed effetti.
// Pausa: dopo 45 s un incoraggiamento, dopo 2 minuti si addormenta. Con «riduci movimento» resta ferma ma parla.
import { mascotSVG } from "./mascot.js";
import { t } from "./i18n.js";
import { reducedMotion } from "./ui.js";
import { burst } from "./mascot-fx.js";

const T0 = performance.now();
const TRICKS = ["jump", "flip", "wiggle", "wave"];
const DURATION = { hug: 1400, wave: 1500 }; // come in css/mascot.css; gli altri gesti 1100 ms
export const REACT = { // evento → [umore, gesto, effetto]
  start: ["happy", "wave", ""], good: ["joy", "jump", "sparkle"], half: ["wow", "jump", "sparkle"],
  almost: ["joy", "wiggle", "sparkle"], oops: ["oops", "wiggle", ""], done: ["love", "flip", "confetti"],
};

export function mountMascot(el, bubble) {
  let mood = "happy", idleTimer, sleepTimer, trick = 0, moodTimer, gestureTimer, glanceTimer, down = null;
  const off = new AbortController(), opt = { passive: true, signal: off.signal }, own = { signal: off.signal }; // destroy() toglie tutto
  const look = { x: 0, y: 0, tx: 0, ty: 0, raf: 0, lastMove: 0 };
  el.style.setProperty("--t", `${-((performance.now() - T0) / 1000).toFixed(3)}s`);
  el.innerHTML = mascotSVG({ mood });
  const svg = el.querySelector("svg");

  /** Cambia umore senza ridisegnare; ms > 0 = torna felice dopo. */
  function draw(m, ms = 0) {
    mood = m; svg.dataset.mood = m;
    clearTimeout(moodTimer);
    if (ms) moodTimer = setTimeout(() => draw("happy"), ms);
  }
  function gesture(g) {
    if (reducedMotion() || !g) return;
    clearTimeout(gestureTimer);
    el.classList.remove(...TRICKS, "hug"); void el.offsetWidth; el.classList.add(g); // la carezza (pet) resta
    gestureTimer = setTimeout(() => el.classList.remove(g), DURATION[g] || 1100);
  }
  const center = () => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; };
  const wake = () => {
    clearTimeout(sleepTimer); clearTimeout(idleTimer);
    if (mood === "sleep") draw("happy");
    idleTimer = setTimeout(() => { draw("happy"); bubble.textContent = t("mascot.ev.idle"); gesture("wave"); }, 45_000);
    sleepTimer = setTimeout(() => { draw("sleep"); bubble.textContent = t("mascot.ev.sleep"); }, 120_000);
  };

  /** Fa parlare la mascotte: event è una chiave mascot.ev.* (più varianti separate da «|»). */
  function say(event, m = "happy") { draw(m, m === "happy" ? 0 : 2200); bubble.textContent = t(`mascot.ev.${event}`); gesture("jump"); wake(); }
  /** Reazione a un evento dell'app: start, good, half, almost, oops, done. */
  function react(kind) {
    const k = REACT[kind] ? kind : "good", [m, g, fx] = REACT[k];
    draw(m, 2400); gesture(g); bubble.textContent = t(`mascot.ev.${k}`); wake();
    const [x, y] = center();
    if (fx === "sparkle") burst(x, y, 8, ["star", "dot"]);
    if (fx === "confetti") burst(x, y, 28, ["star", "heart", "dot"]);
  }

  // Sguardo: gli occhi inseguono il bersaglio con attenuazione; i riflessi si spostano un po' al contrario (profondità).
  const apply = () => {
    const l = svg.querySelector(".m-look"), sh = svg.querySelectorAll(".m-shine");
    if (l) l.setAttribute("transform", `translate(${look.x.toFixed(2)} ${look.y.toFixed(2)})`);
    sh.forEach(s => s.setAttribute("transform", `translate(${(-look.x * 0.35).toFixed(2)} ${(-look.y * 0.35).toFixed(2)})`));
  };
  const loop = () => {
    look.x += (look.tx - look.x) * 0.16; look.y += (look.ty - look.y) * 0.16; apply();
    look.raf = Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) > 0.02 ? requestAnimationFrame(loop) : 0;
  };
  const lookAt = (dx, dy) => {
    const d = Math.hypot(dx, dy) || 1, k = Math.min(2.6, d / 60);
    look.tx = (dx / d) * k; look.ty = (dy / d) * k * 0.8;
    if (!look.raf && !reducedMotion()) look.raf = requestAnimationFrame(loop);
  };
  addEventListener("pointermove", e => { look.lastMove = performance.now(); const [x, y] = center(); lookAt(e.clientX - x, e.clientY - y); }, opt);
  const glance = () => {
    if (mood !== "sleep" && performance.now() - look.lastMove > 4000 && !document.hidden) {
      const a = Math.random() * Math.PI * 2, far = Math.random() < 0.35 ? 0 : 60 + Math.random() * 80;
      lookAt(Math.cos(a) * far, Math.sin(a) * far * 0.6);
    }
    glanceTimer = setTimeout(glance, 2200 + Math.random() * 3200);
  };

  // Gesti con il dito: tocco, carezza (trascinare sopra), abbraccio (tenere premuto).
  let lastPet = -Infinity;
  const hug = () => {
    if (!down || down.pet || down.dist >= 14) return;
    down.hug = true; draw("joy", 1800); gesture("hug");
    bubble.textContent = t("mascot.ev.hug");
    burst(...center(), 6, ["heart"]);
  };
  el.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button > 0 || down) return; // un dito solo, solo il tasto principale
    el.setPointerCapture?.(e.pointerId); // la carezza continua anche se il dito esce dalla mascotte
    down = { dist: 0, pet: false, hug: false, px: e.clientX, py: e.clientY, timer: setTimeout(hug, 550) };
  }, own);
  el.addEventListener("pointermove", e => {
    if (!down || !e.isPrimary) return;
    down.dist += Math.hypot(e.clientX - down.px, e.clientY - down.py); down.px = e.clientX; down.py = e.clientY;
    if (!down.pet && down.dist > 40 && !down.hug) { down.pet = true; el.classList.add("pet"); draw("joy"); }
    if (down.pet && performance.now() - lastPet > 2400) { lastPet = performance.now(); bubble.textContent = t("mascot.ev.pet"); burst(e.clientX, e.clientY, 2, ["heart"]); }
  }, own);
  const up = e => {
    if (!down || !e.isPrimary) return;
    clearTimeout(down.timer);
    const d = down; down = null;
    if (d.pet) { el.classList.remove("pet"); draw("love", 1600); return; }
    if (d.hug || e.type === "pointercancel") return;
    say("cheer", Math.random() < 0.3 ? "wow" : "happy");
    gesture(TRICKS[trick++ % TRICKS.length]);
    burst(e.clientX, e.clientY, 5, ["star", "dot"]);
  };
  el.addEventListener("pointerup", up, own); el.addEventListener("pointercancel", up, own);
  el.addEventListener("contextmenu", e => e.preventDefault(), own); // tenere premuto = abbraccio, non il menu
  el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); say("cheer"); gesture(TRICKS[trick++ % TRICKS.length]); } }, own);
  addEventListener("pointerdown", wake, opt);
  wake(); glance();
  /** Smonta la mascotte: niente più ascoltatori sulla finestra né timer. */
  function destroy() {
    off.abort(); cancelAnimationFrame(look.raf); clearTimeout(down?.timer); down = null;
    el.classList.remove(...TRICKS, "hug", "pet");
    [idleTimer, sleepTimer, moodTimer, gestureTimer, glanceTimer].forEach(clearTimeout);
  }
  return { say, draw, react, destroy };
}
