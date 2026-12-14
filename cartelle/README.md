# Cartelle della Tombola di Matematica

Script per creare le cartelle da stampare, nello stesso stile del PDF
`cartelle_tombola_DMI_super.pdf` (testata con lampadine, titolo dorato,
caselle sfumate, stelle nelle caselle vuote, colori a rotazione).

## Dal sito: tab «Cartelle»

Lo stesso generatore (riscritto in TypeScript in `src/lib/cartelle/`) è sul
sito, nella tab **Cartelle** (`/cartelle`); gira tutto nel browser, in un web
worker, senza server.

- **Crea cartelle**: numero di cartelle, seme casuale o scelto a mano, cura
  nel mescolare, titolo e parametri di stampa (formato, cartelle per pagina o
  larghezza, margine, spazio). Si scaricano il PDF e il JSON.
- **Aggiungi a cartelle già create**: si carica il JSON (o si usano le
  cartelle della partita) e si creano altre cartelle che continuano la
  numerazione e le serie e sono ottimizzate anche contro le vecchie, che non
  cambiano. Si scaricano il JSON con tutte le cartelle, il PDF di vecchie +
  nuove e il PDF delle sole nuove.
- **Partita**: si carica il JSON, si indica quali cartelle stanno davvero
  giocando (tutte, le prime N, oppure un elenco come `1-50, 61-80`) e quanti
  ambi, terni, quaterne, cinquine e tombole assegnare (0 = non in palio).
  Le vincite si cercano solo fra le cartelle in gioco: quelle stampate ma non
  vendute non vengono segnalate e non tolgono premi. Durante l'estrazione il
  sito mostra un avviso a ogni vincita e il pannello «🏆» con i premi
  assegnati. Cartelle, scelta e premi restano salvati nel browser.

  Ambo, terno, quaterna e cinquina si fanno solo con numeri estratti
  consecutivi nella stessa riga, non separati da numeri non ancora estratti
  (le caselle vuote non contano): in `3 12 23 · · 50 · · 80` con 3 e 50
  estratti non c'è ambo, con 50 e 80 sì. Se un numero unisce due sequenze
  (es. da 2 a 4 numeri) si concorre solo al premio più alto ancora
  disponibile fra quelli raggiunti (la quaterna, o il terno se la quaterna è
  già stata assegnata); i premi saltati restano vincibili dopo con un'altra riga.
  La tombola la vince solo la cartella completa, e il numero che la completa
  dà solo la tombola anche se chiude una riga (la cinquina resta in palio);
  se la tombola è già assegnata vale invece il premio di riga.

  Vincite contemporanee: se più cartelle fanno lo stesso premio con lo stesso
  numero vincono tutte (ex aequo), anche oltre il massimo; lo stesso numero può
  dare premi diversi a cartelle diverse (es. terno a una, ambo a un'altra).
  L'avviso
  le mostra raggruppate per premio; di default una cartella vince ogni premio
  una volta sola.

  Annuncio: per evitare spoiler la vincita non compare subito dopo
  l'estrazione, ma quando si preme ESTRAI per il numero successivo: prima si
  vede l'avviso e solo dopo «Avanti» esce il nuovo numero. Il pannello «🏆»
  mostra solo i premi già annunciati e ha «Controlla ora» per vedere subito le
  vincite in sospeso (a fine partita l'avviso compare da solo). La scheda
  Cartelle mostra invece sempre lo stato reale. Se si ricarica la pagina, una
  vincita non ancora annunciata resta in attesa del prossimo ESTRAI.

Il JSON è lo stesso per sito e script, quindi le cartelle create con lo
script si possono caricare sul sito ed estendere da lì:

```json
{
  "formato": "tombola-dmi-cartelle",
  "versione": 2,
  "titolo": "TOMBOLA DI MATEMATICA",
  "seme": 42,
  "generazioni": [
    { "seme": 42, "da": 1, "a": 120, "cartelle": 120, "intensita": 1, "data": "2026-12-05T10:00:00Z", "origine": "python" },
    { "seme": 7, "da": 121, "a": 150, "cartelle": 30, "intensita": 1, "data": "2026-12-06T18:00:00Z", "origine": "web" }
  ],
  "cartelle": [
    { "cartella": 1, "serie": 1, "righe": [[0, 12, 0, 34, ...], [...], [...]] }
  ]
}
```

`seme` è quello della prima generazione; ogni aggiunta registra il suo in
`generazioni`. Con lo stesso seme, gli stessi parametri e le stesse cartelle
di partenza si ottengono di nuovo le stesse cartelle (sito e script usano
generatori casuali diversi, quindi lo stesso seme dà cartelle diverse fra
sito e script).

## Script Python

```sh
pip install -r cartelle/requirements.txt      # reportlab e numpy
python3 cartelle/genera_cartelle.py 120        # oppure: npm run cartelle -- 120
```

Il PDF finisce in `cartelle/output/cartelle_tombola_DMI.pdf` (cartella ignorata da git).

Opzioni utili:

| opzione | significato |
| --- | --- |
| `-o file.pdf` | dove salvare il PDF |
| `--per-pagina N` | N cartelle per pagina, le più grandi possibile |
| `--larghezza MM` | larghezza fissa delle cartelle (l'originale è 190 mm, 4 per pagina) |
| `--larghezza-min MM` | in automatico: larghezza minima accettata (default 110 mm) |
| `--formato A4\|A3\|A5\|LETTER`, `--margine MM`, `--spazio MM` | pagina |
| `--seed N` | rigenera esattamente le stesse cartelle |
| `--intensita X` | più (o meno) lavoro per renderle diverse fra loro |
| `--json file.json` | salva anche il JSON delle cartelle (da caricare sul sito per la partita) |
| `--titolo "..."` | scritta sulle cartelle |

## Impaginazione

Senza opzioni lo script calcola quante cartelle entrano in una pagina con
larghezza di almeno 110 mm e poi le ingrandisce il più possibile senza
perderne nessuna: su A4 sono **10 per pagina** (113 mm di larghezza, 4 ruotate
di 90°) invece delle 4 dell'originale. La disposizione è cercata con tagli "a
ghigliottina" ricorsivi: un blocco di cartelle in un orientamento e gli avanzi
riempiti con cartelle dritte o ruotate (`impaginazione.py`). Se tutte le
cartelle verrebbero ruotate si usa direttamente la pagina orizzontale.

Alcuni valori su A4: `--per-pagina 6` → 145 mm, `8` → 133 mm, `12` → 103 mm,
`14` → 99 mm, `16` → 93 mm.

## Numeri: come si evitano cartelle simili

Le cartelle sono in **serie da 6**: ogni serie contiene tutti i numeri da 1
a 90 una sola volta; ogni cartella ha 3 righe da 5 numeri, ogni colonna è una
decina (1-9, 10-19, …, 80-90) con 1-3 numeri in ordine crescente.

Due cartelle di serie diverse hanno *sempre* in media 2,5 numeri in comune,
ma generando a caso le differenze sono grandi: nelle 120 cartelle del PDF
originale 492 coppie hanno 5 o 6 numeri in comune e 69 coppie di righe
condividono un terno (due cartelle che fanno terno con gli stessi numeri).
`generatore.py` lavora in tre fasi:

1. **costruzione** – ogni serie è la migliore fra alcune serie casuali valide;
2. **bilanciamento** – simulated annealing che scambia due numeri della
   stessa decina fra due cartelle della stessa serie (la serie resta valida),
   minimizzando la somma dei quadrati dei numeri in comune fra tutte le
   coppie di cartelle, con una penalità crescente per 4 o più numeri in comune.
   Ogni scambio si valuta in O(numero di serie), quindi se ne provano milioni;
3. **righe** – a chi condivide ancora un terno viene cambiata la disposizione
   delle caselle (stessi numeri, righe diverse).

Risultati tipici (lo script stampa sempre queste statistiche):

| cartelle | max numeri in comune | coppie con il max | terni condivisi | tempo |
| --- | --- | --- | --- | --- |
| 30 | 3 | – (tutte 2 o 3) | 0 | ~2 s |
| 90 | 4 | ~370 su 3780 | 0 | ~10 s |
| 120 | 5 | meno di 10 su 6840 | 0 | ~15 s |
| 300 | 5 | ~1500 su 44100 | 0 | ~1 min |

Con molte serie un po' di sovrapposizione è inevitabile (ogni numero compare
in ogni serie), ma restano esclusi i casi estremi.

## File

- `genera_cartelle.py` – riga di comando, crea PDF (e JSON)
- `generatore.py` – serie valide e ottimizzazione dei numeri
- `impaginazione.py` – quante cartelle per pagina e dove
- `stile.py` – disegno di cartella e sfondo con le misure dell'originale
- `test_cartelle.py` – test (`python3 -m unittest discover cartelle`)

Sul sito: `src/lib/cartelle/` (`generatore.ts`, `impaginazione.ts`,
`stile.ts`, `pdf.ts` scrittore PDF senza dipendenze, `stampa.ts`,
`formato.ts` JSON, `gioco.ts` cartelle in gioco, `vincite.ts` premi, `worker.ts`), pagina
`src/routes/cartelle/+page.svelte`, avvisi in `src/lib/components/Premi.svelte`.
Test: `npm test`.
