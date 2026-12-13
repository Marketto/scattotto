# Mappa del codice

Generata da `node tools/mappa.mjs`: non modificarla a mano. Per risparmiare token: parti da qui,
poi `grep -n` sul file giusto e leggi solo le righe utili. Non leggere `vendor/`, `icons/`,
`fonts/`, `css/icons.css` né le lingue diverse da `it.json` ed `en.json`.

| File | Cosa fa | Esporta |
|---|---|---|
| `index.html` |  |  |
| `sw.js` | R06: cache offline. VERSION viene sostituita da pages.yml con APP_VERSION: nuova versione = nuova cache. |  |
| `manifest.webmanifest` |  |  |
| `js/ads.js` | Pubblicità AdSense facoltativa (skill pubblicita). Spenta se CONFIG.ads.client è vuoto. | `inner`, `size`, `unit`, `allowed`, `showAds` |
| `js/app.js` | Avvio dell'app: lingue, tema, mascotte, consenso, wizard, strumenti. La logica vive in js/logic/. |  |
| `js/attivita.js` | Attività senza data (P5): elenco e foglio «Nuova attività» con l'aiuto alla stima dallo storico personale. | `render`, `setupTasks` |
| `js/background.js` | R17: lavoro in secondo piano (tono muto e riquadro del lettore). | `ios`, `humWav`, `enabled`, `state`, `ask`, `begin`, `update`, `end`, `active` |
| `js/config.js` | Scelte fatte alla creazione dell'app (tools/nuova-app.mjs). Cambiale qui, non sparse nel codice. | `CONFIG` |
| `js/finestra.js` | R22 Finestre dell'app al posto di alert(), confirm() e prompt() del browser: quelli escono con lo stile del | `esito`, `finestra`, `avvisa`, `conferma`, `chiedi` |
| `js/giornata.js` | Oggi (P1 linea del tempo, P2 «adesso e dopo» come seconda vista), proposta della giornata e del mattino (P7), | `APPS`, `todayBlocks`, `render`, `openProposal`, `morningCheck`, `windowFromLink`, `setupToday` |
| `js/i18n.js` | R08: ogni testo visibile passa da t("chiave"). Testi in locales/<sigla>.json, riserva: en. | `LINGUE`, `lang`, `setLang`, `chooseLang`, `t`, `apply`, `preferred` |
| `js/install.js` | R05: pulsante «Installa» quando il browser lo permette; su iPhone/iPad spiega come aggiungere alla Home. | `setupInstall` |
| `js/legal.js` | R14: privacy e condizioni d'uso da accettare al primo avvio e a ogni nuova versione del testo (POLICY_VERSION). | `POLICY_VERSION`, `accepted`, `gate`, `showLegal` |
| `js/lista.js` | R21 Aggiornamenti in pagina: una lista si aggiorna elemento per elemento (per chiave), senza ricostruire | `aggiornaLista`, `focusDopo` |
| `js/logic/backup.js` | R18: esporta e importa i dati da file (copia di sicurezza, passaggio a un altro dispositivo). Logica pura. | `makeBackup`, `readBackup` |
| `js/logic/day.js` | La giornata (logica pura): blocchi fissi (pasti, sonno), bozza delle attività, adesso/dopo, finestre chieste da altre app. | `localDate`, `minuteOf`, `fixedBlocks`, `proposeDay`, `recurringBlocks`, `dayView`, `nowAndNext`, `windowProposal` |
| `js/logic/estimate.js` | Stime dei tempi (logica pura): storico personale, valori tipici, spesa da Mochi Spesa. | `TYPICAL`, `median`, `suggestEstimate`, `countMochiList`, `shoppingMinutes` |
| `js/logic/info.js` | R07: dove si mostrano versione e Condividi (scelta fatta alla creazione, CONFIG.version e CONFIG.share). | `POSTI`, `infoPlaces` |
| `js/logic/planner.js` | Logica pura del pianificatore (niente DOM). Tempi in minuti dalla mezzanotte del giorno pianificato. | `PRIORITY`, `DEFAULT_PREFS`, `breakAfter`, `orderTasks`, `freeIntervals`, `planDay`, `toMinutes`, `toHHMM` |
| `js/logic/recurrence.js` | Ricorrenze con eccezioni (logica pura). Date "AAAA-MM-GG", orari in minuti dalla mezzanotte. | `addDays`, `weekday`, `matches`, `occurrencesOn`, `cancelRange`, `moveOccurrence`, `restoreOccurrence`, `nextOccurrences`, `makeRule` |
| `js/logic/sleep.js` | Sonno (logica pura). Orari in minuti dalla mezzanotte; la sveglia può essere il giorno dopo. | `TARGET`, `WEEK_MIN`, `sleepMinutes`, `sleepWarnings` |
| `js/logic/tasks.js` | Attività senza data (logica pura): aggiungere, togliere, completare con il tempo reale (storico per le stime). | `PRIORITIES`, `CATEGORIES`, `addTask`, `removeTask`, `completeTask` |
| `js/logic/windows.js` | Richieste di finestra da altre app (formato in docs/finestre.md) e proposta di riorganizzazione. Logica pura. | `parseWindowRequest`, `requestFromHash`, `planWindow` |
| `js/mascot-fx.js` | R02: effetti della mascotte (scintille, cuori, coriandoli) in un livello sopra la pagina. Solo transform e opacity; | `burst` |
| `js/mascot-kit.js` | Kit della mascotte (R01): parti kawaii già curate e provate. | `MOODS`, `GROUPS`, `PARTS`, `isColor`, `tint`, `star4`, `rnd`, `COATS`, `coat`, `palette`, `buildMascot` |
| `js/mascot-live.js` | R01–R02: mascotte viva e interattiva. Il disegno si crea una volta: umori e gesti cambiano | `REACT`, `mountMascot` |
| `js/mascot.js` | R01: Rosetta (giaguaro, stile cel), scelta nella pagina di proposte del 13/12/2026 (docs/proposte/2026-12-13-mascotte-v2). UNICA fonte della mascotte: la usano la pagina (js/mascot-live.js), tools/icons.mjs, | `COLORS`, `SPEC`, `mascotSVG` |
| `js/music.js` | R16: musica di sottofondo a tema (facoltativa, CONFIG.music). Spenta finché l'utente non la accende; | `wanted`, `playing`, `GAIN`, `note`, `STEP`, `FILE_VOLUME`, `setMusic` |
| `js/ricorrenze.js` | Ricorrenze (P1 v2): per ogni regola l'elenco dei prossimi giorni, righe grandi; un tocco per annullare, spostare o ripristinare. | `render`, `setupRec` |
| `js/share.js` | R07: pulsante Condividi con icona standard. Condivisione di sistema, altrimenti copia il link. | `share` |
| `js/store.js` | Dati solo sul dispositivo (localStorage). Forma: vedi EMPTY; i campi mancanti si completano al caricamento. | `EMPTY`, `normalize`, `load`, `save` |
| `js/swipe.js` | Riga che scorre di lato e scopre il cestino (proposta del mattino, P7). Il cestino si conferma con un tocco. | `swipeRow` |
| `js/tastiera.js` | R21 Tastiera del telefono: si apre solo quando l'utente tocca un campo e si chiude a fine azione. | `scrivibile`, `touch`, `chiudiTastiera`, `focusDialogo` |
| `js/theme.js` | R10: temi auto (segue il sistema), chiaro, scuro, alto contrasto, daltonici. | `THEMES`, `systemTheme`, `getTheme`, `setTheme` |
| `js/tour.js` | R13: wizard. Al primo avvio tutti i passi, dopo un aggiornamento solo quelli nuovi (v = versione di arrivo). | `STEPS`, `cmp`, `pick`, `place`, `topBars`, `seen`, `markSeen`, `runTour` |
| `js/ui.js` | Piccoli aiuti di interfaccia condivisi. | `toast`, `esc`, `reducedMotion` |
| `js/update.js` | R06: aggiornamenti automatici. Controlla al rientro nell'app e ogni ora; la nuova versione si attiva da sola | `setupUpdates` |
| `js/usage.js` | R15: statistiche d'uso anonime con GoatCounter (senza cookie, nessun identificativo). | `available`, `consent`, `enabled`, `setConsent`, `track` |
| `js/version.js` | Unica fonte della versione. pages.yml la copia nel nome della cache del service worker. | `APP_VERSION` |
| `js/work.js` | R17: lavoro in background. Le elaborazioni pesanti girano in un Web Worker (l'interfaccia non si blocca) e, | `runInWorker`, `busy` |
| `tools/audio-check.mjs` | R16: volume di musica ed effetti misurato (LUFS) e uniforme tra le app. Serve Chrome (Playwright). |  |
| `tools/build-font.mjs` | Font di icone "app-icons" da tools/icons/icons.mjs (tratti → contorni pieni con potrace). |  |
| `tools/colors.mjs` | Colori: contrasto WCAG e sfondo dell'icona che esalta la mascotte (R04). Funzioni pure, testate. | `hex2rgb`, `contrast`, `rgb2hsl`, `hsl2hex`, `iconBackground`, `iconGradient` |
| `tools/commit-policy.mjs` | R20, regola sulle firme dei commit (scelta alla creazione: tools/commit-policy.json; senza file nessun controllo). | `NOREPLY`, `checkCommit`, `readPolicy` |
| `tools/docs-check.mjs` | I percorsi scritti tra apici inversi nei documenti per gli agenti devono esistere (file spostati o rinominati). | `candidates`, `commands`, `checkDocs` |
| `tools/hooks/after-edit.mjs` | Hook di Claude Code (PostToolUse su Edit/Write): dopo una modifica parte il controllo giusto, nella cartella |  |
| `tools/hooks/before-commit.mjs` | Hook di Claude Code (PreToolUse su Bash): prima di git commit o git push controlla i dati sensibili | `words`, `gitCalls`, `commitInfo` |
| `tools/i18n-check.mjs` | R08: ogni lingua in locales/ ha le stesse chiavi e gli stessi segnaposto {…} di en.json. |  |
| `tools/i18n-merge.mjs` | R08: testi in tutte le lingue con UNA patch, senza aprire 42 file. | `mergeLang` |
| `tools/icona-app.mjs` | R04 Icona dell'app, con proporzioni misurate su un'icona riuscita (2026-12-07) e le scelte del | `ICONA`, `CERCHIO`, `adatta`, `nelCerchio`, `rifinitura`, `iconaSVG`, `togliEffetti`, `copre`, `diLato` |
| `tools/icons.mjs` | R04: icone dell'app dalla mascotte (js/mascot.js), con le proporzioni misurate di tools/icona-app.mjs: |  |
| `tools/icons/icons.mjs` | Icone dell'interfaccia: SVG 24×24 a tratti tondi (stile morbido, kawaii). Simboli standard e riconoscibili. | `ICONS` |
| `tools/legal-check.mjs` | R14: ogni lingua dell'app ha privacy e condizioni con la stessa struttura dell'inglese, lo scarico di |  |
| `tools/loudness.mjs` | Volume percepito (LUFS integrato, ITU-R BS.1770-4: filtro K e soglie) e picco di un segnale. Funzioni pure, testate. | `lufs`, `peakDb`, `TARGET` |
| `tools/mappa.mjs` | docs/MAPPA.md: file → cosa fa → funzioni esportate. Serve agli agenti per leggere solo ciò che serve | `describe`, `buildMap` |
| `tools/mascotte-anteprima.mjs` | R00/R01: anteprima della mascotte per la pagina di proposte: 240, 96 e 48 px (anche la mini), su chiaro e su scuro, | `sheet` |
| `tools/mascotte-check.mjs` | R01: controllo automatico della mascotte (kit della mascotte). Errori = cose che rompono animazioni, stati o leggibilità. | `checkMascot` |
| `tools/privacy-check.mjs` | Blocca commit e pubblicazione se nei file finiscono dati sensibili (R20). Identico in app-forge e nel modello. | `MAX_BYTES`, `RULES`, `norm`, `hash`, `scanText` |
| `tools/test-reporter.mjs` | Reporter compatto per node --test: costa pochi token agli agenti che leggono l'output di npm test. |  |
| `tools/ui-audit.mjs` | R09–R11: controllo dell'interfaccia con Playwright + axe-core (WCAG 2.2 AA). |  |
| `tools/ui-geometria.mjs` | Geometria del controllo del wizard (tools/ui-audit.mjs): funzioni pure, provate in tests/ui-geometria.test.mjs. | `scarto`, `bersaglio`, `eBarraInBasso`, `problemiBarra` |
| `tools/verifica.mjs` | Skill verifica: tutti i controlli automatici in fila, senza fermarsi al primo errore, con una riga per controllo. | `STEPS`, `esito` |
| `tools/versione.mjs` | R06, R13, R14: nuova versione in un colpo solo, senza dimenticare nessun posto (skill rilascio). | `next`, `changelog`, `addStep` |
| `tests/ads.test.mjs` | js/ads.js (skill pubblicita): codice AdSense standard a misura fissa, niente impressioni da bot o in locale. |  |
| `tests/background.test.mjs` |  |  |
| `tests/backup.test.mjs` |  |  |
| `tests/colors.test.mjs` |  |  |
| `tests/day-tasks.test.mjs` | nessuna attività dentro la finestra |  |
| `tests/estimate-sleep-windows.test.mjs` |  |  |
| `tests/finestra.test.mjs` | R22: finestre dell'app al posto di alert/confirm/prompt; esito della finestra e nessun alert nel modello. |  |
| `tests/i18n.test.mjs` |  |  |
| `tests/icona-app.test.mjs` | R04: proporzioni dell'icona (tools/icona-app.mjs). |  |
| `tests/info.test.mjs` | R07 e R11: versione e Condividi dove li ha scelti il proprietario; niente sotto la barra in basso. |  |
| `tests/lista.test.mjs` | R21: aggiornaLista riusa i nodi esistenti (niente lista ricostruita) e mette i nuovi al posto giusto. |  |
| `tests/loudness.test.mjs` |  |  |
| `tests/mascot.test.mjs` | ogni rosetta = un centro + 5 macchie; il ghepardo ha solo macchie piene |  |
| `tests/planner.test.mjs` | a (alta, 50 min): 8:00–8:50 + pausa 10; c e b dopo la riunione |  |
| `tests/recurrence.test.mjs` | Oracolo (R19): giorno della settimana contando i giorni da una domenica nota, invece che con Date. |  |
| `tests/sw.test.mjs` | R06: la cache offline elenca solo file che esistono (altrimenti l'installazione del service worker fallisce |  |
| `tests/tastiera.test.mjs` | R21: tastiera solo quando serve. |  |
| `tests/tour.test.mjs` | Al primo avvio della versione attuale compaiono tutti i passi veri. |  |
| `tests/ui-geometria.test.mjs` | Controllo del wizard (tools/ui-audit.mjs): quale elemento circonda il riquadro e di quanto è sfalsato. |  |
| `tests/verifica.test.mjs` | tools/verifica.mjs (skill verifica): ogni controllo è ok, fallito o non eseguito, mai «ok» per sbaglio. |  |
| `tests/version.test.mjs` | La versione è scritta in più posti: devono coincidere, altrimenti i telefoni non ricevono l'aggiornamento (R06). |  |
| `tests/versione.test.mjs` | tools/versione.mjs (skill rilascio) e coerenza del wizard con la versione (R06, R13). |  |
