// Ricorrenze (P1 v2): per ogni regola l'elenco dei prossimi giorni, righe grandi; un tocco per annullare, spostare o ripristinare.
import { t, lang } from "./i18n.js";
import { aggiornaLista, focusDopo } from "./lista.js";
import { conferma } from "./finestra.js";
import { chiudiTastiera } from "./tastiera.js";
import { toHHMM, toMinutes } from "./logic/planner.js";
import { nextOccurrences, makeRule, cancelRange, moveOccurrence, restoreOccurrence, addDays } from "./logic/recurrence.js";
import { localDate } from "./logic/day.js";

const $ = s => document.querySelector(s);
const NEXT = 5;
let ctx;
const rules = () => ctx.get().rules || [];
const setRule = r => ctx.set({ ...ctx.get(), rules: rules().map(x => x.id === r.id ? r : x) });
const dayName = (d, opt) => new Date(`${d}T12:00`).toLocaleDateString(lang(), opt);
const WEEK = [1, 2, 3, 4, 5, 6, 0]; // lunedì per primo

function summary(r) {
  const time = `${toHHMM(r.start)}–${toHHMM(Math.min(1439, r.start + r.minutes))}`;
  if (r.freq === "daily") return t("rec.sumDaily", { time });
  if (r.freq === "monthly") return t("rec.sumMonthly", { day: r.monthDay ?? Number(r.from.slice(8)), time });
  const names = WEEK.filter(d => r.days.includes(d)).map(d => dayName(addDays("2026-12-13", d), { weekday: "short" })); // 13/12/2026 è domenica
  return t("rec.sumWeekly", { days: names.join(", "), time });
}

function fillOcc(li, o) {
  const b = li.firstChild;
  b.className = o.status;
  b.querySelector(".d").firstChild.textContent = dayName(o.date, { weekday: "short", day: "numeric" });
  b.querySelector(".d small").textContent = dayName(o.date, { month: "long" });
  b.querySelector(".tm").textContent = `${toHHMM(o.start)} – ${toHHMM(Math.min(1439, o.end))}`;
  const tag = b.querySelector(".tag");
  tag.hidden = o.status === "ok";
  tag.textContent = o.status === "ok" ? "" : t(`rec.st.${o.status}`);
  // il testo visibile (giorno, orario, stato) è già il nome del pulsante (WCAG 2.5.3)
}

function fillRule(card, r) {
  card.querySelector("h3").textContent = r.title;
  card.querySelector(".sum").textContent = summary(r);
  card.querySelector(".del").setAttribute("aria-label", t("rec.delX", { what: r.title }));
  const occ = nextOccurrences(r, localDate(new Date()), NEXT);
  aggiornaLista(card.querySelector(".occ"), occ, {
    chiave: o => o.date,
    crea: o => {
      const li = document.createElement("li");
      li.innerHTML = `<button type="button"><span class="d"><span></span><small></small></span><span class="tm"></span><span class="tag"></span></button>`;
      li.firstChild.onclick = () => openOcc(card.dataset.key, li.dataset.key);
      fillOcc(li, o); return li;
    },
    aggiorna: fillOcc,
  });
  card.querySelector(".none").hidden = occ.length > 0;
}

// Nomi dei giorni nella lingua dell'app (si rifanno a ogni render: cambiano con la lingua)
const dayLabels = () => $("#rDaysBox").querySelectorAll("label").forEach((l, i) => {
  const d = addDays("2026-12-13", WEEK[i]); // 13/12/2026 è domenica
  l.children[1].textContent = dayName(d, { weekday: "narrow" });
  l.children[2].textContent = dayName(d, { weekday: "long" });
});

export function render() {
  dayLabels();
  aggiornaLista($("#rules"), rules(), {
    crea: r => {
      const card = document.createElement("article");
      card.className = "card rule";
      card.innerHTML = `<div class="rule-head"><h3></h3><button class="icon-btn del" type="button"><i class="ic ic-trash" aria-hidden="true"></i></button></div>
        <p class="muted sum"></p><ul class="occ"></ul><p class="muted none"></p>`;
      card.querySelector(".none").textContent = t("rec.none");
      card.querySelector(".del").onclick = async () => {
        const x = rules().find(y => y.id === card.dataset.key);
        if (!x || !(await conferma(t("rec.delAsk", { what: x.title }), { pericolo: true, si: t("task.del") }))) return;
        const i = [...$("#rules").children].indexOf(card);
        ctx.set({ ...ctx.get(), rules: rules().filter(y => y.id !== x.id) }); ctx.refresh();
        focusDopo($("#rules"), i, ".del", $("#newRule"));
      };
      fillRule(card, r); return card;
    },
    aggiorna: fillRule,
  });
  $("#rulesEmpty").hidden = rules().length > 0;
  $("#rulesHelp").hidden = !rules().length;
  $("#cancelDays").hidden = !rules().length;
}

