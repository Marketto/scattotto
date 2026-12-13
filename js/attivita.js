// Attività senza data (P5): elenco e foglio «Nuova attività» con l'aiuto alla stima dallo storico personale.
import { t } from "./i18n.js";
import { mascotSVG } from "./mascot.js";
import { aggiornaLista, focusDopo } from "./lista.js";
import { conferma } from "./finestra.js";
import { chiudiTastiera } from "./tastiera.js";
import { addTask, removeTask, completeTask, CATEGORIES } from "./logic/tasks.js";
import { suggestEstimate } from "./logic/estimate.js";

const $ = s => document.querySelector(s);
let ctx;
const dur = m => m >= 60 ? t("dur.h", { h: Math.floor(m / 60), m: String(m % 60).padStart(2, "0") }) : t("dur.m", { m });

function fill(li, x) {
  li.classList.toggle("done", !!x.done);
  li.querySelector("b").textContent = x.title;
  li.querySelector(".chip").className = `chip ${x.priority}`;
  li.querySelector(".chip").textContent = t(`pri.${x.priority}`);
  const when = x.deadline ? t("task.by", { d: new Date(`${x.deadline}T12:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) }) : "";
  li.querySelector("small").textContent = [dur(x.done ? x.actual : x.minutes), t(`cat.${x.category}`), when].filter(Boolean).join(" · ");
  const ok = li.querySelector(".ok");
  ok.hidden = !!x.done;
  ok.setAttribute("aria-label", t("task.doneX", { what: x.title }));
  li.querySelector(".del").setAttribute("aria-label", t("task.delX", { what: x.title }));
}

export function render() {
  const tasks = [...ctx.get().tasks].sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
  aggiornaLista($("#tasks"), tasks, {
    crea: x => {
      const li = document.createElement("li");
      li.innerHTML = `<div class="t-main"><b></b><span><span class="chip"></span> <small class="muted"></small></span></div>
        <button class="icon-btn ok" type="button"><i class="ic ic-check" aria-hidden="true"></i></button>
        <button class="icon-btn del" type="button"><i class="ic ic-trash" aria-hidden="true"></i></button>`;
      li.querySelector(".ok").onclick = () => { ctx.set(completeTask(ctx.get(), li.dataset.key)); ctx.say("good", "joy"); ctx.refresh(); };
      li.querySelector(".del").onclick = async () => {
        const x = ctx.get().tasks.find(y => y.id === li.dataset.key);
        if (!x || !(await conferma(t("task.delAsk", { what: x.title }), { pericolo: true, si: t("task.del") }))) return;
        const i = [...$("#tasks").children].indexOf(li);
        ctx.set(removeTask(ctx.get(), x.id)); ctx.refresh();
        focusDopo($("#tasks"), i, ".del", $("#newTask"));
        ctx.say("removed", "think");
      };
      fill(li, x); return li;
    },
    aggiorna: fill,
  });
  $("#tasksEmpty").hidden = tasks.length > 0;
}

// --- Foglio «Nuova attività»
function minutes() {
  const q = $("#taskForm").elements.quick.value;
  return q === "other" ? Number($("#tMin").value) : Number(q);
}
function hint() {
  const s = ctx.get(), cat = $("#tCat").value, m = minutes();
  const g = suggestEstimate({ category: cat, minutes: m, history: s.history || [] });
  const show = g.source === "storico" ? g.minutes !== m : !(m > 0);
  $("#tHint").hidden = !show;
  if (!show) return;
  $("#tHintText").textContent = g.source === "storico" ? t("est.history", { n: g.n, d: dur(g.minutes) }) : t("est.typical", { d: dur(g.minutes) });
  const use = $("#tHintUse");
  use.textContent = t("est.use", { d: dur(g.minutes) });
  use.onclick = () => { setMinutes(g.minutes); hint(); };
}
function setMinutes(m) {
  const f = $("#taskForm").elements, q = [15, 30, 60].includes(m) ? String(m) : "other";
  f.quick.value = q;
  $("#tMinRow").hidden = q !== "other";
  if (q === "other") $("#tMin").value = m;
}

function openNew() {
  const dlg = $("#taskDlg"), form = $("#taskForm");
  form.reset(); setMinutes(30);
  $("#tHintM").innerHTML = mascotSVG({ mood: "think", size: 56, mini: true, uid: "tHintM" });
  hint();
  dlg.returnValue = ""; dlg.showModal();
}

export function setupTasks(c) {
  ctx = c;
  const sel = $("#tCat");
  for (const k of CATEGORIES) { const o = new Option(t(`cat.${k}`), k, k === "altro", k === "altro"); o.dataset.i18n = `cat.${k}`; sel.add(o); } // apply() le traduce al cambio di lingua
  sel.value = "altro";
  $("#newTask").onclick = openNew;
  const form = $("#taskForm");
  form.addEventListener("change", e => { if (e.target.name === "quick") $("#tMinRow").hidden = e.target.value !== "other"; hint(); });
  $("#tMin").addEventListener("input", hint);
  form.addEventListener("submit", e => {
    if (e.submitter?.value !== "ok") return; // chiudi/annulla
    const before = ctx.get();
    const f = form.elements;
    const after = addTask(before, { title: f.title.value, priority: f.priority.value, minutes: minutes(), category: f.category.value, deadline: f.deadline.value });
    if (after === before) { e.preventDefault(); f.title.focus(); ctx.say("empty", "think"); return; }
    chiudiTastiera(); ctx.set(after); ctx.refresh(); ctx.say("added");
  });
}
