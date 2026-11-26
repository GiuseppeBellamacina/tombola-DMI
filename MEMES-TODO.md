# Meme: lavori da fare

La chiave Giphy è limitata (~100 richieste/ora). Quando si resetta:

```bash
node scripts/fetch-memes.mjs <da> <a> N="query nuova" N2="altra query"
# es.: node scripts/fetch-memes.mjs 1 90 18="graduation cap throw" 45="dj scratch"
```

Il file scaricato diventa `src/lib/memes/N.mp4`. Se non c'è nessun file il sito mostra il segnaposto 🎱 con la didascalia.
Nella modalità debug (`npm run dev`, bottone DEBUG) si vede subito quali numeri non hanno il file.

## 1. Richieste esplicite

| N                      | Cosa fare                                                                                                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 18                     | Serve una gif: "18 politico, trenta di questi fanno una laurea" (la didascalia è già cambiata). Query proposte: `graduation cap throw`, `laurea`, `18 politico`. |
| 32, 34, 35, 36, 39, 44 | Non piacevano: file rimossi, serve un'idea nuova.                                                                                                                |

## 2. Rimossi perché forzati: da rivedere

Giphy aveva restituito un risultato senza un legame chiaro col numero (titolo Giphy tra parentesi). Le didascalie sono rimaste, il file no.

| N   | Didascalia                    | Cosa era uscito            | Idea per il rifacimento                          |
| --- | ----------------------------- | -------------------------- | ------------------------------------------------ |
| 29  | 29 febbraio                   | "30 Rock"                  | `leap day`, `february 29`                        |
| 41  | Travolta confuso              | gif confusa generica       | `john travolta confused`                         |
| 43  | Math lady                     | gif confusa generica       | `confused math lady`                             |
| 49  | Corsa all'oro                 | "Late to Work"             | `gold rush`, `san francisco 49ers`               |
| 54  | Studio 54                     | That 70s Show              | `studio 54 disco`, `disco ball dance`            |
| 61  | Highway 61                    | Bob Dylan annoiato         | `highway 61 revisited`                           |
| 62  | Stonks                        | Game Stop                  | `stonks meme guy`, `stonks`                      |
| 63  | This is fine                  | cane che brucia            | cercare un legame col 63, o lasciare vuoto       |
| 65  | Pensione                      | cani/branco                | `retirement`, `pensione`                         |
| 68  | Bruh                          | NBA generico               | `bruh`                                           |
| 71  | Pikachu sorpreso              | generico                   | trovare un legame o ripensare                    |
| 72  | 72 ore di sonno               | orso stanco                | `sleeping 72 hours`                              |
| 74  | Ragazzo distratto             | coppia generica            | `distracted boyfriend`                           |
| 75  | Nonno scatenato               | Lisa Simpson               | `grandpa dance`                                  |
| 76  | 76 tromboni                   | tromba                     | `trombone parade`, `76 trombones music man`      |
| 82  | Sheesh                        | DJ Khaled                  | `sheesh meme`                                    |
| 83  | Hello darkness                | Ben Affleck triste         | `hello darkness my old friend`                   |
| 86  | Agente 86                     | uomini in giacca           | `get smart cone of silence`, `maxwell smart`     |
| 87  | Oh no                         | generico                   | trovare un legame o ripensare                    |

## 3. Tenuti, ma da riguardare con calma

Legame debole o non verificato: **6** (fitness), **14** (San Valentino da single), **16** ("Sixteen"), **19** (quarantena), **22** (22 Jump Street), **27** (stipendio), **45** (DJ), **53** (Herbie), **56** (modem), **67** (gatto basket, riferimento al 6-7), **73** (Sheldon), **79** (Austin Powers), **90** (FNAF per "la paura").

Tutti gli altri (1, 2, 3, 5, 7, 9, 10, 11, 12, 13, 23, 24, 25, 26, 31, 42, 46, 47, 50, 51, 66, 69, 70, 77, 78, 80, 81, 84, 85, 88, 89) hanno un riferimento chiaro.
