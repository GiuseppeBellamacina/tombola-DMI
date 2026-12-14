/** Dalle cartelle al PDF: scelta dell'impaginazione e disegno di tutte le pagine. */
import type { Cartella } from './generatore.ts';
import { impagina, MM, scalaMassima, type Impaginazione, type ParametriPagina } from './impaginazione.ts';
import { DocumentoPdf } from './pdf.ts';
import { Rng } from './rng.ts';
import { disegnaCartella, disegnaSfondo, INGOMBRO, LARGHEZZA, OMBRA_DY } from './stile.ts';

export interface OpzioniStampa extends ParametriPagina {
	/** 'auto': più cartelle possibili con larghezza >= larghezzaMinMm, poi ingrandite al massimo */
	modo: 'auto' | 'perPagina' | 'larghezza';
	perPagina: number;
	larghezzaMm: number;
	larghezzaMinMm: number;
	titolo: string;
}

export const STAMPA_PREDEFINITA: OpzioniStampa = {
	modo: 'auto', perPagina: 8, larghezzaMm: 190, larghezzaMinMm: 110,
	formato: 'A4', margineMm: 5, spazioMm: 2, titolo: 'TOMBOLA DI MATEMATICA'
};

const larghezzaOriginaleMm = LARGHEZZA / MM;

export function scegliImpaginazione(o: OpzioniStampa): Impaginazione {
	let scala: number;
	if (o.modo === 'larghezza') scala = o.larghezzaMm / larghezzaOriginaleMm;
	else if (o.modo === 'perPagina') scala = scalaMassima(INGOMBRO, o.perPagina, o);
	else {
		const quante = impagina(INGOMBRO, o.larghezzaMinMm / larghezzaOriginaleMm, o).posti.length;
		if (!quante) throw new Error('con questa larghezza minima non entra nessuna cartella nella pagina');
		scala = scalaMassima(INGOMBRO, quante, o);
	}
	const imp = impagina(INGOMBRO, scala, o);
	if (!imp.posti.length) throw new Error('con queste dimensioni non entra nessuna cartella nella pagina');
	if (o.modo === 'perPagina') imp.posti = imp.posti.slice(0, o.perPagina);
	return imp;
}

export function descriviImpaginazione(imp: Impaginazione, formato: string): string {
	const ruotate = imp.posti.filter((p) => p.ruotata).length;
	const orient = imp.pagina[0] > imp.pagina[1] ? 'orizzontale' : 'verticale';
	return `${imp.posti.length} per pagina ${formato} ${orient}${ruotate ? ` (${ruotate} ruotate)` : ''}, larghezza ${Math.round((LARGHEZZA * imp.scala) / MM)} mm`;
}

export async function creaPdf(cartelle: Cartella[], o: OpzioniStampa, seme: number,
	progresso: (f: number) => void = () => {}): Promise<Uint8Array> {
	const imp = scegliImpaginazione(o);
	const doc = new DocumentoPdf();
	const rng = new Rng(seme ^ 0x5bd1e995);
	const s = imp.scala, fh = INGOMBRO[1];
	const per = imp.posti.length;
	for (let inizio = 0; inizio < cartelle.length; inizio += per) {
		const p = doc.nuovaPagina(...imp.pagina);
		disegnaSfondo(p, rng);
		imp.posti.forEach((posto, i) => {
			const c = cartelle[inizio + i];
			if (!c) return;
			p.saveState();
			if (posto.ruotata) { p.translate(posto.x + s * fh, posto.y); p.rotate(90); }
			else p.translate(posto.x, posto.y);
			p.scale(s, s);
			p.translate(0, OMBRA_DY);
			disegnaCartella(p, c.righe, c.cartella, c.serie, o.titolo);
			p.restoreState();
		});
		progresso(Math.min(1, (inizio + per) / cartelle.length) * 0.7);
	}
	const out = await doc.salva();
	progresso(1);
	return out;
}
