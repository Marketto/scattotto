// Oggi (P1 linea del tempo, P2 «adesso e dopo» come seconda vista), proposta della giornata e del mattino (P7),
// finestre chieste da altre app (P8). La logica sta in js/logic/day.js; qui solo DOM.
import { t, lang } from "./i18n.js";
import { mascotSVG } from "./mascot.js";
import { aggiornaLista } from "./lista.js";
import { swipeRow } from "./swipe.js";
import { toast } from "./ui.js";
import { conferma, avvisa } from "./finestra.js";
import { toHHMM, DEFAULT_PREFS } from "./logic/planner.js";
import { proposeDay, nowAndNext, windowProposal, dayView, localDate, minuteOf } from "./logic/day.js";
import { occurrencesOn, cancelRange } from "./logic/recurrence.js";
import { completeTask } from "./logic/tasks.js";
import { sleepWarnings, sleepMinutes } from "./logic/sleep.js";
import { parseWindowRequest, requestFromHash } from "./logic/windows.js";

const $ = s => document.querySelector(s);
export const APPS = { lunibu: "Lunibù" }; // mittenti noti di richieste di finestra
const appName = id => APPS[id] || id;
const hm = m => toHHMM(Math.min(m, 1439));
const dur = m => m >= 60 ? t("dur.h", { h: Math.floor(m / 60), m: String(m % 60).padStart(2, "0") }) : t("dur.m", { m });
const ICON = { task: "tasks", break: "pause", meal: "meal", sleep: "moon", window: "heart", event: "today", recurring: "repeat" };

let ctx; // { get(), set(state), say(ev, mood) }
const prefs = () => ({ ...DEFAULT_PREFS, ...ctx.get().prefs });
const task = id => ctx.get().tasks.find(x => x.id === id);

const occToday = (now = new Date()) => occurrencesOn(ctx.get().rules || [], localDate(now));
/** Blocchi di oggi: attività, pause e finestre della bozza accettata + pasti, sonno e ricorrenze sempre aggiornati. */
export function todayBlocks(now = new Date()) {
  const p = ctx.get().plan;
  return dayView(p?.date === localDate(now) ? p : null, prefs(), occToday(now));
}

function label(b) {
  if (b.type === "task") return task(b.id)?.title || t("blk.task");
  if (b.type === "break") return t("blk.break", { n: b.end - b.start });
  if (b.type === "window") return b.reason;
  if (b.type === "recurring") return b.title;
  return t(`blk.${b.type}`);
}
function detail(b) {
  if (b.type === "task") return dur(b.end - b.start);
  if (b.type === "window") return t("blk.from", { app: appName(b.from) });
  if (b.type === "sleep") return dur(sleepMinutes(prefs().sleep, prefs().wake));
  return dur(b.end - b.start);
}
function fillBlock(el, b) {
  el.className = `blk ${b.type}`;
  const tk = b.type === "task" ? task(b.id) : null;
  el.innerHTML = `<b><i class="ic ic-${ICON[b.type]}" aria-hidden="true"></i><span></span>${tk ? `<span class="chip ${tk.priority}"></span>` : ""}</b><small></small>`;
  el.querySelector("b span").textContent = label(b);
  if (tk) el.querySelector(".chip").textContent = t(`pri.${tk.priority}`);
  el.querySelector("small").textContent = detail(b);
}

// --- Linea del tempo e «adesso e dopo»
function renderTimeline(blocks, now) {
  aggiornaLista($("#tl"), blocks, {
    chiave: b => `${b.type}:${b.id ?? b.start}`,
    crea: b => { const li = document.createElement("li"); li.innerHTML = `<time></time><div></div>`; fill(li, b); return li; },
    aggiorna: (li, b) => fill(li, b),
  });
  function fill(li, b) { li.firstChild.textContent = hm(b.start); li.firstChild.dateTime = hm(b.start); fillBlock(li.lastChild, b); li.lastChild.classList.toggle("past", b.end <= now); }
}

