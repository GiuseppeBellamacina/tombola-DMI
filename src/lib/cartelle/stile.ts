/**
 * Disegno delle cartelle nello stile "TOMBOLA DI MATEMATICA" (stesse misure di cartelle/stile.py,
 * ricavate dal PDF originale). Coordinate in punti, origine nell'angolo in basso a
 * sinistra del bordo dorato; l'ombra sporge di OMBRA_DX a destra e OMBRA_DY in basso.
 */
import type { Griglia } from './generatore.ts';
import { larghezzaTesto, type Pagina, type Rgb } from './pdf.ts';
import type { Rng } from './rng.ts';

const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;

export const COLORI = ['#e63946', '#f4a100', '#2a9d8f', '#3a7bd5', '#8e44ad', '#ec6fa5'].map(hex);
const SFONDO_PAGINA = hex('#fff8ec');
const GIALLO = hex('#ffe066');
const ORO = hex('#ffc72c');
const ORO_SCURO = hex('#b07a00');
const ARANCIO = hex('#ffb703');
const BIANCO: Rgb = [1, 1, 1];
const NERO: Rgb = [0, 0, 0];

export const LARGHEZZA = 537.4488;
export const ALTEZZA = 195.1653;
export const OMBRA_DX = 1.1339;
export const OMBRA_DY = 1.1339;
export const INGOMBRO: [number, number] = [LARGHEZZA + OMBRA_DX, ALTEZZA + OMBRA_DY];

const INT_X = 2.2677, INT_Y = 2.2677, INT_W = 532.9134, INT_H = 190.6299;
const INT_TOP = INT_Y + INT_H;
const TESTATA_Y = 150.378;
const CENTRO_TESTATA = 171.6378;
const CELLA_X0 = 12.8976, CELLA_Y0 = 100.6771, CELLA_W = 54.0787, CELLA_H = 40.7717;
const PASSO_X = 57.1969, PASSO_Y = 43.8898, CELLA_R = 5.6693;

const scala = (c: Rgb, k: number): Rgb => c.map((v) => Math.min(1, v * k)) as Rgb;
const versoBianco = (c: Rgb, t: number): Rgb => c.map((v) => 1 - t * (1 - v)) as Rgb;

function stella(p: Pagina, cx: number, cy: number, R: number, rapporto = 0.45, rotazione = 0) {
	const pts: [number, number][] = [];
	for (let k = 0; k < 10; k++) {
		const r = k % 2 ? R * rapporto : R;
		const a = ((90 + rotazione + k * 36) * Math.PI) / 180;
		pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
	}
	p.polygon(pts);
}

function scintilla(p: Pagina, cx: number, cy: number, s: number) {
	const k = 0.12728 * s;
	p.polygon(([[0, s], [-k, k], [-s, 0], [-k, -k], [0, -s], [k, -k], [s, 0], [k, k]] as [number, number][]).map(([x, y]) => [cx + x, cy + y]));
}

function testo(p: Pagina, x: number, y: number, s: string, size: number, riemp: Rgb, contorno?: Rgb, spessore = 0, alpha = 1) {
	p.setFillColor(riemp);
	p.setFillAlpha(alpha);
	if (contorno) { p.setStrokeColor(contorno); p.setLineWidth(spessore); }
	p.text(x, y, s, size, !!contorno);
	if (alpha !== 1) p.setFillAlpha(1);
}

function sfumatura(p: Pagina, x: number, yTop: number, w: number, hTot: number, bande: number, colore: (i: number) => Rgb) {
	const bh = hTot / bande;
	for (let i = 0; i < bande; i++) {
		p.setFillColor(colore(i));
		p.rect(x, yTop - (i + 1) * bh, w, bh + 0.4);
	}
}

