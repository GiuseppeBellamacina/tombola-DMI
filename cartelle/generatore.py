"""Generazione dei numeri delle cartelle.

Le cartelle sono raggruppate in *serie* da 6: ogni serie contiene tutti i
numeri da 1 a 90 esattamente una volta, ogni cartella ha 3 righe da 5 numeri
e ogni colonna contiene la propria decina (1-9, 10-19, ..., 80-90) con 1-3
numeri ordinati dall'alto verso il basso.

Il problema delle cartelle "gemelle"
------------------------------------
Due cartelle di serie diverse hanno in media 2.5 numeri in comune (ogni
cartella ritrova i suoi 15 numeri distribuiti sulle 6 cartelle di ogni altra
serie). Generando a caso capitano però spesso coppie con 6, 7, 8 numeri in
comune e righe che condividono un terno o una quaterna (due cartelle che
vincono insieme). La generazione quindi procede in tre fasi:

1. **costruzione**: ogni nuova serie è la migliore fra alcune serie casuali
   valide, confrontate con le cartelle già create;
2. **bilanciamento** (simulated annealing): si scambiano due numeri della
   stessa decina fra due cartelle della stessa serie (la serie resta valida)
   minimizzando la somma, su tutte le coppie di cartelle, di un costo
   quadratico nei numeri in comune. Il quadrato spinge ogni coppia verso
   2-3 numeri in comune (il valore medio è fisso); una penalità per 4+
   numeri in comune viene introdotta gradualmente per limare i massimi.
   Il costo di uno scambio si calcola in O(numero di serie), quindi si
   valutano milioni di scambi;
3. **righe**: per le cartelle che hanno ancora un terno in comune con
   un'altra si cambia la disposizione delle caselle piene (stessi numeri,
   righe diverse) scegliendo quella con meno ambi/terni condivisi, numeri
   adiacenti e disposizioni simili.

Con un seme fissato (`seed`) il risultato è riproducibile.
"""

from __future__ import annotations

import math
import time
from dataclasses import dataclass, field

import numpy as np

N_NUM = 90
RIGHE, COLONNE = 3, 9
PER_SERIE = 6


