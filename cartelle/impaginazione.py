"""Impaginazione: quante cartelle (rettangoli tutti uguali) entrano in una pagina.

Si cerca la disposizione con più cartelle usando tagli "a ghigliottina"
ricorsivi: in un'area si mette un blocco i x j di cartelle orientate in un
modo (dritte o ruotate di 90 gradi) e lo spazio che avanza (una striscia a
destra e una sopra, o viceversa) viene riempito allo stesso modo, anche con
l'altro orientamento. Così si sfruttano gli avanzi con cartelle ruotate.
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache

MM = 72 / 25.4  # punti per millimetro
PROFONDITA = 3  # livelli di tagli annidati (più che sufficienti in pratica)

FORMATI = {  # larghezza, altezza in mm (verticale)
    "A4": (210, 297),
    "A3": (297, 420),
    "A5": (148, 210),
    "LETTER": (215.9, 279.4),
}


@dataclass(frozen=True)
class Posto:
    x: float  # angolo in basso a sinistra dell'ingombro (punti)
    y: float
    ruotata: bool


@dataclass(frozen=True)
class Impaginazione:
    pagina: tuple[float, float]  # punti
    scala: float  # rispetto alla cartella originale
    posti: tuple[Posto, ...]

    @property
    def per_pagina(self) -> int:
        return len(self.posti)


def _disponi(W: float, H: float, w: float, h: float, g: float):
    """Massimo numero di rettangoli w x h (anche ruotati) in W x H con spazio g.

    Restituisce (quanti, ruotati, posti) con posti relativi all'angolo in basso
    a sinistra dell'area. A parità di numero preferisce meno cartelle ruotate.
    """

    @lru_cache(maxsize=None)
    def migliore(Wq: int, Hq: int, livello: int = 0):
        W_, H_ = Wq / 4, Hq / 4
        best = (0, 0, ())
        if livello > PROFONDITA:
            return best
        for (cw, ch, rot) in ((w, h, False), (h, w, True)):
            nx = int((W_ + g) // (cw + g))
            ny = int((H_ + g) // (ch + g))
            if nx < 1 or ny < 1:
                continue
            # blocchi "a striscia": una fila intera (i = nx) o una colonna intera (j = ny)
            blocchi = {(i, ny) for i in range(1, nx + 1)} | {(nx, j) for j in range(1, ny + 1)}
            for i, j in sorted(blocchi):
                bw, bh = i * (cw + g), j * (ch + g)  # blocco + spazio dopo
                blocco = tuple(Posto(a * (cw + g), b * (ch + g), rot)
                               for b in range(j) for a in range(i))
                nrot = len(blocco) if rot else 0
                # taglio 1: striscia a destra alta tutta l'area + sopra il blocco largo quanto il blocco
                # taglio 2: striscia sopra larga tutta l'area + a destra del blocco alta quanto il blocco
                for (dw, dh, sx_w, sx_h) in (
                    (W_ - bw, H_, bw - g, H_ - bh),
                    (W_ - bw, bh - g, W_, H_ - bh),
                ):
                    n1, r1, p1 = migliore(_q(dw), _q(dh), livello + 1) if dw > 0 else (0, 0, ())
                    n2, r2, p2 = migliore(_q(sx_w), _q(sx_h), livello + 1) if sx_h > 0 else (0, 0, ())
                    tot = len(blocco) + n1 + n2
                    rr = nrot + r1 + r2
                    if (tot, -rr) > (best[0], -best[1]):
                        posti = (blocco
                                 + tuple(Posto(p.x + bw, p.y, p.ruotata) for p in p1)
                                 + tuple(Posto(p.x, p.y + bh, p.ruotata) for p in p2))
                        best = (tot, rr, posti)
        return best

    def _q(v: float) -> int:
        return max(0, int(v * 4 + 1e-6))

    return migliore(_q(W), _q(H))


def impagina(ingombro: tuple[float, float], scala: float, formato: str = "A4",
             margine_mm: float = 5, spazio_mm: float = 2) -> Impaginazione:
    """Disposizione delle cartelle (ingombro originale in punti, moltiplicato per scala)."""
    PW, PH = (v * MM for v in FORMATI[formato.upper()])
    m, g = margine_mm * MM, spazio_mm * MM
    w, h = ingombro[0] * scala, ingombro[1] * scala
    n, nrot, posti = _disponi(PW - 2 * m, PH - 2 * m, w, h, g)
    # tutte ruotate: meglio la pagina orizzontale con le cartelle dritte
    if n and nrot == n:
        PW, PH = PH, PW
        n, nrot, posti = _disponi(PW - 2 * m, PH - 2 * m, w, h, g)
    if not n:
        return Impaginazione((PW, PH), scala, ())
    # centra l'insieme nella pagina
    dims = [(h, w) if p.ruotata else (w, h) for p in posti]
    x1 = max(p.x + d[0] for p, d in zip(posti, dims))
    y1 = max(p.y + d[1] for p, d in zip(posti, dims))
    ox, oy = (PW - x1) / 2, (PH - y1) / 2
    # ordine di lettura: dall'alto in basso, da sinistra a destra
    ordinati = sorted(zip(posti, dims), key=lambda pd: (-round(pd[0].y + pd[1][1], 1), round(pd[0].x, 1)))
    return Impaginazione((PW, PH), scala, tuple(Posto(p.x + ox, p.y + oy, p.ruotata) for p, _ in ordinati))


def scala_massima(ingombro, per_pagina: int, formato="A4", margine_mm=5, spazio_mm=2) -> float:
    """La scala più grande con cui entrano almeno `per_pagina` cartelle in una pagina."""
    PW, PH = (v * MM for v in FORMATI[formato.upper()])
    # limite superiore dall'area, inferiore molto prudente
    hi = (PW * PH / (per_pagina * ingombro[0] * ingombro[1])) ** 0.5
    lo = hi / 3
    if impagina(ingombro, lo, formato, margine_mm, spazio_mm).per_pagina < per_pagina:
        raise ValueError("troppe cartelle per pagina")
    for _ in range(18):
        mid = (lo + hi) / 2
        if impagina(ingombro, mid, formato, margine_mm, spazio_mm).per_pagina >= per_pagina:
            lo = mid
        else:
            hi = mid
    return lo
