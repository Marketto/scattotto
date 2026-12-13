# 0001. PWA ora, guscio nativo dopo
Stato: accettata
Data: 2026-12-13

## Contesto
Le altre app del proprietario sono PWA su GitHub Pages. Il planner deve leggere e scrivere calendari e proporre la giornata al mattino.
Verificato il 13/12/2026:
- Google Calendar ha un'API REST usabile dal browser con Google Identity Services; gli scope per leggere o scrivere eventi (`calendar.events`, `calendar.events.readonly`) sono **sensibili**: per altri utenti serve la verifica dell'app presso Google, il proprietario può usarli come utente di prova.
- Periodic Background Sync funziona solo su Chrome/Edge/Samsung Internet con l'app installata; **non** su Safari/iOS né Firefox (caniuse).
- iCloud (CalDAV) e i link `.ics` di altri siti non si leggono direttamente dal browser (CORS): serve un ponte (non verificato su iCloud dal vivo).

## Decisione
PWA statica senza build (modello app-forge). Proposta del mattino alla prima apertura; su Android installata anche con Periodic Background Sync.
Un guscio nativo (Capacitor) si valuta dopo, solo per: calendari del telefono (iCloud, Exchange già configurati) e notifiche locali puntuali.

## Conseguenze
- Stesso stack, stesso deploy e stesse regole delle altre app.
- Su iPhone la proposta del mattino arriva solo aprendo l'app.
- iCloud e link `.ics` esterni richiedono il ponte Cloudflare dell'utente (come Mochi Spesa).
