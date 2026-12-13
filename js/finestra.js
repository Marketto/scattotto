// R22 Finestre dell'app al posto di alert(), confirm() e prompt() del browser: quelli escono con lo stile del
// sistema («sito.github.io dice»), pulsanti non tradotti, niente temi né mascotte, e bloccano la pagina.
// Qui un <dialog> con lo stile dell'app (.sheet), accessibile: titolo collegato, Esc = annulla, focus restituito a
// chi l'ha aperto, nelle azioni pericolose il focus va su «Annulla»; tastiera aperta solo se c'è un campo (R21).
//   await avvisa("Fatto!")                                    → undefined
//   if (await conferma(t("del.ask", { nome }), { pericolo: true, si: t("del.yes") })) …   → true/false
//   const nome = await chiedi(t("rename.ask"), { valore: vecchio })                         → testo o null
import { t } from "./i18n.js";
import { focusDialogo } from "./tastiera.js";

let n = 0;
/** Risultato della finestra dal valore del form: null = annullata (Esc, «Annulla»), altrimenti "ok" o il testo. */
export function esito(valore, campo) {
  if (valore !== "ok") return null;
  return campo == null ? "ok" : String(campo);
}

export function finestra({ titolo = "", testo = "", si = t("ui.ok"), no = null, pericolo = false, valore = null, etichetta = "" } = {}) {
  return new Promise(res => {
    const id = `fin${++n}`, prima = document.activeElement, d = document.createElement("dialog");
    d.className = "finestra";
    d.setAttribute("aria-labelledby", `${id}T`);
    d.setAttribute("aria-describedby", `${id}D`);
    d.innerHTML = `<form method="dialog" class="sheet"><h2 id="${id}T"></h2><p id="${id}D"></p>
      ${valore == null ? "" : `<label class="field"><span></span><input name="v" autocomplete="off"></label>`}
      <div class="btns">${no ? `<button class="btn ghost" value="no"></button>` : ""}<button class="btn${pericolo ? " danger" : ""}" value="ok"></button></div></form>`;
    d.querySelector("h2").textContent = titolo || testo;
    d.querySelector("p").textContent = titolo ? testo : "";
    d.querySelector("p").hidden = !titolo;
    d.querySelector('[value="ok"]').textContent = si;
    if (no) d.querySelector('[value="no"]').textContent = no;
    const input = d.querySelector("input");
    if (input) { input.value = valore; d.querySelector(".field span").textContent = etichetta || titolo || testo; }
    d.addEventListener("close", () => {
      const r = esito(d.returnValue, input ? input.value : null);
      d.remove();
      prima?.focus?.({ preventScroll: true });
      res(r);
    });
    document.body.append(d);
    d.showModal();
    if (pericolo && no) d.querySelector('[value="no"]').focus({ preventScroll: true }); else focusDialogo(d);
  });
}

export const avvisa = (testo, o = {}) => finestra({ ...o, testo }).then(() => undefined);
export const conferma = (testo, o = {}) => finestra({ no: t("ui.cancel"), ...o, testo }).then(r => r !== null);
export const chiedi = (testo, o = {}) => finestra({ no: t("ui.cancel"), valore: "", ...o, testo });
