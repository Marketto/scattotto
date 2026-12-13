# Da fare prima della prima pubblicazione

`pages.yml` non pubblica finché i punti segnati con 🔒 non sono fatti.

- [x] Mascotte Rosetta (giaguaro, stile cel) scelta nelle proposte del 13/12; icone rigenerate (R01, R04).
- [x] Requisiti in `docs/REQUISITI.md`; logica pura del motore con oracolo (`js/logic/`).
- [x] Oggi (due viste), Attività con aiuto alla stima, proposta del mattino con swipe, finestra da Lunibù, palette (proposte 2026-12-13-schermate).
- [x] Ricorrenze: elenco dei prossimi giorni (proposte v2, P1), annulla più giorni, sposta, ripristina.
- [ ] Traduzioni delle schermate nuove in 40 lingue (skill `traduzioni`): bloccano il deploy.
- [ ] Calendari: Google (ID client da variabile del repo), Microsoft 365, file .ics; iCloud e link .ics col ponte (skill `calendari`).
- [ ] Finestre: link `#finestra=` e casella sul cloud; provare se con `drive.file` la casella scritta da Lunibù è leggibile (decisione 0002).
- [ ] Lunibù: pulsante/invio della finestra «Cura dei figli» (nel repo di Lunibù, solo se l'utente la collega).
- [ ] Mochi Spesa: lettura della lista da Dropbox (sola lettura).
- [ ] Proposta del mattino: prima apertura e Periodic Background Sync su Android.
- [ ] 🔒 Adattare privacy e condizioni a quello che fa l'app: `locales/legal/*.json`, togliere le parti tra [parentesi] (R14).
- [ ] 🔒 Portare testi e testi legali a tutte le 42 lingue (skill `traduzioni`, R08).
- [ ] Aggiornare i passi del wizard in `js/tour.js` per le schermate vere (R13).
- [ ] Statistiche anonime: creare il sito su goatcounter.com e mettere il codice in `js/config.js` (R15).
- [ ] `npm run check` verde: lingue, legali, interfaccia in tutti i temi e larghezze (R08–R11).
- [ ] Salvataggio cloud (dropbox, gdrive): porta una sync già fatta (`js/sync/`, vedi il profilo) con la skill porta-funzione e citala nella privacy (R18, R14). Chiedi al proprietario se vuole l'icona per registrare l'app presso il servizio (skill icona-cloud): si fa solo se la vuole.