// --- Un giorno: annulla, sposta l'orario, ripristina
function openOcc(ruleId, date) {
  const r = rules().find(x => x.id === ruleId);
  if (!r) return;
  const o = nextOccurrences(r, date, 1)[0];
  const dlg = $("#occDlg");
  $("#occT").textContent = `${r.title} · ${dayName(date, { weekday: "long", day: "numeric", month: "long" })}`;
  $("#occState").textContent = o.status === "ok" ? t("rec.isOk") : t(`rec.is.${o.status}`);
  $("#oStart").value = toHHMM(o.start); $("#oEnd").value = toHHMM(Math.min(1439, o.end));
  $("#oRestore").hidden = o.status === "ok";
  $("#oCancel").hidden = o.status === "cancel";
  dlg.onclose = () => {
    const v = dlg.returnValue;
    let next = null;
    if (v === "cancelDay") next = cancelRange(r, date);
    if (v === "restore") next = restoreOccurrence(r, date);
    if (v === "move") {
      const s = toMinutes($("#oStart").value), e = toMinutes($("#oEnd").value);
      if (Number.isFinite(s) && e > s) next = moveOccurrence(restoreOccurrence(r, date), date, { start: s, minutes: e - s });
    }
    if (!next) return;
    chiudiTastiera(); setRule(next); ctx.refresh(); ctx.say(v === "cancelDay" ? "removed" : "good", "think");
  };
  dlg.returnValue = ""; dlg.showModal();
}

// --- Nuova ricorrenza
function openNew() {
  const form = $("#ruleForm");
  form.reset();
  $("#rFrom").value = localDate(new Date());
  form.querySelectorAll('#rDaysBox input').forEach(i => { i.checked = [1, 2, 3, 4, 5].includes(Number(i.value)); }); // lun–ven
  $("#rDays").hidden = false;
  $("#ruleDlg").returnValue = ""; $("#ruleDlg").showModal();
}

// --- Annulla più giorni (malattia, ferie)
function openRange() {
  const sel = $("#gRule");
  sel.replaceChildren(...rules().map(r => new Option(r.title, r.id)));
  $("#gFrom").value = $("#gTo").value = localDate(new Date());
  $("#rangeDlg").returnValue = ""; $("#rangeDlg").showModal();
}

export function setupRec(c) {
  ctx = c;
  const box = $("#rDaysBox");
  for (const d of WEEK) {
    const l = document.createElement("label");
    l.innerHTML = `<input type="checkbox" name="days" value="${d}"><span aria-hidden="true"></span><span class="sr"></span>`;
    box.append(l);
  }
  $("#newRule").onclick = openNew;
  $("#cancelDays").onclick = openRange;
  $("#ruleForm").addEventListener("change", e => { if (e.target.name === "freq") $("#rDays").hidden = e.target.value !== "weekly"; });
  $("#ruleForm").addEventListener("submit", e => {
    if (e.submitter?.value !== "ok") return;
    const f = e.target.elements, s = toMinutes($("#rStart").value), en = toMinutes($("#rEnd").value);
    const days = [...e.target.querySelectorAll('#rDaysBox input:checked')].map(i => Number(i.value));
    const r = makeRule({ id: `r${Date.now().toString(36)}`, title: f.title.value, freq: f.freq.value, days, start: s, minutes: en - s, from: $("#rFrom").value });
    if (!r) { e.preventDefault(); ctx.say("oops", "oops"); (f.title.value.trim() ? $("#rEnd") : f.title).focus(); return; }
    chiudiTastiera(); ctx.set({ ...ctx.get(), rules: [...rules(), r] }); ctx.refresh(); ctx.say("added");
  });
  $("#rangeForm").addEventListener("submit", e => {
    if (e.submitter?.value !== "ok") return;
    const r = rules().find(x => x.id === $("#gRule").value), a = $("#gFrom").value, b = $("#gTo").value || a;
    if (!r || !a || b < a) { e.preventDefault(); $("#gTo").focus(); return; }
    chiudiTastiera(); setRule(cancelRange(r, a, b)); ctx.refresh(); ctx.say("removed", "think");
  });
}
