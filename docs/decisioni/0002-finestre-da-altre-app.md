# 0002. Finestre di tempo richieste da altre app
Stato: accettata
Data: 2026-12-13

## Contesto
Quando Lunibù registra una febbre, il proprietario vuole che Scattotto proponga subito una finestra per occuparsi dei figli e sposti il resto.
La temperatura di un bambino è un dato sanitario (art. 9 GDPR): il proprietario ha deciso che **a Scattotto non arriva nessun dato sensibile**.

## Decisione
Protocollo generico «richiesta di finestra» (`docs/finestre.md`): solo inizio, durata, motivo (testo breve scelto dall'app mittente, es. «Cura dei figli»), mittente e un id.
È l'app mittente, se l'utente l'ha collegata di proposito, a decidere quando inviarla. Due canali:
1. **Link**: `…/scattotto/#finestra=<JSON in base64url>` apre Scattotto con la proposta.
2. **Casella**: file `scattotto-casella.json` nel cloud dell'utente (Dropbox `/Apps/Scattotto/` o Google Drive), letto all'apertura e in background dove possibile.

## Conseguenze
- Lunibù va modificata (nel suo repo) per inviare la richiesta; Scattotto non legge mai i dati di Lunibù.
- Con Google Drive e scope `drive.file` un file scritto da un'altra app è visibile solo se le due app usano lo stesso progetto Google Cloud: **non verificato**, da provare prima di scegliere Drive per la casella.
- Lo stesso protocollo serve a qualsiasi altra app futura.
