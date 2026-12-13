# Richiesta di finestra — formato v1

Serve ad altre app (es. Lunibù) per chiedere a Scattotto un blocco di tempo. Decisione: `docs/decisioni/0002-finestre-da-altre-app.md`.
Implementazione di riferimento: `parseWindowRequest()` in `js/logic/windows.js`, con test.

## Richiesta

```json
{ "v": 1, "id": "lunibu-1734070000000", "from": "lunibu",
  "start": "2026-12-13T09:30:00+01:00", "minutes": 120, "reason": "Cura dei figli" }
```

| Campo | Tipo | Regole |
|---|---|---|
| `v` | intero | `1` |
| `id` | stringa ≤ 80 | unico per mittente; serve a non proporre due volte la stessa richiesta |
| `from` | stringa ≤ 40 | id dell'app mittente; Scattotto accetta solo mittenti abilitati in Impostazioni |
| `start` | data ISO 8601 con fuso | `"now"` = adesso |
| `minutes` | intero 5–1440 | durata |
| `reason` | stringa ≤ 60 | motivo breve e generico. **Vietati dati sanitari, nomi, valori misurati** |

Campi in più: rifiutati (Scattotto non salva nulla che non sia in tabella).

## Canali
1. **Link**: `https://marketto.github.io/scattotto/#finestra=<JSON codificato base64url>`.
2. **Casella**: file `scattotto-casella.json` = `{ "v": 1, "requests": [ … ] }` nel cloud dell'utente. Il mittente aggiunge, Scattotto toglie quelle gestite.

## Cosa fa Scattotto
Mostra la finestra proposta e l'elenco di cosa spostare o posticipare (`planWindow()`); nulla cambia senza conferma.
