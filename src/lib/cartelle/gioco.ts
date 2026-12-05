/**
 * Quali cartelle del file stanno davvero giocando (es. ne sono state stampate 100
 * ma vendute 70): le vincite si calcolano solo su queste.
 */
import type { Cartella } from './generatore.ts';

export type InGioco =
	| { modo: 'tutte' }
	| { modo: 'prime'; quante: number } // le prime N per numero di cartella
	| { modo: 'elenco'; testo: string }; // es. "1-50, 61-80, 95"

export interface Scelta {
	cartelle: Cartella[]; // quelle in gioco, nell'ordine del file
	errore: string; // testo non valido: in quel caso giocano tutte
	mancanti: number[]; // numeri indicati che nel file non ci sono
}

/** "1-50, 61-80 95" -> numeri; errore se il testo non si capisce. */
export function leggiElenco(testo: string): { numeri: Set<number>; errore: string } {
	const numeri = new Set<number>();
	const pezzi = testo.split(/[\s,;]+/).filter(Boolean);
	for (const p of pezzi) {
		const m = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(p);
		if (!m) return { numeri, errore: `non capisco «${p}»: scrivi numeri o intervalli, es. 1-50, 61-80` };
		const a = Number(m[1]), b = m[2] === undefined ? a : Number(m[2]);
		if (a < 1 || b < a) return { numeri, errore: `intervallo non valido: «${p}»` };
		if (b - a > 100000) return { numeri, errore: `intervallo troppo grande: «${p}»` };
		for (let n = a; n <= b; n++) numeri.add(n);
	}
	return { numeri, errore: '' };
}

export function scegli(cartelle: Cartella[], g: InGioco): Scelta {
	if (g.modo === 'tutte') return { cartelle, errore: '', mancanti: [] };
	if (g.modo === 'prime') {
		const n = g.quante;
		if (!Number.isInteger(n) || n < 1) return { cartelle, errore: 'indica quante cartelle giocano (almeno 1)', mancanti: [] };
		const ordinate = cartelle.map((c) => c.cartella).sort((a, b) => a - b);
		if (n >= ordinate.length) return { cartelle, errore: n > ordinate.length ? `nel file ci sono solo ${ordinate.length} cartelle` : '', mancanti: [] };
		const ultima = ordinate[n - 1];
		return { cartelle: cartelle.filter((c) => c.cartella <= ultima), errore: '', mancanti: [] };
	}
	const { numeri, errore } = leggiElenco(g.testo);
	if (errore) return { cartelle, errore, mancanti: [] };
	if (!numeri.size) return { cartelle, errore: 'scrivi quali cartelle giocano, es. 1-70', mancanti: [] };
	const presenti = new Set(cartelle.map((c) => c.cartella));
	const mancanti = [...numeri].filter((n) => !presenti.has(n)).sort((a, b) => a - b);
	return { cartelle: cartelle.filter((c) => numeri.has(c.cartella)), errore: '', mancanti };
}

/** [1,2,3,5,7,8] -> "1–3, 5, 7–8" */
export function intervalli(numeri: number[]): string {
	const s = [...new Set(numeri)].sort((a, b) => a - b);
	const out: string[] = [];
	for (let i = 0; i < s.length; ) {
		let j = i;
		while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
		out.push(i === j ? `${s[i]}` : `${s[i]}–${s[j]}`);
		i = j + 1;
	}
	return out.join(', ');
}
