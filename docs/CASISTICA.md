# Casistica dei problemi già risolti

Si legge **prima** di indagare (skill `indaga-bug`, `dottore-app`), insieme a quella comune di app-forge (https://github.com/Marketto/app-forge/blob/main/docs/CASISTICA.md); si aggiorna **dopo** ogni correzione che può ripetersi.

| Sintomo | Causa | Rimedio | Dove |
|---|---|---|---|
| `ui-audit` segnala «sovrapposti» tra contenuto e schede in basso | Le schede sono `sticky`: il contenuto ci scorre sotto, non è una sovrapposizione vera | I controlli coperti da una barra fissa vengono segnati (`data-covered`) e saltati da layout e axe | `tools/ui-audit.mjs` › `covered` |
| Wizard «riquadro sfalsato» su un elemento largo quanto lo schermo | Il riquadro resta a 6 px dai bordi, l'elemento li tocca | Puntare un elemento interno o dare margine laterale alla barra | `js/tour.js`, `.tabs` |