function renderFocus(blocks, now) {
  const { current, next, left, progress } = nowAndNext(blocks, now);
  const box = $("#now");
  if (!current) box.innerHTML = `<h3></h3><p class="muted"></p>`, box.querySelector("h3").textContent = t("focus.free"), box.querySelector("p").textContent = next[0] ? t("focus.nextAt", { what: label(next[0]), at: hm(next[0].start) }) : t("focus.nothing");
  else {
    box.innerHTML = `<div class="row"><span class="chip"></span><span class="muted"></span></div><h3></h3>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      <div class="row"><span class="muted left"></span>${current.type === "task" ? `<button class="btn" type="button" id="doneBtn"><i class="ic ic-check" aria-hidden="true"></i><span></span></button>` : ""}</div>`;
    box.querySelector(".chip").textContent = t("focus.now");
    box.querySelector(".row .muted").textContent = `${hm(current.start)} – ${hm(current.end)}`;
    box.querySelector("h3").textContent = label(current);
    const pct = Math.round(progress * 100);
    box.querySelector(".progress").setAttribute("aria-valuenow", pct);
    box.querySelector(".progress").setAttribute("aria-label", t("focus.progress"));
    box.querySelector(".progress i").style.width = `${pct}%`;
    box.querySelector(".left").textContent = t("focus.left", { n: left });
    const done = box.querySelector("#doneBtn");
    if (done) {
      done.querySelector("span").textContent = t("focus.done");
      done.onclick = () => { // tempo reale = da quando è iniziata (alimenta le stime, R-ATT-03)
        ctx.set(completeTask(ctx.get(), current.id, Math.max(5, minuteOf(new Date()) - current.start)));
        ctx.say("good", "joy"); render();
      };
    }
  }
  aggiornaLista($("#next"), next, {
    chiave: b => `${b.type}:${b.id ?? b.start}`,
    crea: b => { const li = document.createElement("li"); li.innerHTML = "<div></div>"; fillNext(li, b); return li; },
    aggiorna: fillNext,
  });
  function fillNext(li, b) { fillBlock(li.firstChild, b); li.firstChild.querySelector("small").textContent = `${hm(b.start)} · ${detail(b)}`; }
}

export function render() {
  const now = new Date(), min = minuteOf(now), s = ctx.get();
  const fmt = new Intl.DateTimeFormat(lang(), { weekday: "long", day: "numeric", month: "long" });
  $("#todayT").textContent = fmt.format(now).replace(/^./, c => c.toUpperCase());
  const view = s.view === "focus" ? "focus" : "timeline";
  $("#vTimeline").setAttribute("aria-pressed", String(view === "timeline"));
  $("#vFocus").setAttribute("aria-pressed", String(view === "focus"));
  $("#tl").hidden = view !== "timeline";
  $("#focusView").hidden = view !== "focus";
  const blocks = todayBlocks(now);
  if (view === "timeline") renderTimeline(blocks, min); else renderFocus(blocks, min);
  const planned = s.plan?.date === localDate(now);
  const open = s.tasks.filter(x => !x.done).length;
  $("#todayHint").textContent = !open ? t("today.noTasks") : planned ? t("today.planned") : t("today.notPlanned", { n: open });
}

