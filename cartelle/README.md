# Cartelle della Tombola DMI

Script per creare le cartelle da stampare, nello stesso stile del PDF
`cartelle_tombola_DMI_super.pdf` (testata con lampadine, titolo dorato,
caselle sfumate, stelle nelle caselle vuote, colori a rotazione).

## Uso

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
| `--json file.json` | salva anche i numeri di ogni cartella (utile per controllare le vincite) |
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
