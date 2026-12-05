"""Test: python3 -m unittest discover cartelle"""

import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))

import stile  # noqa: E402
from generatore import Generatore, genera_serie, verifica_serie  # noqa: E402
from impaginazione import MM, impagina, scala_massima  # noqa: E402


class TestGeneratore(unittest.TestCase):
    def test_serie_valide(self):
        rng = np.random.default_rng(0)
        for _ in range(200):
            verifica_serie(genera_serie(rng))

    def test_cartelle_ottimizzate(self):
        for n in (1, 6, 7, 40):
            gen = Generatore(n, seed=n, intensita=0.3, verbose=False)
            g = gen.genera()
            self.assertEqual(g.shape, (n, 3, 9))
            st = gen.statistiche()
            if n > 6:
                self.assertLessEqual(st.max_comuni, 4)
                self.assertEqual(st.coppie_righe_con_terno, 0)

    def test_riproducibile(self):
        a = Generatore(20, seed=5, intensita=0.2, verbose=False).genera()
        b = Generatore(20, seed=5, intensita=0.2, verbose=False).genera()
        self.assertTrue((a == b).all())


class TestImpaginazione(unittest.TestCase):
    def _controlla(self, imp):
        PW, PH = imp.pagina
        rett = []
        for p in imp.posti:
            w, h = (stile.INGOMBRO[1], stile.INGOMBRO[0]) if p.ruotata else stile.INGOMBRO
            r = (p.x, p.y, p.x + w * imp.scala, p.y + h * imp.scala)
            self.assertGreaterEqual(r[0], -1e-6)
            self.assertGreaterEqual(r[1], -1e-6)
            self.assertLessEqual(r[2], PW + 1e-6)
            self.assertLessEqual(r[3], PH + 1e-6)
            for q in rett:  # nessuna sovrapposizione
                self.assertTrue(r[2] <= q[0] + 1e-6 or q[2] <= r[0] + 1e-6
                                or r[3] <= q[1] + 1e-6 or q[3] <= r[1] + 1e-6)
            rett.append(r)

    def test_senza_sovrapposizioni(self):
        for mm in (190, 150, 120, 110, 100, 90):
            self._controlla(impagina(stile.INGOMBRO, mm * MM / stile.LARGHEZZA))

    def test_originale_quattro_per_pagina(self):
        imp = impagina(stile.INGOMBRO, 1.0)
        self.assertEqual(imp.per_pagina, 4)

    def test_per_pagina(self):
        for n in (6, 8, 10):
            imp = impagina(stile.INGOMBRO, scala_massima(stile.INGOMBRO, n))
            self.assertGreaterEqual(imp.per_pagina, n)
            self._controlla(imp)


class TestPDF(unittest.TestCase):
    def test_pdf(self):
        import genera_cartelle
        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / "c.pdf"
            genera_cartelle.main(["13", "-o", str(out), "--seed", "1", "--intensita", "0.1",
                                  "--json", str(Path(d) / "c.json")])
            self.assertTrue(out.read_bytes().startswith(b"%PDF"))
            self.assertTrue((Path(d) / "c.json").exists())


if __name__ == "__main__":
    unittest.main()