export function disegnaCartella(p: Pagina, griglia: Griglia, numero: number, serie: number, titolo = 'TOMBOLA DI MATEMATICA') {
	const base = COLORI[(numero - 1) % COLORI.length];
	p.saveState();

	p.setFillColor(NERO);
	p.setFillAlpha(0.28);
	p.roundRect(5.6693, -OMBRA_DY, INT_W, INT_H, 14.1732);
	p.setFillAlpha(1);
	p.setFillColor(ORO_SCURO);
	p.roundRect(0, 0, LARGHEZZA, ALTEZZA, 15.3071);
	p.setFillColor(ORO);
	p.roundRect(0.8504, 1.7007, 535.748, 193.4646, 14.7402);

	p.saveState();
	p.clipRoundRect(INT_X, INT_Y, INT_W, INT_H, 13.0394);
	sfumatura(p, INT_X, INT_TOP, INT_W, INT_H, 16, (i) => scala(base, 0.85 - (i * 0.23) / 15));
	sfumatura(p, INT_X, INT_TOP, INT_W, INT_TOP - TESTATA_Y, 12, (i) => scala(base, 0.88 - 0.03 * i));
	p.setFillColor(BIANCO);
	p.setFillAlpha(0.1);
	p.rect(INT_X, CENTRO_TESTATA, INT_W, INT_TOP - CENTRO_TESTATA);
	p.restoreState();

	p.setStrokeColor(GIALLO);
	p.setLineWidth(0.7);
	p.line(5.1024, TESTATA_Y, 532.3464, TESTATA_Y);

	for (let i = 0; i < 21; i++) {
		const x = 16.4409 + i * 25.22835;
		for (const [y, gialla] of [[186.9448, i % 2 === 0], [156.3307, i % 2 === 1]] as [number, boolean][]) {
			p.setFillColor(gialla ? GIALLO : BIANCO);
			p.setFillAlpha(0.28);
			p.circle(x, y, 6.2504);
			p.setFillAlpha(1);
			p.circle(x, y, 2.9764);
			p.setFillColor(BIANCO);
			p.setFillAlpha(0.9);
			p.circle(x - 0.8929, y + 0.8929, 1.0417);
			p.setFillAlpha(1);
		}
	}

	const cx = LARGHEZZA / 2;
	const tw = larghezzaTesto(titolo, 25);
	const tx = cx - tw / 2, ty = 162.5669;
	const ombra = scala(base, 0.434);
	for (const k of [4, 3, 2, 1]) testo(p, tx + 0.7937 * k, ty - 0.7937 * k, titolo, 25, ombra, GIALLO, 0.7);
	testo(p, tx, ty, titolo, 25, BIANCO, ARANCIO, 1.1);
	for (const sx of [cx - tw / 2 - 25.5118, cx + tw / 2 + 25.5118]) {
		p.setFillColor(GIALLO);
		stella(p, sx, CENTRO_TESTATA, 10.2047, 0.45, 5.7296);
		p.setFillColor(BIANCO);
		p.setFillAlpha(0.85);
		stella(p, sx, CENTRO_TESTATA, 4.5354, 0.45, 5.7296);
		p.setFillAlpha(1);
	}

	const sfondoEtichetta = scala(base, 0.403);
	for (const [s, destra] of [[`CARTELLA ${numero}`, false], [`SERIE ${serie}`, true]] as [string, boolean][]) {
		const w = larghezzaTesto(s, 9) + 19.8425;
		const x = destra ? 522.4252 - w : 15.0236;
		p.setFillColor(sfondoEtichetta);
		p.setStrokeColor(GIALLO);
		p.setLineWidth(0.6);
		p.roundRect(x, 163.1338, w, 17.0079, 8.5039, true, true);
		testo(p, x + 9.9213, 168.5196, s, 9, BIANCO, GIALLO, 0.6);
	}

	const bordo = scala(base, 0.9);
	for (let r = 0; r < 3; r++)
		for (let c = 0; c < 9; c++) casella(p, CELLA_X0 + c * PASSO_X, CELLA_Y0 - r * PASSO_Y, griglia[r][c], base, bordo);
	p.restoreState();
}

function casella(p: Pagina, x: number, y: number, n: number, base: Rgb, bordo: Rgb) {
	const w = CELLA_W, h = CELLA_H;
	p.setFillColor(NERO);
	p.setFillAlpha(0.3);
	p.roundRect(x + 1.1339, y - 1.1339, w, h, CELLA_R);
	p.setFillAlpha(1);

	p.saveState();
	p.clipRoundRect(x, y, w, h, CELLA_R);
	if (n) sfumatura(p, x, y + h, w, h, 8, (i) => versoBianco(base, 0.04 * i));
	else sfumatura(p, x, y + h, w, h, 8, (i) => versoBianco(base, 0.38 + (0.3 * i) / 7));
	p.setFillColor(BIANCO);
	p.setFillAlpha(n ? 0.6 : 0.22);
	p.rect(x, y + 0.55 * h, w, 0.45 * h);
	p.restoreState();

	p.setStrokeColor(bordo);
	p.setLineWidth(0.8);
	p.roundRect(x, y, w, h, CELLA_R, true, false);

	const cx = x + w / 2, cy = y + h / 2;
	if (n) {
		const s = String(n);
		const tx = cx - larghezzaTesto(s, 29) / 2;
		testo(p, tx - 0.8504, y + 10.1811, s, 29, BIANCO, bordo, 0.8, 0.9);
		testo(p, tx, y + 8.7638, s, 29, scala(base, 0.72), bordo, 0.8);
	} else {
		const R = 0.4 * h;
		p.setFillColor(scala(base, 0.62));
		p.setFillAlpha(0.35);
		stella(p, cx + 1.4173, cy - 1.4173, R);
		p.setFillAlpha(1);
		p.setFillColor(scala(base, 0.92));
		stella(p, cx, cy, R);
		p.setFillColor(versoBianco(base, 0.55));
		stella(p, cx, cy, 0.62 * R);
		p.setFillColor(BIANCO);
		p.setFillAlpha(0.9);
		stella(p, cx, cy, 0.3 * R);
		p.setFillAlpha(0.95);
		scintilla(p, x + 43.8038, y + 31.8019, 5.6693);
		p.setFillAlpha(0.8);
		scintilla(p, x + 9.1937, y + 9.3775, 3.4016);
		p.setFillAlpha(1);
	}
}

export function disegnaSfondo(p: Pagina, rng: Rng) {
	const { larghezza: W, altezza: H } = p;
	p.saveState();
	p.setFillColor(SFONDO_PAGINA);
	p.rect(0, 0, W, H);
	const quanti = Math.round((95 * W * H) / (595.2756 * 841.8898));
	const u = (a: number, b: number) => a + rng.next() * (b - a);
	for (let i = 0; i < quanti; i++) {
		p.setFillColor(rng.choice(COLORI));
		const x = u(5, W - 5), y = u(5, H - 5);
		if (rng.next() < 0.47) {
			p.setFillAlpha(0.5);
			p.circle(x, y, u(1.45, 2.85));
		} else {
			p.setFillAlpha(0.55);
			stella(p, x, y, u(2.8, 6.2), 0.45, u(0, 72));
		}
	}
	p.restoreState();
}
