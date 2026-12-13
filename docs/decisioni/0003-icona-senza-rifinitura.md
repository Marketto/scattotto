# 0003. Icona senza rifinitura attorno alla sagoma
Stato: accettata
Data: 2026-12-13

## Contesto
R04 di app-forge chiede per l'icona una «rifinitura»: contorno d'inchiostro spesso attorno a tutta la sagoma, ombra a bande a destra, lucido a sinistra. Il proprietario la trova un effetto anni '90 e non la vuole.

## Decisione
In Scattotto l'icona mostra la mascotte com'è disegnata dal kit (contorno normale, volume del disegno), senza filtro di rifinitura né ombra a terra aggiunta: `tools/icons.mjs` passa `inchiostro: null`.
Il «3D» si ottiene nel disegno della mascotte (bande, ombra della testa sul corpo, luce sul bordo), non con effetti attorno alla sagoma.

## Conseguenze
- Vince su R04 per questa app (regola specifica in AGENTS.md). Restano valide le altre parti di R04: proporzioni, centratura, accessorio, gradiente, cerchio sicuro.
- Se `controlla-app` segnala la rifinitura mancante, è voluto.
