---
name: calendari
description: Collegare, leggere e scrivere calendari (Google, Microsoft 365, iCloud CalDAV, file e link .ics). Usala per «non vede i miei impegni», «aggiungi Outlook», «scrivi nel calendario».
---
# Calendari

Requisiti: `docs/REQUISITI.md` › CAL. Decisione: `docs/decisioni/0001-pwa-ora-guscio-dopo.md`.

1. **Verifica prima**: scope, limiti, CORS e etichette dei pulsanti si leggono nella documentazione ufficiale o si provano; mai a memoria. Cosa non si è potuto provare si scrive come «non verificato».
2. **Permessi minimi**: Google `calendar.events.readonly` per leggere, `calendar.events` solo se l'utente vuole scrivere (scope sensibili: per altri utenti serve la verifica Google); Microsoft Graph `Calendars.Read` / `Calendars.ReadWrite`, flusso PKCE senza secret.
3. Token e chiavi solo sul dispositivo; ID client e chiavi pubbliche dalle variabili del repo al deploy (come Kapibo), mai nel sorgente.
4. iCloud (CalDAV) e link `.ics` di altri siti: solo tramite il ponte Cloudflare dell'utente (vedi Mochi Spesa, `porta-funzione`); senza ponte, import da file.
5. Scrivere nel calendario solo dopo conferma esplicita (R-CAL-02); ogni evento scritto porta un'etichetta che permette di ritrovarlo e toglierlo.
6. Ogni servizio nuovo va nella privacy e nelle condizioni (skill `legale`, poi `verifica-testi`).