// --- Proposta della giornata (anche al mattino): righe da togliere scorrendo di lato, poi «Va bene così»
export function openProposal({ morning = false } = {}) {
  const s = ctx.get(), now = new Date(), today = localDate(now);
  if (!s.tasks.some(x => !x.done)) { ctx.say("empty", "think"); toast(t("today.noTasks")); return; }
  const keep = s.plan?.date === today ? s.plan : null;
  const windows = keep?.windows || [], exclude = [...(keep?.exclude || [])];
  let draft;
  const dlg = $("#propDlg"), list = $("#propList");
  const p = prefs(), warn = sleepWarnings({ bed: p.sleep, wake: p.wake, target: p.target || undefined, lastNights: s.sleepLog || [] });
  $("#propT").textContent = t(morning ? "prop.morningT" : "prop.title");
  $("#propM").innerHTML = mascotSVG({ mood: warn.length ? "think" : "joy", size: 56, mini: true, uid: "propM" });
  const sleepLine = warn.map(w => t(`sleep.${w.code}`, { d: dur(w.minutes) })).join(" ");
  $("#propText").textContent = [t(morning ? "prop.morning" : "prop.text"), sleepLine].filter(Boolean).join(" ");

  const draw = () => {
    draft = proposeDay({ tasks: ctx.get().tasks, prefs: p, from: minuteOf(now), windows, exclude, recurring: occToday(now) });
    const rows = draft.blocks.filter(b => b.type === "task");
    const { tolti } = aggiornaLista(list, rows, {
      chiave: b => b.id,
      crea: b => {
        const li = document.createElement("li");
        li.innerHTML = `<button type="button" class="trash"><i class="ic ic-trash" aria-hidden="true"></i><span></span></button><div class="slide" tabindex="0"><time></time><div></div></div>`;
        li.querySelector(".trash span").textContent = t("prop.remove");
        swipeRow(li, { onDelete: () => {
          const i = [...list.children].indexOf(li);
          exclude.push(b.id); draw();
          (list.children[Math.min(i, list.children.length - 1)]?.querySelector(".slide") || $("#propOk")).focus({ preventScroll: true }); // il focus non cade su <body>
          ctx.say("removed", "think");
        } });
        fillRow(li, b); return li;
      },
      aggiorna: fillRow,
    });
    void tolti;
    const breaks = draft.blocks.filter(b => b.type === "break").length;
    $("#propNote").textContent = [breaks ? t("prop.breaks", { n: breaks }) : "", draft.unplaced.length ? t("prop.unplaced", { n: draft.unplaced.length }) : "",
      t("prop.bed", { at: hm(p.sleep) })].filter(Boolean).join(" · ");
    $("#propOk").disabled = !rows.length && !windows.length;
  };
  function fillRow(li, b) {
    li.querySelector("time").textContent = hm(b.start);
    fillBlock(li.querySelector(".slide > div"), b);
    li.querySelector(".slide").setAttribute("aria-label", `${hm(b.start)} ${label(b)}. ${t("prop.swipeKey")}`);
    li.querySelector(".trash").setAttribute("aria-label", t("prop.removeX", { what: label(b) }));
  }
  list.replaceChildren(); draw();
  dlg.onclose = () => {
    if (dlg.returnValue !== "ok") return;
    ctx.set({ ...ctx.get(), plan: { date: today, blocks: draft.blocks, exclude, windows } });
    ctx.say("start", "joy"); render();
  };
  dlg.returnValue = ""; dlg.showModal();
}

/** Al mattino, alla prima apertura dopo la sveglia (R-PIA-03), una volta al giorno. */
export function morningCheck() {
  const s = ctx.get(), now = new Date(), today = localDate(now), m = minuteOf(now), p = prefs();
  if (s.morningOff || s.morning === today || s.plan?.date === today) return;
  if (m < p.wake || m >= 12 * 60 || !s.tasks.some(x => !x.done)) return;
  ctx.set({ ...ctx.get(), morning: today });
  openProposal({ morning: true });
}

// --- Finestra chiesta da un'altra app (P8): inizio, durata, motivo; nessun altro dato
export async function windowFromLink() {
  const raw = requestFromHash(location.hash);
  if (!raw) return;
  history.replaceState(null, "", location.pathname + location.search); // il link non resta nella cronologia
  let s = ctx.get();
  const from = typeof raw.from === "string" ? raw.from : "";
  if (from && APPS[from] && !(s.senders || []).includes(from)) {
    if (!(await conferma(t("win.allow", { app: appName(from) }), { si: t("win.allowYes"), no: t("ui.cancel") }))) return;
    s = { ...ctx.get(), senders: [...(ctx.get().senders || []), from] }; ctx.set(s);
  }
  const r = parseWindowRequest(raw, { allowed: s.senders || [] });
  if (!r.ok) { await avvisa(t("win.bad")); return; }
  if ((s.handled || []).includes(`${r.req.from}:${r.req.id}`)) { toast(t("win.already")); return; }
  const start = new Date(r.req.start), now = new Date();
  if (localDate(start) !== localDate(now)) { await avvisa(t("win.otherDay")); return; }
  showWindow({ ...r.req, start: minuteOf(start) }, minuteOf(now));
}

