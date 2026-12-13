---
name: pianificatore
description: Cambiare il motore della giornata (riempimento, pause, ricorrenze, stime, sonno). Usala per «organizza diversamente», «le pause», «la stima è sbagliata».
---
# Motore della giornata

File: `js/logic/planner.js` (riempimento e pause), `recurrence.js` (ricorrenze ed eccezioni), `estimate.js` (stime e spesa), `sleep.js` (avvisi sonno). Requisiti: `docs/REQUISITI.md` › PIA, RIC, ATT, SPE, SAL.

1. Trova o scrivi il requisito (`R-PIA-nn`…) prima del codice.
2. Solo logica pura in `js/logic/`: niente DOM, niente rete, niente `Date.now()` nascosto (il tempo entra come parametro).
3. Ogni regola nuova ha un test in `tests/` **e** resta coperta dall'oracolo (R19): `planner.test.mjs` confronta `planDay` con la simulazione minuto per minuto; se cambi la regola, cambia anche l'oracolo nello stesso modo, scritto in modo diverso.
4. Tempi sempre in minuti dalla mezzanotte, date `AAAA-MM-GG`; la pianificazione è una **bozza**: nulla va nei calendari senza conferma (R-PIA-04).
5. `node --test tests/planner.test.mjs tests/recurrence.test.mjs tests/estimate-sleep-windows.test.mjs`, poi `npm test`.
