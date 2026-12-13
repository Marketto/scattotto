// R07 e R11: versione e Condividi dove li ha scelti il proprietario; niente sotto la barra in basso.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { infoPlaces, POSTI } from "../js/logic/info.js";
import { CONFIG } from "../js/config.js";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/<!--[\s\S]*?-->/g, "");

test("posti di versione e Condividi", () => {
  assert.deepEqual(infoPlaces({}), infoPlaces({ version: "alto", share: "alto" }), "predefinito: in alto");
  const a = infoPlaces({ version: "alto", share: "alto" });
  assert.ok(a.verTop && a.shareTop && !a.longPress && !a.verSettings);
  const m = infoPlaces({ version: "mascotte", share: "impostazioni" });
  assert.ok(m.verInfo && m.verSettings && !m.verTop, "con la pressione lunga resta anche nelle Impostazioni (accessibilità)");
  assert.ok(m.shareSettings && !m.shareInfo && !m.shareTop && m.longPress);
  const no = infoPlaces({ version: "no", share: "no" });
  assert.ok(!Object.values(no).some(Boolean), "«no»: da nessuna parte");
  assert.deepEqual(infoPlaces({ version: "piede" }), infoPlaces({}), "valori sconosciuti → in alto");
  assert.ok(POSTI.includes(CONFIG.version ?? "alto") && POSTI.includes(CONFIG.share ?? "alto"), "CONFIG con valori validi");
});

test("niente piè di pagina e niente dopo la barra in basso", () => {
  assert.doesNotMatch(html, /<footer/, "versione, privacy e note non vanno in un piè di pagina (R07, R11)");
  for (const id of ["ver", "share"]) assert.match(html.slice(html.indexOf("<header"), html.indexOf("</header>")), new RegExp(`id="${id}"`), `#${id} nella barra in alto`);
  for (const id of ["verSet", "shareSet", "legalBtn", "verInfo", "shareInfo"]) assert.match(html, new RegExp(`id="${id}"`));
  // La barra in basso è la <nav> dopo </main> (nel modello non c'è: la si aggiunge per provare la regola).
  // Dopo di lei solo dialoghi, script e avvisi.
  const dopo = h => { const m = h.indexOf("</main>"), i = h.indexOf("<nav", m); if (i < 0) return null;
    return h.slice(h.indexOf("</nav>", i) + 6, h.indexOf("</body>"))
      .replace(/<dialog[\s\S]*?<\/dialog>/g, "").replace(/<script[\s\S]*?<\/script>/g, "").replace(/<div class="toast"[^>]*><\/div>/g, "").trim(); };
  const BARRA = '<nav class="tabbar"><button type="button">A</button></nav>';
  const conBarra = dopo(html) === null ? html.replace("</main>\n", `</main>\n${BARRA}\n`) : html;
  assert.equal(dopo(conBarra), "", "dopo la barra in basso non c'è niente di visibile");
  assert.notEqual(dopo(conBarra.replace("</main>\n", `</main>\n${BARRA}<footer>v</footer>\n`)), "", "il test se ne accorge");
});
