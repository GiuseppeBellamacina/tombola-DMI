"""Disegno delle cartelle nello stile "TOMBOLA DI MATEMATICA".

Tutte le misure sono quelle della cartella originale (in punti tipografici,
cartella larga 537.45 pt = 189.6 mm); per disegnarla più piccola o ruotata
basta trasformare il canvas prima di chiamare `disegna_cartella`.
L'origine (0, 0) è l'angolo in basso a sinistra del bordo dorato; l'ombra
sporge di OMBRA_DX a destra e OMBRA_DY in basso.
"""

from __future__ import annotations

import math
import random

from reportlab.lib.colors import Color, HexColor
from reportlab.pdfbase.pdfmetrics import stringWidth

# --- palette ------------------------------------------------------------------
# colore base di ogni cartella, a rotazione (cartella 1 rossa, 2 oro, ...)
COLORI = [HexColor(h) for h in ("#e63946", "#f4a100", "#2a9d8f", "#3a7bd5", "#8e44ad", "#ec6fa5")]
SFONDO_PAGINA = HexColor("#fff8ec")
GIALLO = HexColor("#ffe066")
ORO = HexColor("#ffc72c")
ORO_SCURO = HexColor("#b07a00")
ARANCIO = HexColor("#ffb703")
BIANCO = Color(1, 1, 1)
NERO = Color(0, 0, 0)

FONT = "Helvetica-Bold"

# --- geometria (punti) ----------------------------------------------------------
LARGHEZZA = 537.4488
ALTEZZA = 195.1653
OMBRA_DX, OMBRA_DY = 1.1339, 1.1339  # sporgenza dell'ombra a destra / in basso
INGOMBRO = (LARGHEZZA + OMBRA_DX, ALTEZZA + OMBRA_DY)

_INT_X, _INT_Y = 2.2677, 2.2677  # area interna (dentro il bordo dorato)
_INT_W, _INT_H = 532.9134, 190.6299
_INT_TOP = _INT_Y + _INT_H
_TESTATA_Y = 150.3780  # bordo inferiore della testata
_CENTRO_TESTATA = 171.6378

_CELLA_X0, _CELLA_Y0 = 12.8976, 100.6771  # cella in alto a sinistra
_CELLA_W, _CELLA_H = 54.0787, 40.7717
_PASSO_X, _PASSO_Y = 57.1969, 43.8898
_CELLA_R = 5.6693


def _scala(c: Color, f: float) -> Color:
    return Color(min(1, c.red * f), min(1, c.green * f), min(1, c.blue * f))


def _verso_bianco(c: Color, t: float) -> Color:
    """Mescola: t=0 bianco, t=1 colore pieno."""
    return Color(1 - t * (1 - c.red), 1 - t * (1 - c.green), 1 - t * (1 - c.blue))


def _stella(canvas, cx, cy, R, rapporto=0.45, rotazione=0.0, punte=5):
    """Stella piena; rotazione in gradi (0 = punta verso l'alto)."""
    p = canvas.beginPath()
    for k in range(2 * punte):
        r = R if k % 2 == 0 else R * rapporto
        a = math.radians(90 + rotazione + k * 180 / punte)
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        if k == 0:
            p.moveTo(x, y)
        else:
            p.lineTo(x, y)
    p.close()
    canvas.drawPath(p, stroke=0, fill=1)


def _scintilla(canvas, cx, cy, s):
    """Scintilla a 4 punte."""
    k = 0.12728 * s
    pts = [(0, s), (-k, k), (-s, 0), (-k, -k), (0, -s), (k, -k), (s, 0), (k, k)]
    p = canvas.beginPath()
    p.moveTo(cx + pts[0][0], cy + pts[0][1])
    for x, y in pts[1:]:
        p.lineTo(cx + x, cy + y)
    p.close()
    canvas.drawPath(p, stroke=0, fill=1)


def _cerchio(canvas, cx, cy, r):
    canvas.circle(cx, cy, r, stroke=0, fill=1)


def _testo(canvas, x, y, s, size, riempimento, contorno=None, spessore=0.0, alpha=1.0):
    """Testo pieno, eventualmente con contorno (modo di rendering 2)."""
    canvas.setFillColor(riempimento)
    canvas.setFillAlpha(alpha)
    t = canvas.beginText(x, y)
    t.setFont(FONT, size)
    if contorno is not None:
        canvas.setStrokeColor(contorno)
        canvas.setLineWidth(spessore)
        t.setTextRenderMode(2)
    else:
        t.setTextRenderMode(0)
    t.textOut(s)
    canvas.drawText(t)
    canvas.setFillAlpha(1)


