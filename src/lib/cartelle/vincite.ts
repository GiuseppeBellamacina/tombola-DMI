/**
 * Vincite di una partita, ricalcolate da zero a partire dall'ordine di estrazione
 * (così non serve salvare nulla oltre ai numeri estratti).
 *
 * Regole: ambo, terno, quaterna e cinquina si fanno su una riga (2, 3, 4, 5 numeri
 * estratti nella stessa riga); la tombola con tutti i 15 numeri. Un premio scatta
 * quando una riga raggiunge esattamente quel numero di estratti, finché non sono
 * stati assegnati tutti i premi di quel tipo (il massimo lo sceglie l'utente; 0 =
 * premio non in palio). Se più cartelle lo fanno con lo stesso numero vincono tutte
 * (ex aequo), anche oltre il massimo.
 */
import type { Cartella } from './generatore.ts';

export const PREMI = ['ambo', 'terno', 'quaterna', 'cinquina', 'tombola'] as const;
export type Premio = (typeof PREMI)[number];

export type Limiti = Record<Premio, number> & { unaPerCartella: boolean };

export const LIMITI_PREDEFINITI: Limiti = { ambo: 1, terno: 1, quaterna: 1, cinquina: 1, tombola: 1, unaPerCartella: true };

export interface Vincita {
	premio: Premio;
	cartella: number;
	serie: number;
	riga: number | null; // 0-2, null per la tombola
	numeri: number[]; // numeri della riga (o della cartella) estratti
	estrazione: number; // 1 = primo numero estratto
	numero: number; // numero che ha fatto scattare la vincita
	exAequo: boolean;
}

export interface StatoPremi {
	vincite: Vincita[];
	assegnati: Record<Premio, number>;
}

const PER_RIGA: Record<number, Premio> = { 2: 'ambo', 3: 'terno', 4: 'quaterna', 5: 'cinquina' };

export function calcolaVincite(cartelle: Cartella[], estratti: number[], limiti: Limiti): StatoPremi {
	const dove = new Map<number, [number, number][]>(); // numero -> [cartella (indice), riga]
	cartelle.forEach((c, i) => c.righe.forEach((r, ri) => r.forEach((n) => {
		if (n) dove.set(n, [...(dove.get(n) ?? []), [i, ri]]);
	})));
	const perRiga = cartelle.map(() => [0, 0, 0]);
	const totale = cartelle.map(() => 0);
	const assegnati = Object.fromEntries(PREMI.map((p) => [p, 0])) as Record<Premio, number>;
	const giaVinto = new Set<string>(); // `${premio}:${indice cartella}`
	const vincite: Vincita[] = [];
	const visti = new Set<number>();

	estratti.forEach((numero, k) => {
		visti.add(numero);
		const candidati = new Map<Premio, { i: number; riga: number | null }[]>();
		const aggiungi = (p: Premio, i: number, riga: number | null) => candidati.set(p, [...(candidati.get(p) ?? []), { i, riga }]);
		for (const [i, r] of dove.get(numero) ?? []) {
			const v = ++perRiga[i][r];
			if (PER_RIGA[v]) aggiungi(PER_RIGA[v], i, r);
			if (++totale[i] === 15) aggiungi('tombola', i, null);
		}
		for (const premio of PREMI) {
			const lista = candidati.get(premio);
			if (!lista || assegnati[premio] >= limiti[premio]) continue;
			const vincitori: { i: number; riga: number | null }[] = [];
			for (const c of lista) {
				const chiave = `${premio}:${c.i}`;
				if (limiti.unaPerCartella && giaVinto.has(chiave)) continue;
				if (vincitori.some((v) => v.i === c.i)) continue; // due righe della stessa cartella insieme: un premio
				vincitori.push(c);
			}
			for (const c of vincitori) {
				giaVinto.add(`${premio}:${c.i}`);
				const card = cartelle[c.i];
				const celle = c.riga === null ? card.righe.flat() : card.righe[c.riga];
				vincite.push({
					premio, cartella: card.cartella, serie: card.serie, riga: c.riga,
					numeri: celle.filter((n) => n && visti.has(n)), estrazione: k + 1, numero, exAequo: vincitori.length > 1
				});
			}
			assegnati[premio] += vincitori.length;
		}
	});
	return { vincite, assegnati };
}
