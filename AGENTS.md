# Scattotto — guida per agenti (Claude, Codex, Cursor, Copilot, Gemini…)

Planner delle giornate: calendari, attività con priorità e stime, ricorrenze, pause, sonno e pasti, finestre chieste da altre app.
PWA statica, senza build e senza server, pubblicata su GitHub Pages da `main`. Mascotte: **Rosetta** (giaguaro, stile cel).
Lingua di lavoro: italiano semplice. Tono conciso. Identificatori del codice in inglese.
Creata con [app-forge](https://github.com/Marketto/app-forge).

## Regole
**Verifica, non indovinare**: prima si controlla (codice, test, browser), altrimenti si dice «non verificato» e si chiede il dato. **Solo lettura** se la richiesta lo dice.
**Finestre**: avvisi, conferme e domande solo con le finestre dell'app (`avvisa`, `conferma`, `chiedi` di `js/finestra.js`), mai `alert`/`confirm`/`prompt` del browser (R22).
**Pulizia**: file temporanei, report, schermate e copie di prova li cancella a fine attività chi li ha creati, quando non servono più; restano solo gli archivi voluti (`docs/proposte/`).
**Per risparmiare token**: parti da `docs/MAPPA.md`, poi `grep -n`, poi leggi solo le righe utili; mai file interi né `vendor/`, `icons/`, lingue diverse da it/en.
**Regole comuni R00–R22: skill `regole-app` del plugin app-forge — leggile prima di ogni modifica.** Le regole scritte qui sotto vincono su quelle comuni.
Specifiche di quest'app:
1. Scelte fatte alla creazione (mascotte, musica, cloud, statistiche, pubblicità) in `js/config.js`: cambiale lì.
2. Prima i requisiti (`docs/REQUISITI.md`), poi il codice. Lavoro in sospeso in `docs/TODO.md`.
   Modifiche dell'interfaccia e funzioni nuove: prima la pagina di proposte da scegliere (skill `proposte`, archivio in `docs/proposte/`).
   **R00**: palette, varianti di interfaccia, mascotte, icone e stili si propongono sempre con quella pagina, mai solo a parole.
3. Consegna = `npm run verifica` verde (test, lingue, legali, interfaccia, audio), commit e push su `main` (skill `rilascio`). Gli hook controllano da soli lingue, legali, documenti, dati sensibili e firme dei commit (`tools/hooks/`, `.githooks/`).
4. **Icona senza rifinitura** (decisione 0003): niente contorno spesso né ombra attorno alla sagoma, vince su R04. Il volume sta nel disegno della mascotte.
5. Memoria del lavoro: scelte durature in `docs/decisioni/`, problemi risolti in `docs/CASISTICA.md` (leggila prima di indagare), fatto e perché in `docs/COMPLETATE.md`, licenze di ciò che viene da altri in `docs/LICENZE.md`.

## Router
| Se la richiesta parla di… | Skill | Agente | Modello · effort |
|---|---|---|---|
| motore della giornata: riempimento, pause, ricorrenze, stime, sonno | `pianificatore` | — | sonnet · medium |
| calendari: Google, Microsoft, iCloud, .ics | `calendari` | `architetto` per un servizio nuovo | sonnet · medium |
| Lunibù, finestre richieste, Mochi Spesa, altre app | `app-collegate` | — | sonnet · medium |
| dati, architettura, sicurezza, funzione complessa | — | `architetto` | opus · high |
| interfaccia, funzione nuova, qualsiasi alternativa grafica | `proposte` | `architetto` / `ui-kawaii` + `revisore` | opus · high |
| realizzare mascotte e icone scelte; verificarle | `mascotte-e-icone`, `verifica-mascotte` | `ui-kawaii` | sonnet · medium |
| testi, lingue | `traduzioni` (patch unica) | `traduttore` | sonnet · low |
| bug, «non funziona», errore | `indaga-bug` | — | sonnet · medium |
| schermata con un problema, «quel pulsante lì» | `dottore-app`, `segna-punto` | `ui-kawaii` se è grafica | sonnet · medium |
| privacy, condizioni, norme dei paesi | `legale`, `verifica-testi` | `verificatore-testi` | opus · high |
| «funziona?», prima del commit | `verifica` | `collaudatore` | haiku · low |
| versione, pubblicazione | `rilascio` | `rilascio` | haiku · low |
| revisione completa | `revisione` | `revisore` + `revisore-correttezza` in parallelo | opus · high |
| richiesta ambigua | — | `router` | haiku · low |

Skill, agenti e comandi (`/app-forge:funzione`, `/app-forge:verifica`…) arrivano dal plugin app-forge, attivo da `.claude/settings.json`; skill proprie dell'app in `.claude/skills/`. Agenti diversi da Claude Code: leggi `https://raw.githubusercontent.com/Marketto/app-forge/main/.claude/skills/<nome>/SKILL.md` (agenti: `.claude/agents/<nome>.md`) e seguilo, ignorando `model`/`effort`.
Una riga o un controllo noto: fallo direttamente.

## Mappa
File → cosa fa → funzioni: `docs/MAPPA.md` (generata da `npm run mappa`). Da sapere prima:
```
js/config.js           scelte fatte alla creazione (mascotte, musica, cloud, statistiche, pubblicità)
js/logic/              logica pura e testata (planner, recurrence, estimate, sleep, windows); interfaccia nel resto di js/
docs/finestre.md       formato delle richieste di finestra da altre app (nessun dato sensibile)
js/mascot.js           mascotte: scheda e fonte unica (kit in js/mascot-kit.js, vita in js/mascot-live.js)
locales/, locales/legal/   testi e testi legali, 42 lingue
css/icons.css, icons/, docs/MAPPA.md   GENERATI: non toccare a mano
docs/                  REQUISITI, TODO, CASISTICA, COMPLETATE, LICENZE, decisioni/, proposte/
```

## Comandi
```bash
npm test          # logica, versione, lingue, legali, privacy, documenti, mappa aggiornata, mascotte
npm run verifica  # tutti i controlli in fila, una riga ciascuno, senza fermarsi al primo errore (skill verifica)
npm run check     # 42 lingue, legali adattati, UI in 5 larghezze × 4 temi (axe), volume dell'audio
npm run serve     # http://localhost:8000
npm run icons     # icone dalla mascotte          npm run font   # font di icone
npm run mappa     # docs/MAPPA.md                 npm run audio  # volume di musica ed effetti (LUFS)
npm run versione -- minor --note "…" [--passo id=#sel]   # nuova versione in tutti i posti (skill rilascio)
npm run mascotte  # foglio della mascotte a 240, 96 e 48 px, chiaro e scuro (per la pagina di proposte)
```
