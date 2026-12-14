#!/usr/bin/env python3
"""Crea il PDF da stampare con le cartelle della Tombola di Matematica.

Esempi:
    python3 cartelle/genera_cartelle.py 120
    python3 cartelle/genera_cartelle.py 60 --per-pagina 8 -o cartelle_60.pdf
    python3 cartelle/genera_cartelle.py 48 --larghezza 190 --seed 7 --json cartelle.json
"""

from __future__ import annotations

import argparse
import json
import random
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from reportlab.pdfgen import canvas as rl_canvas

sys.path.insert(0, str(Path(__file__).resolve().parent))

import stile  # noqa: E402
from generatore import PER_SERIE, Generatore  # noqa: E402
from impaginazione import FORMATI, MM, impagina, scala_massima  # noqa: E402


def scegli_impaginazione(args):
    larghezza_mm = stile.LARGHEZZA / MM
    kw = dict(formato=args.formato, margine_mm=args.margine, spazio_mm=args.spazio)
    if args.larghezza:
        scala = args.larghezza / larghezza_mm
    elif args.per_pagina:
        scala = scala_massima(stile.INGOMBRO, args.per_pagina, **kw)
    else:
        # quante ne entrano alla larghezza minima, poi le si ingrandisce
        # il più possibile senza perderne nessuna
        quante = impagina(stile.INGOMBRO, args.larghezza_min / larghezza_mm, **kw).per_pagina
        if quante == 0:
            sys.exit("la larghezza minima è troppo grande per il formato scelto")
        scala = scala_massima(stile.INGOMBRO, quante, **kw)
    imp = impagina(stile.INGOMBRO, scala, **kw)
    if imp.per_pagina == 0:
        sys.exit("con questa larghezza non entra nessuna cartella nella pagina")
    if args.per_pagina and imp.per_pagina > args.per_pagina:
        imp = type(imp)(imp.pagina, imp.scala, imp.posti[:args.per_pagina])
    return imp


def disegna_pdf(griglie, imp, percorso, titolo, seed):
    rng = random.Random(seed)
    c = rl_canvas.Canvas(str(percorso), pagesize=imp.pagina)
    c.setTitle("Tombola di Matematica - Cartelle")
    s = imp.scala
    fw, fh = stile.INGOMBRO
    per_pagina = imp.per_pagina
    for inizio in range(0, len(griglie), per_pagina):
        stile.disegna_sfondo(c, *imp.pagina, rng)
        for posto, k in zip(imp.posti, range(inizio, min(len(griglie), inizio + per_pagina))):
            c.saveState()
            if posto.ruotata:  # 90 gradi in senso antiorario
                c.translate(posto.x + s * fh, posto.y)
                c.rotate(90)
            else:
                c.translate(posto.x, posto.y)
            c.scale(s, s)
            c.translate(0, stile.OMBRA_DY)
            stile.disegna_cartella(c, griglie[k], k + 1, k // PER_SERIE + 1, titolo=titolo)
            c.restoreState()
        c.showPage()
    c.save()


def main(argv=None):
    p = argparse.ArgumentParser(
        description="Genera le cartelle della Tombola di Matematica (serie da 6 con tutti i numeri 1-90) "
                    "e il PDF da stampare.")
    p.add_argument("numero", type=int, help="quante cartelle creare")
    p.add_argument("-o", "--output", default=str(Path(__file__).resolve().parent / "output" / "cartelle_tombola_DMI.pdf"),
                   help="PDF da creare (default cartelle/output/cartelle_tombola_DMI.pdf)")
    dim = p.add_mutually_exclusive_group()
    dim.add_argument("--per-pagina", type=int,
                     help="cartelle per pagina (vengono rese le più grandi possibile)")
    dim.add_argument("--larghezza", type=float,
                     help="larghezza della cartella in mm (l'originale è 190)")
    p.add_argument("--larghezza-min", type=float, default=110,
                   help="in automatico: larghezza minima di una cartella in mm (default 110)")
    p.add_argument("--formato", default="A4", choices=sorted(FORMATI, key=str.lower),
                   type=str.upper, help="formato della pagina (default A4)")
    p.add_argument("--margine", type=float, default=5, help="margine della pagina in mm (default 5)")
    p.add_argument("--spazio", type=float, default=2, help="spazio fra le cartelle in mm (default 2)")
    p.add_argument("--seed", type=int, help="seme casuale, per rigenerare le stesse cartelle")
    p.add_argument("--intensita", type=float, default=1.0,
                   help="quanto lavora l'ottimizzazione (default 1; 2 = il doppio)")
    p.add_argument("--titolo", default="TOMBOLA DI MATEMATICA", help="scritta sulle cartelle")
    p.add_argument("--json", help="salva anche i numeri delle cartelle in questo file JSON")
    args = p.parse_args(argv)
    if args.numero < 1:
        p.error("serve almeno una cartella")

    seed = args.seed if args.seed is not None else random.SystemRandom().randrange(2**31)
    imp = scegli_impaginazione(args)
    pagine = -(-args.numero // imp.per_pagina)
    ruotate = sum(p.ruotata for p in imp.posti)
    orient = "orizzontale" if imp.pagina[0] > imp.pagina[1] else "verticale"
    print(f"Impaginazione: {imp.per_pagina} cartelle per pagina {args.formato} {orient}"
          f" ({ruotate} ruotate), larghezza {stile.LARGHEZZA * imp.scala / MM:.0f} mm"
          f" -> {pagine} pagine")

    print(f"Generazione di {args.numero} cartelle ({-(-args.numero // PER_SERIE)} serie, seme {seed})...")
    t0 = time.monotonic()
    gen = Generatore(args.numero, seed=seed, intensita=args.intensita)
    griglie = gen.genera()
    print(f"Fatto in {time.monotonic() - t0:.1f} s. Quanto si somigliano le cartelle:")
    print(gen.statistiche())

    Path(args.output).parent.mkdir(parents=True, exist_ok=True)
    disegna_pdf(griglie, imp, args.output, args.titolo, seed)
    print(f"PDF salvato in {args.output}")

    if args.json:
        gen = {"seme": seed, "da": 1, "a": args.numero, "cartelle": args.numero,
               "intensita": args.intensita, "data": datetime.now(timezone.utc).isoformat(timespec="seconds"),
               "origine": "python"}
        testa = {"formato": "tombola-dmi-cartelle", "versione": 2, "titolo": args.titolo,
                 "seme": seed, "generazioni": [gen]}
        righe = [json.dumps({"cartella": k + 1, "serie": k // PER_SERIE + 1,
                             "righe": [[int(v) for v in riga] for riga in g]}, separators=(",", ":"))
                 for k, g in enumerate(griglie)]
        testo = json.dumps(testa, indent=2)[:-2] + ',\n  "cartelle": [\n  ' + ",\n  ".join(righe) + "\n  ]\n}\n"
        Path(args.json).write_text(testo)
        print(f"Numeri salvati in {args.json} (formato letto anche dal sito, scheda Cartelle)")

if __name__ == "__main__":
    main()
