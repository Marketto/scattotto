# Requisiti di Scattotto

Ogni richiesta diventa prima una voce qui (`R-AREA-nn`), poi codice. Tra parentesi la regola comune di app-forge.
Scopo: rendere le giornate più produttive senza rinunciare a sonno, pasti e pause.

## CAL — Calendari
- R-CAL-01 Importa gli impegni da Google Calendar, Outlook / Microsoft 365, iCloud (CalDAV) e da file o link `.ics`. Gli impegni importati sono «occupati» per il pianificatore.
- R-CAL-02 Scrive nel calendario scelto gli impegni creati o confermati in Scattotto (attività pianificate, finestre richieste da altre app), solo dopo conferma.
- R-CAL-03 Collegamento di un calendario con i permessi minimi del servizio; si scollega da Impostazioni e i token restano solo sul dispositivo.
- R-CAL-04 iCloud e i link `.ics` di altri siti passano da un ponte Cloudflare facoltativo (il browser non li legge direttamente). Senza ponte: import da file.

## ATT — Attività senza data
- R-ATT-01 Attività con titolo, priorità (alta, media, bassa), stima in minuti, scadenza facoltativa, categoria facoltativa.
- R-ATT-02 Aiuto alla stima: proposta basata sullo storico personale della stessa categoria (tempo reale / tempo stimato); senza storico, valori tipici per categoria. La proposta si accetta o si cambia.
- R-ATT-03 A fine attività si segna il tempo reale (anche con un tocco «come previsto»): alimenta lo storico.

## RIC — Attività ricorrenti
- R-RIC-01 Ricorrenze giornaliere, settimanali (giorni scelti) e mensili, con orario e durata (es. lavoro, accompagnare i figli a scuola).
- R-RIC-02 Si possono annullare una o più occorrenze (un giorno, un intervallo: malattia, ferie) o spostarne l'orario (visita medica), senza toccare la regola.
- R-RIC-04 Ogni ricorrenza mostra l'elenco dei prossimi giorni, una riga grande per giorno (≥ 56 px) con orario ed etichetta «annullata» o «spostata»; un tocco apre annulla / sposta / ripristina (proposte 2026-12-13-ricorrenze-v2, P1).
- R-RIC-05 Le ricorrenze occupano il tempo nella giornata; in una finestra chiesta da un'altra app si può annullare la ricorrenza per quel giorno (casella non spuntata di base).
- R-RIC-03 Le ricorrenze possono venire da un calendario collegato: in quel caso le eccezioni si scrivono anche lì, dopo conferma.

## PIA — Pianificatore
- R-PIA-01 Pulsante «Organizza la giornata»: riempie le ore libere con le attività, in ordine di priorità e scadenza, rispettando impegni, sonno e pasti.
- R-PIA-02 Pause brevi automatiche tra le attività: 5 min dopo 25 min di lavoro, 10 dopo 50, 15 dopo 90 di fila (valori modificabili).
- R-PIA-03 Proposta automatica al mattino (facoltativa): alla prima apertura dopo la sveglia; su Android con app installata anche in background (Periodic Background Sync), su iPhone solo all'apertura.
- R-PIA-04 La proposta è una bozza: si accetta tutta o si tolgono voci scorrendole verso sinistra e toccando il cestino che compare (da tastiera: Canc); nulla finisce nel calendario senza conferma.
- R-PIA-05 Se un'attività non entra oggi lo dice e propone il primo giorno utile.
- R-PIA-06 «Oggi» ha due viste con un interruttore: «Giornata» (linea del tempo ora per ora con impegni, attività, pause, pasti e sonno) e «Adesso» (attività in corso con il tempo che manca e «Fatto», poi le prossime). La scelta si ricorda.

## FIN — Finestre richieste da altre app
- R-FIN-01 Un'altra app (prima di tutte Lunibù, solo se l'utente la collega di proposito) può chiedere una finestra di tempo con **inizio, durata e motivo**. Nessun altro dato: niente nomi, valori o dati sanitari (formato in `docs/finestre.md`).
- R-FIN-02 Due canali: link che apre Scattotto con la richiesta, e «casella» sul cloud dell'utente (Dropbox o Google Drive) letta all'apertura o in background.
- R-FIN-03 Ricevuta una richiesta, propone subito la finestra e dice chiaramente cosa **rimanda** e a che ora (o a domani), con una casella per voce; «Tieni libero e rimanda» conferma.
- R-FIN-04 Le app mittenti ammesse si scelgono in Impostazioni; richieste da mittenti sconosciuti si ignorano.

## SPE — Spesa con Mochi Spesa
- R-SPE-01 Legge la lista di Mochi Spesa (Mochi Sync Format v1, Dropbox) senza modificarla.
- R-SPE-02 L'attività «Spesa» ha una stima automatica da numero di articoli da comprare e reparti diversi, più il tragitto (impostabile); se la lista non è leggibile chiede la durata.

## SAL — Sonno, pasti, riposo
- R-SAL-01 Orari di sonno e pasti con valori predefiniti modificabili; il pianificatore non ci mette mai attività.
- R-SAL-02 Avviso gentile se il sonno previsto è sotto l'obiettivo (predefinito 7 h 30 min) o se la media degli ultimi 7 giorni è sotto 7 h. Nessun consiglio medico.

## DAT — Dati e salvataggio
- R-DAT-01 Dati sul dispositivo (IndexedDB), esporta e importa da file (R18).
- R-DAT-02 Sync facoltativa su Dropbox e/o Google Drive, solo file dell'app (R18).
- R-DAT-03 Nessun server dell'autore; il ponte Cloudflare è dell'utente e facoltativo (R20).

## PRI — Privacy
- R-PRI-01 Nessuna chiamata di rete con dati dell'utente se non verso i servizi che l'utente collega (calendari, cloud) e il suo ponte.
- R-PRI-02 Statistiche anonime solo con consenso, spente finché non c'è il codice (R15).

## APP — Installazione e piattaforma
- R-APP-01 PWA installabile, funziona offline dopo il primo caricamento (R05, R06).
- R-APP-02 Si aggiorna da sola quando esce una nuova versione (R06).
- R-APP-03 Guscio nativo (Capacitor) solo in un secondo momento, per calendari del telefono e notifiche puntuali (decisione 0001).

## UI
- R-UI-01 Massimo 5 schede in basso: Oggi, Attività, Ricorrenze; Calendari quando sarà pronta. Impostazioni dall'ingranaggio in alto (R12).
- R-UI-04 Palette «terracotta e menta» (proposte 2026-12-13-schermate, P4 B).
- R-UI-02 Temi chiaro, scuro, alto contrasto, daltonici; bersagli ≥ 44 px; «riduci movimento» (R09, R10).
- R-UI-03 La mascotte Rosetta (giaguaro) commenta progressi, pause e imprevisti con frasi brevi e mai giudicanti (R01, R02).

## I18N
- R-I18N-01 Ogni testo visibile è tradotto in tutte le 42 lingue di `locales/` (R08).
