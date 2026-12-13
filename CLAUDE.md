@AGENTS.md

## Solo per Claude Code
- Skill, agenti e comandi del router arrivano dal plugin `app-forge` (attivo da `.claude/settings.json`), con il prefisso `app-forge:`, insieme agli strumenti MCP.
- Gli hook in `.claude/settings.json` lanciano da soli i controlli (`tools/hooks/`): se uno blocca, correggi il problema che riporta, non aggirarlo.
- Prima di dire che un lavoro è finito esegui `npm test` e riporta il risultato.