function showWindow(req, now) {
  const s = ctx.get(), today = localDate(new Date());
  const keep = s.plan?.date === today ? s.plan : null;
  const occ = occToday();
  const plan = keep ? dayView(keep, prefs(), occ) : proposeDay({ tasks: s.tasks, prefs: prefs(), from: now, recurring: occ }).blocks;
  const prop = windowProposal({ plan, tasks: s.tasks, prefs: prefs(), req, now, windows: keep?.windows || [], exclude: keep?.exclude || [], recurring: occ });
  const dlg = $("#winDlg"), app = appName(req.from), end = prop.window.end;
  $("#winT").textContent = t("win.title", { app });
  $("#winM").innerHTML = mascotSVG({ mood: "oops", size: 56, mini: true, uid: "winM" });
  $("#winText").textContent = t("win.text", { app, start: hm(req.start), end: hm(end), reason: req.reason });
  fillBlock($("#winBlock"), { ...prop.window, type: "window" });
  $("#winBlock").querySelector("small").textContent = `${hm(req.start)} – ${hm(end)} · ${t("blk.from", { app })}`;
  const ul = $("#winMoves");
  ul.replaceChildren(...prop.moves.map(mv => {
    const li = document.createElement("li");
    li.innerHTML = `<label class="check"><input type="checkbox" checked><span></span></label>`;
    const inp = li.querySelector("input");
    inp.value = mv.id; inp.dataset.kind = mv.kind;
    if (mv.kind === "recurring") { // una ricorrenza non si sposta da sola: decide l'utente se annullarla per oggi
      inp.checked = false;
      li.querySelector("span").textContent = t("win.cancelRec", { what: plan.find(b => b.type === "recurring" && b.id === mv.id)?.title || "" });
    } else li.querySelector("span").textContent = mv.to == null ? t("win.moveTomorrow", { what: label({ type: "task", id: mv.id }) })
      : t("win.moveTo", { what: label({ type: "task", id: mv.id }), at: hm(mv.to) });
    return li;
  }));
  $("#winNone").hidden = prop.moves.length > 0;
  $("#winMovesT").hidden = !prop.moves.length;
  dlg.onclose = () => {
    if (dlg.returnValue !== "ok") return;
    // Le attività non spuntate restano dove erano (decide l'utente), le altre vanno dove proposto
    const stay = [...ul.querySelectorAll('input[data-kind="task"]:not(:checked)')].map(i => i.value);
    const drop = [...ul.querySelectorAll('input[data-kind="recurring"]:checked')].map(i => i.value);
    const blocks = prop.blocks.filter(b => !(b.type === "task" && stay.includes(b.id)))
      .concat(plan.filter(b => b.type === "task" && stay.includes(b.id))).sort((a, b) => a.start - b.start);
    const cur = ctx.get();
    const rules = (cur.rules || []).map(r => drop.includes(r.id) ? cancelRange(r, today) : r);
    ctx.set({ ...cur, rules, handled: [...(cur.handled || []), `${req.from}:${req.id}`].slice(-100),
      plan: { date: today, blocks, exclude: keep?.exclude || [], windows: [...(keep?.windows || []), prop.window] } });
    ctx.say("start", "wow"); render();
  };
  dlg.returnValue = ""; dlg.showModal();
}

export function setupToday(c) {
  ctx = c;
  const setView = v => { ctx.set({ ...ctx.get(), view: v }); render(); };
  $("#vTimeline").onclick = () => setView("timeline");
  $("#vFocus").onclick = () => setView("focus");
  $("#organize").onclick = () => openProposal();
  addEventListener("hashchange", windowFromLink);
  setInterval(() => { if (!document.hidden && !$("#vToday").hidden) render(); }, 60000); // l'«adesso» avanza
}