def _sfumatura(canvas, x, y_top, w, h_tot, bande, colore_banda):
    """Sfumatura verticale a bande (dall'alto in basso), come nell'originale."""
    bh = h_tot / bande
    for i in range(bande):
        canvas.setFillColor(colore_banda(i))
        canvas.rect(x, y_top - (i + 1) * bh, w, bh + 0.4, stroke=0, fill=1)


def _clip_arrotondato(canvas, x, y, w, h, r):
    p = canvas.beginPath()
    p.roundRect(x, y, w, h, r)
    canvas.clipPath(p, stroke=0, fill=0)


# --- cartella -------------------------------------------------------------------

def disegna_cartella(canvas, griglia, numero: int, serie: int, colore: Color | None = None,
                     titolo: str = "TOMBOLA DI MATEMATICA") -> None:
    """Disegna una cartella con origine in (0, 0) e dimensioni LARGHEZZA x ALTEZZA.

    griglia: 3x9 di interi (0 = casella vuota, con stella).
    """
    base = colore if colore is not None else COLORI[(numero - 1) % len(COLORI)]
    c = canvas
    c.saveState()

    # ombra, bordo dorato in rilievo
    c.setFillColor(NERO)
    c.setFillAlpha(0.28)
    c.roundRect(5.6693, -OMBRA_DY, _INT_W, _INT_H, 14.1732, stroke=0, fill=1)
    c.setFillAlpha(1)
    c.setFillColor(ORO_SCURO)
    c.roundRect(0, 0, LARGHEZZA, ALTEZZA, 15.3071, stroke=0, fill=1)
    c.setFillColor(ORO)
    c.roundRect(0.8504, 1.7007, 535.7480, 193.4646, 14.7402, stroke=0, fill=1)

    # corpo e testata
    c.saveState()
    _clip_arrotondato(c, _INT_X, _INT_Y, _INT_W, _INT_H, 13.0394)
    _sfumatura(c, _INT_X, _INT_TOP, _INT_W, _INT_H, 16, lambda i: _scala(base, 0.85 - i * 0.23 / 15))
    _sfumatura(c, _INT_X, _INT_TOP, _INT_W, _INT_TOP - _TESTATA_Y, 12, lambda i: _scala(base, 0.88 - 0.03 * i))
    c.setFillColor(BIANCO)
    c.setFillAlpha(0.1)
    c.rect(_INT_X, _CENTRO_TESTATA, _INT_W, _INT_TOP - _CENTRO_TESTATA, stroke=0, fill=1)
    c.restoreState()

    c.setStrokeColor(GIALLO)
    c.setLineWidth(0.7)
    c.line(5.1024, _TESTATA_Y, 532.3464, _TESTATA_Y)

    # lampadine della testata
    for i in range(21):
        x = 16.4409 + i * 25.22835
        for y, gialla in ((186.9448, i % 2 == 0), (156.3307, i % 2 == 1)):
            col = GIALLO if gialla else BIANCO
            c.setFillColor(col)
            c.setFillAlpha(0.28)
            _cerchio(c, x, y, 6.2504)
            c.setFillAlpha(1)
            _cerchio(c, x, y, 2.9764)
            c.setFillColor(BIANCO)
            c.setFillAlpha(0.9)
            _cerchio(c, x - 0.8929, y + 0.8929, 1.0417)
            c.setFillAlpha(1)

    # titolo con ombra "estrusa", stelle ai lati
    cx = LARGHEZZA / 2
    tw = stringWidth(titolo, FONT, 25)
    tx, ty = cx - tw / 2, 162.5669
    ombra_titolo = _scala(base, 0.434)
    for k in (4, 3, 2, 1):  # strati dell'ombra, ognuno con un filo giallo
        _testo(c, tx + 0.7937 * k, ty - 0.7937 * k, titolo, 25, ombra_titolo, GIALLO, 0.7)
    _testo(c, tx, ty, titolo, 25, BIANCO, ARANCIO, 1.1)
    for sx in (cx - tw / 2 - 25.5118, cx + tw / 2 + 25.5118):
        c.setFillColor(GIALLO)
        _stella(c, sx, _CENTRO_TESTATA, 10.2047, rotazione=5.7296)
        c.setFillColor(BIANCO)
        c.setFillAlpha(0.85)
        _stella(c, sx, _CENTRO_TESTATA, 4.5354, rotazione=5.7296)
        c.setFillAlpha(1)

    # etichette CARTELLA n / SERIE n
    sfondo_etichetta = _scala(base, 0.403)
    for testo, a_destra in ((f"CARTELLA {numero}", False), (f"SERIE {serie}", True)):
        w = stringWidth(testo, FONT, 9) + 19.8425
        x = 522.4252 - w if a_destra else 15.0236
        c.setFillColor(sfondo_etichetta)
        c.setStrokeColor(GIALLO)
        c.setLineWidth(0.6)
        c.roundRect(x, 163.1338, w, 17.0079, 8.5039, stroke=1, fill=1)
        _testo(c, x + 9.9213, 168.5196, testo, 9, BIANCO, GIALLO, 0.6)

    # caselle
    bordo = _scala(base, 0.9)
    for r in range(3):
        for col in range(9):
            x = _CELLA_X0 + col * _PASSO_X
            y = _CELLA_Y0 - r * _PASSO_Y
            n = int(griglia[r][col])
            _casella(c, x, y, n, base, bordo)

    c.restoreState()