def colonna_di(n: int) -> int:
    """Colonna (decina) del numero: 1-9 -> 0, 10-19 -> 1, ..., 80-90 -> 8."""
    return min(n // 10, COLONNE - 1)


NUMERI_PER_COLONNA = [[n for n in range(1, N_NUM + 1) if colonna_di(n) == c] for c in range(COLONNE)]

# --- pesi del costo di somiglianza fra due cartelle ------------------------
# numeri in comune (indice = quanti)
# (quadratico, come nella fase di bilanciamento, più una penalità per le code)
QUADRATO = np.arange(16, dtype=np.float64) ** 2
CODA = np.array([0, 0, 0, 0, 3, 80, 600, 3000, 10000] + [30000] * 7, dtype=np.float64)
PESO_COMUNI = QUADRATO + CODA
# numeri in comune fra due righe (indice = quanti): ambo, terno, quaterna, cinquina
PESO_RIGA = np.array([0, 0, 1, 300, 3000, 10000], dtype=np.float64)
# numeri uguali o adiacenti nella stessa decina, contati nei due versi (indice = somma)
PESO_SIMILI = np.array([3 * max(0.0, k / 2 - 9) ** 2 for k in range(61)], dtype=np.float64)
# caselle piene nella stessa posizione (indice = quante, su 15)
PESO_SCHEMA = np.array([4 * max(0, k - 12) ** 2 for k in range(16)], dtype=np.float64)

# maschera dei numeri n tali che n+1 sta nella stessa colonna
_STESSA_COL_SUCC = np.zeros(N_NUM + 1, dtype=bool)
for _n in range(1, N_NUM):
    _STESSA_COL_SUCC[_n] = colonna_di(_n) == colonna_di(_n + 1)


# --- generazione di una serie valida ----------------------------------------

def _conteggi_serie(rng: np.random.Generator) -> np.ndarray:
    """Matrice 6x9: quanti numeri ha ogni cartella in ogni colonna (1..3),
    con 15 numeri per cartella e somme di colonna pari alla dimensione della decina."""
    dim = [len(c) for c in NUMERI_PER_COLONNA]
    while True:
        m = np.ones((PER_SERIE, COLONNE), dtype=int)
        bisogno = np.full(PER_SERIE, 15 - COLONNE)
        ok = True
        # prima le colonne più grandi (vincoli più stretti), poi a caso
        for c in sorted(range(COLONNE), key=lambda c: (-dim[c], rng.random())):
            for _ in range(dim[c] - PER_SERIE):
                cand = np.flatnonzero((m[:, c] < 3) & (bisogno > 0))
                if len(cand) == 0:
                    ok = False
                    break
                p = bisogno[cand].astype(float)
                k = rng.choice(cand, p=p / p.sum())
                m[k, c] += 1
                bisogno[k] -= 1
            if not ok:
                break
        if ok and not bisogno.any():
            return m


def _schema_cartella(cont: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Matrice 3x9 booleana con cont[c] caselle piene in colonna c e 5 per riga."""
    while True:
        s = np.zeros((RIGHE, COLONNE), dtype=bool)
        cap = np.full(RIGHE, 5)
        ok = True
        for c in sorted(range(COLONNE), key=lambda c: (-cont[c], rng.random())):
            cand = np.flatnonzero(cap > 0)
            if len(cand) < cont[c]:
                ok = False
                break
            p = cap[cand] + rng.random(len(cand))
            scelte = rng.choice(cand, size=cont[c], replace=False, p=p / p.sum())
            s[scelte, c] = True
            cap[scelte] -= 1
        if ok and not cap.any():
            return s


def genera_serie(rng: np.random.Generator) -> np.ndarray:
    """Una serie casuale: array 6x3x9 di interi (0 = casella vuota)."""
    cont = _conteggi_serie(rng)
    serie = np.zeros((PER_SERIE, RIGHE, COLONNE), dtype=int)
    schemi = [_schema_cartella(cont[k], rng) for k in range(PER_SERIE)]
    for c in range(COLONNE):
        nums = rng.permutation(NUMERI_PER_COLONNA[c])
        i = 0
        for k in range(PER_SERIE):
            quota = sorted(nums[i:i + cont[k, c]])
            i += cont[k, c]
            serie[k, schemi[k][:, c], c] = quota
    return serie


def verifica_serie(serie: np.ndarray) -> None:
    """Solleva AssertionError se la serie non rispetta le regole."""
    assert serie.shape == (PER_SERIE, RIGHE, COLONNE)
    assert sorted(serie[serie > 0].tolist()) == list(range(1, N_NUM + 1))
    for g in serie:
        verifica_cartella(g)


def verifica_cartella(g: np.ndarray) -> None:
    assert ((g > 0).sum(axis=1) == 5).all(), "ogni riga deve avere 5 numeri"
    for c in range(COLONNE):
        col = g[:, c][g[:, c] > 0]
        assert 1 <= len(col) <= 3, "ogni colonna deve avere 1-3 numeri"
        assert all(colonna_di(int(n)) == c for n in col), "numero nella decina sbagliata"
        assert list(col) == sorted(col), "colonna non ordinata"


# --- rappresentazione vettoriale e costo ------------------------------------

def _vettori(g: np.ndarray):
    """(appartenenza 91, dilatata 91, righe 3x91, schema 27) di una cartella."""
    c = np.zeros(N_NUM + 1, dtype=np.float32)
    nums = g[g > 0]
    c[nums] = 1
    e = c.copy()
    e[1:][_STESSA_COL_SUCC[:-1] & (c[:-1] > 0)] = 1  # n-1 presente, stessa colonna -> n "simile"
    e[:-1][_STESSA_COL_SUCC[:-1] & (c[1:] > 0)] = 1  # n+1 presente
    r = np.zeros((RIGHE, N_NUM + 1), dtype=np.float32)
    for i in range(RIGHE):
        r[i, g[i][g[i] > 0]] = 1
    p = (g > 0).astype(np.float32).ravel()
    return c, e, r, p


@dataclass
class Statistiche:
    cartelle: int
    coppie: int
    max_comuni: int
    media_comuni: float
    istogramma_comuni: dict
    max_comuni_riga: int
    coppie_righe_con_ambo: int
    coppie_righe_con_terno: int
    max_simili: float
    costo: float

    def __str__(self) -> str:
        isto = ", ".join(f"{k}: {v}" for k, v in sorted(self.istogramma_comuni.items()))
        return (
            f"  cartelle: {self.cartelle} ({self.coppie} coppie di serie diverse)\n"
            f"  numeri in comune fra due cartelle: max {self.max_comuni}, media {self.media_comuni:.2f}\n"
            f"    distribuzione {{numeri in comune: coppie}}: {{{isto}}}\n"
            f"  massimo di numeri in comune fra due righe: {self.max_comuni_riga}"
            f" (righe che condividono un ambo: {self.coppie_righe_con_ambo},"
            f" un terno o più: {self.coppie_righe_con_terno})\n"
            f"  massimo di numeri uguali o adiacenti fra due cartelle: {self.max_simili:g}"
        )


@dataclass
class Generatore:
    """Genera `n` cartelle (in serie da 6) il più possibile diverse fra loro."""

    n: int
    seed: int | None = None
    candidati: int = 8  # serie casuali valutate per ogni serie da aggiungere
    intensita: float = 1.0  # moltiplica il numero di scambi del bilanciamento
    verbose: bool = True
    griglie: np.ndarray = field(init=False)

    def __post_init__(self):
        if self.n < 1:
            raise ValueError("serve almeno una cartella")
        self.rng = np.random.default_rng(self.seed)
        self.n_serie = math.ceil(self.n / PER_SERIE)
        self.M = self.n_serie * PER_SERIE
        self.serie_di = np.arange(self.M) // PER_SERIE
        self.attiva = np.arange(self.M) < self.n
        self.C = np.zeros((self.M, N_NUM + 1), dtype=np.float32)
        self.E = np.zeros_like(self.C)
        self.R = np.zeros((self.M, RIGHE, N_NUM + 1), dtype=np.float32)
        self.P = np.zeros((self.M, RIGHE * COLONNE), dtype=np.float32)
        self.griglie = np.zeros((self.M, RIGHE, COLONNE), dtype=int)

    def _aggiorna(self, i: int, g: np.ndarray) -> None:
        self.griglie[i] = g
        self.C[i], self.E[i], self.R[i], self.P[i] = _vettori(g)

    # -- costo -----------------------------------------------------------
    def _costo_contro(self, v, limite: int, escludi_serie: int) -> np.ndarray:
        """Costo di una cartella (vettori v) contro le cartelle 0..limite-1."""
        if limite == 0:
            return np.zeros(0)
        c, e, r, p = v
        C, E, R, P = self.C[:limite], self.E[:limite], self.R[:limite], self.P[:limite]
        com = (C @ c).astype(np.int64)
        sim = (E @ c + C @ e).astype(np.int64)
        righe = (R.reshape(-1, N_NUM + 1) @ r.T).astype(np.int64).reshape(limite, -1)
        sch = (P @ p).astype(np.int64)
        f = PESO_COMUNI[com] + PESO_SIMILI[sim] + PESO_RIGA[righe].sum(axis=1) + PESO_SCHEMA[sch]
        f[self.serie_di[:limite] == escludi_serie] = 0
        f[~self.attiva[:limite]] = 0
        return f

    def _matrici(self):
        """Matrici MxM: numeri in comune, simili, righe in comune (3Mx3M) e costo."""
        C, E, R2 = self.C, self.E, self.R.reshape(-1, N_NUM + 1)
        O = np.rint(C @ C.T).astype(np.int16)
        S = np.rint(E @ C.T + C @ E.T).astype(np.int16)
        RO = np.rint(R2 @ R2.T).astype(np.int8)
        Fp = PESO_SCHEMA[np.rint(self.P @ self.P.T).astype(np.int64)].astype(np.float32)
        valida = (self.serie_di[:, None] != self.serie_di[None, :]) & self.attiva[:, None] & self.attiva[None, :]
        Fp *= valida
        F = self._costo_da(O, S, RO.reshape(self.M, RIGHE, self.M, RIGHE).transpose(0, 2, 1, 3), Fp, valida)
        return O, S, RO, Fp, valida.astype(np.float32), F

    @staticmethod
    def _costo_da(O, S, RO4, Fp, valida):
        """Costo di coppia a partire dai conteggi; RO4 ha forma (..., M, 3, 3)."""
        f = (PESO_COMUNI[np.clip(O, 0, len(PESO_COMUNI) - 1)]
             + PESO_SIMILI[np.clip(S, 0, len(PESO_SIMILI) - 1)]
             + PESO_RIGA[np.clip(RO4, 0, len(PESO_RIGA) - 1)].sum(axis=(-1, -2)))
        return (f * valida + Fp).astype(np.float32)

    # -- fase 1: costruzione greedy ---------------------------------------
    def _costruisci(self) -> None:
        for s in range(self.n_serie):
            base = s * PER_SERIE
            migliore, costo_migliore = None, math.inf
            n_cand = 1 if s == 0 else self.candidati
            for _ in range(n_cand):
                serie = genera_serie(self.rng)
                costo = 0.0
                for k in range(PER_SERIE):
                    if base + k < self.n:
                        costo += self._costo_contro(_vettori(serie[k]), base, s).sum()
                if costo < costo_migliore:
                    migliore, costo_migliore = serie, costo
            # ordine casuale delle cartelle nella serie (cambia i colori associati)
            for k, g in enumerate(migliore[self.rng.permutation(PER_SERIE)]):
                self._aggiorna(base + k, g)

    # -- fase 2: bilanciamento dei numeri in comune ------------------------
    def _bilancia(self, iterazioni: int) -> None:
        """Simulated annealing sui soli numeri in comune fra cartelle.

        Mossa: scambiare x (cartella a) con y (cartella b), stessa serie e stessa
        decina. Cambiano solo i numeri in comune di a e b con le cartelle che
        contengono x o y (una per serie), quindi il costo di una mossa si
        calcola in O(numero di serie) invece che O(cartelle x 90).

        Il costo per coppia è PESO_COMUNI: quadratico (porta i numeri in comune
        verso 2-3, il valore medio è sempre 2.5) più una penalità forte per 4+.
        """
        if self.n_serie < 2 or iterazioni <= 0:
            return
        import random
        rnd = random.Random(int(self.rng.integers(2**63)))
        G = self.griglie
        M, NS = self.M, self.n_serie
        W = QUADRATO.tolist()
        attiva = self.attiva.tolist()
        colonne = [[[int(v) for v in G[i][:, c] if v] for c in range(COLONNE)] for i in range(M)]
        # chi[x][s] = cartella della serie s che contiene x
        chi = [[0] * NS for _ in range(N_NUM + 1)]
        for i in range(M):
            for v in G[i][G[i] > 0]:
                chi[int(v)][i // PER_SERIE] = i
        O = np.rint(self.C @ self.C.T).astype(int).tolist()
        t0 = time.monotonic()
        T_ini, T_fin = 6.0, 0.05
        T = T_ini
        it = acc = 0
        while True:
            it += 1
            if it % 2048 == 0:
                if it >= iterazioni:
                    break
                frac = it / iterazioni
                T = T_ini * (T_fin / T_ini) ** frac
                # la penalità per le code cresce gradualmente: prima si cerca
                # l'equilibrio generale (paesaggio "liscio"), poi si limano i massimi
                W = (QUADRATO + min(1.0, 1.6 * frac) ** 2 * CODA).tolist()
            s = rnd.randrange(NS)
            c = rnd.randrange(COLONNE)
            a = s * PER_SERIE + rnd.randrange(PER_SERIE)
            b = s * PER_SERIE + rnd.randrange(PER_SERIE - 1)
            if b >= a:
                b += 1
            x = rnd.choice(colonne[a][c])
            y = rnd.choice(colonne[b][c])
            cx, cy = chi[x], chi[y]
            Oa, Ob = O[a], O[b]
            aa, ab = attiva[a], attiva[b]
            d = 0.0
            for t in range(NS):
                if t == s:
                    continue
                kx, ky = cx[t], cy[t]
                if kx == ky:  # x e y nella stessa cartella: per a e b non cambia nulla
                    continue
                if attiva[kx]:
                    if aa:
                        o = Oa[kx]
                        d += W[o - 1] - W[o]
                    if ab:
                        o = Ob[kx]
                        d += W[o + 1] - W[o]
                if attiva[ky]:
                    if aa:
                        o = Oa[ky]
                        d += W[o + 1] - W[o]
                    if ab:
                        o = Ob[ky]
                        d += W[o - 1] - W[o]
            if d <= 0 or rnd.random() < math.exp(-d / T):
                acc += 1
                for t in range(NS):
                    if t == s:
                        continue
                    kx, ky = cx[t], cy[t]
                    if kx == ky:
                        continue
                    Oa[kx] -= 1; O[kx][a] -= 1; Ob[kx] += 1; O[kx][b] += 1
                    Oa[ky] += 1; O[ky][a] += 1; Ob[ky] -= 1; O[ky][b] -= 1
                cx[s], cy[s] = b, a
                ca, cb = colonne[a][c], colonne[b][c]
                ca[ca.index(x)] = y
                cb[cb.index(y)] = x
        for i in range(M):
            g = np.zeros((RIGHE, COLONNE), dtype=int)
            for c in range(COLONNE):
                g[np.flatnonzero(G[i][:, c]), c] = sorted(colonne[i][c])
            self._aggiorna(i, g)
        if self.verbose:
            print(f"  bilanciamento: {it} scambi valutati ({acc} accettati) in {time.monotonic() - t0:.1f} s")

    # -- fase 3: disposizione nelle righe ---------------------------------
    def _sistema_righe(self, passate: int = 8, tentativi: int = 40) -> None:
        """Cambia la disposizione (quali caselle sono piene) delle cartelle che
        hanno un terno in comune con un'altra: i numeri restano gli stessi,
        cambia solo la riga in cui cadono."""
        if self.n_serie < 2:
            return
        t0 = time.monotonic()
        cambiate = 0
        for _ in range(passate):
            _, _, RO, _, _, _ = self._matrici()
            RO4 = RO.reshape(self.M, RIGHE, self.M, RIGHE).max(axis=(1, 3))
            stessa = self.serie_di[:, None] == self.serie_di[None, :]
            RO4[stessa] = 0
            RO4[~self.attiva, :] = 0
            RO4[:, ~self.attiva] = 0
            problematiche = np.flatnonzero(RO4.max(axis=1) >= 3)
            if len(problematiche) == 0:
                break
            for i in self.rng.permutation(problematiche):
                g = self.griglie[i]
                s = self.serie_di[i]
                cont = (g > 0).sum(axis=0)
                numeri = [sorted(g[:, c][g[:, c] > 0]) for c in range(COLONNE)]
                migliore = g
                costo_migliore = self._costo_contro(_vettori(g), self.M, s).sum()
                for _ in range(tentativi):
                    schema = _schema_cartella(cont, self.rng)
                    ng = np.zeros_like(g)
                    for c in range(COLONNE):
                        ng[schema[:, c], c] = numeri[c]
                    costo = self._costo_contro(_vettori(ng), self.M, s).sum()
                    if costo < costo_migliore:
                        migliore, costo_migliore = ng, costo
                if migliore is not g:
                    cambiate += 1
                    self._aggiorna(int(i), migliore)
        if self.verbose:
            print(f"  righe: {cambiate} disposizioni cambiate in {time.monotonic() - t0:.1f} s")

    # -- interfaccia -----------------------------------------------------
    def iterazioni(self) -> int:
        """Scambi valutati dal bilanciamento (il costo di ognuno cresce con le serie)."""
        return int(self.intensita * min(4_000_000, 100_000 * self.n_serie))

    def genera(self) -> np.ndarray:
        """Restituisce un array (n, 3, 9) con le cartelle (0 = casella vuota)."""
        self._costruisci()
        self._bilancia(self.iterazioni())
        self._sistema_righe()
        for s in range(self.n_serie):
            verifica_serie(self.griglie[s * PER_SERIE:(s + 1) * PER_SERIE])
        return self.griglie[:self.n].copy()

    def statistiche(self) -> Statistiche:
        n = self.n
        O, S, RO, _, _, F = self._matrici()
        diverse = (self.serie_di[:n, None] != self.serie_di[None, :n]) & np.triu(np.ones((n, n), bool), 1)
        com = O[:n, :n].astype(int)[diverse]
        sim = S[:n, :n][diverse] / 2
        rr = RO.reshape(self.M, RIGHE, self.M, RIGHE)[:n, :, :n, :].transpose(0, 2, 1, 3)[diverse]
        vals, cnt = np.unique(com, return_counts=True)
        vuoto = len(com) == 0
        return Statistiche(
            cartelle=n,
            coppie=int(diverse.sum()),
            max_comuni=0 if vuoto else int(com.max()),
            media_comuni=0.0 if vuoto else float(com.mean()),
            istogramma_comuni={int(v): int(k) for v, k in zip(vals, cnt)},
            max_comuni_riga=0 if vuoto else int(rr.max()),
            coppie_righe_con_ambo=int((rr == 2).sum()),
            coppie_righe_con_terno=int((rr >= 3).sum()),
            max_simili=0.0 if vuoto else float(sim.max()),
            costo=float(F[:n, :n][diverse].sum()),
        )


def genera_cartelle(n: int, seed: int | None = None, intensita: float = 1.0,
                    verbose: bool = True) -> tuple[np.ndarray, Statistiche]:
    """Genera n cartelle; restituisce (array n x 3 x 9, statistiche)."""
    gen = Generatore(n, seed=seed, intensita=intensita, verbose=verbose)
    griglie = gen.genera()
    return griglie, gen.statistiche()
