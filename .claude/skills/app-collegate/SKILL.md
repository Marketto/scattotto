---
name: app-collegate
description: Scambi con le altre app del proprietario: finestre richieste (Lunibù) e lista di Mochi Spesa. Usala per «la febbre su Lunibù», «stima della spesa», «nuova app che chiede tempo».
---
# App collegate

## Finestre richieste da altre app
- Fonte unica del formato: `docs/finestre.md`; decisione `docs/decisioni/0002-finestre-da-altre-app.md`; codice `js/logic/windows.js`.
- **Mai dati sensibili**: solo inizio, durata, motivo, mittente, id. Un campo in più fa rifiutare la richiesta (test `campi-in-piu`): non allentarlo.
- Il mittente decide quando inviare; Scattotto propone e chiede conferma (R-FIN-03). Mittenti solo da Impostazioni (R-FIN-04).
- Cambi al formato: nuova versione `v`, vecchia ancora accettata, test per entrambe, poi la modifica nell'app mittente (es. repo `Marketto/Lunibu`) con la sua procedura.

## Mochi Spesa
- Formato: «Mochi Sync Format v1» (`docs/sync-format.md` nel repo `Marketto/mochi-spesa`). Scattotto **legge soltanto** (`countMochiList`), non riscrive mai il file.
- Stima con `shoppingMinutes`; lista illeggibile o vuota → chiedere la durata all'utente (R-SPE-02).