def _casella(c, x, y, n, base, bordo):
    w, h = _CELLA_W, _CELLA_H
    c.setFillColor(NERO)
    c.setFillAlpha(0.3)
    c.roundRect(x + 1.1339, y - 1.1339, w, h, _CELLA_R, stroke=0, fill=1)
    c.setFillAlpha(1)

    c.saveState()
    _clip_arrotondato(c, x, y, w, h, _CELLA_R)
    if n:
        _sfumatura(c, x, y + h, w, h, 8, lambda i: _verso_bianco(base, 0.04 * i))
        lucido = 0.6
    else:
        _sfumatura(c, x, y + h, w, h, 8, lambda i: _verso_bianco(base, 0.38 + 0.3 * i / 7))
        lucido = 0.22
    c.setFillColor(BIANCO)
    c.setFillAlpha(lucido)
    c.rect(x, y + 0.55 * h, w, 0.45 * h, stroke=0, fill=1)
    c.restoreState()

    c.setStrokeColor(bordo)
    c.setLineWidth(0.8)
    c.roundRect(x, y, w, h, _CELLA_R, stroke=1, fill=0)

    cx, cy = x + w / 2, y + h / 2
    if n:
        s = str(n)
        tx = cx - stringWidth(s, FONT, 29) / 2
        _testo(c, tx - 0.8504, y + 10.1811, s, 29, BIANCO, bordo, 0.8, alpha=0.9)
        _testo(c, tx, y + 8.7638, s, 29, _scala(base, 0.72), bordo, 0.8)
    else:
        R = 0.4 * h
        c.setFillColor(_scala(base, 0.62))
        c.setFillAlpha(0.35)
        _stella(c, cx + 1.4173, cy - 1.4173, R)
        c.setFillAlpha(1)
        c.setFillColor(_scala(base, 0.92))
        _stella(c, cx, cy, R)
        c.setFillColor(_verso_bianco(base, 0.55))
        _stella(c, cx, cy, 0.62 * R)
        c.setFillColor(BIANCO)
        c.setFillAlpha(0.9)
        _stella(c, cx, cy, 0.3 * R)
        c.setFillAlpha(0.95)
        _scintilla(c, x + 43.8038, y + 31.8019, 5.6693)
        c.setFillAlpha(0.8)
        _scintilla(c, x + 9.1937, y + 9.3775, 3.4016)
        c.setFillAlpha(1)


# --- sfondo della pagina ------------------------------------------------------------

def disegna_sfondo(canvas, larghezza: float, altezza: float, rng: random.Random) -> None:
    """Fondo crema con coriandoli (pallini e stelline) sparsi."""
    c = canvas
    c.saveState()
    c.setFillColor(SFONDO_PAGINA)
    c.rect(0, 0, larghezza, altezza, stroke=0, fill=1)
    quanti = round(95 * larghezza * altezza / (595.2756 * 841.8898))
    for _ in range(quanti):
        c.setFillColor(rng.choice(COLORI))
        x, y = rng.uniform(5, larghezza - 5), rng.uniform(5, altezza - 5)
        if rng.random() < 0.47:
            c.setFillAlpha(0.5)
            _cerchio(c, x, y, rng.uniform(1.45, 2.85))
        else:
            c.setFillAlpha(0.55)
            _stella(c, x, y, rng.uniform(2.8, 6.2), rotazione=rng.uniform(0, 72))
    c.restoreState()
