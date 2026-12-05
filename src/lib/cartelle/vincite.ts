/**
 * Vincite di una partita, ricalcolate da zero a partire dall'ordine di estrazione
 * (così non serve salvare nulla oltre ai numeri estratti).
 *
 * Regole: ambo, terno, quaterna e cinquina si fanno con 2, 3, 4, 5 numeri estratti
 * CONSECUTIVI nella stessa riga, cioè non separati da numeri non ancora estratti (le
 * caselle vuote non contano). La tombola con tutti i 15 numeri: il numero che
 * completa la cartella dà solo la tombola, anche se chiude una riga (se la tombola
 * è già assegnata vale invece il premio di riga). Un premio scatta
 * quando la sequenza più lunga di una riga arriva a quella lunghezza; se un numero
 * unisce due sequenze (es. da 2 a 4) si concorre solo al premio più alto ancora
 * disponibile fra quelli raggiunti (la quaterna, o il terno se la quaterna è già
 * stata assegnata); i premi saltati si possono vincere dopo con un'altra riga. Ogni premio si assegna finché non si arriva al massimo
 * scelto dall'utente (0 = premio non in palio); se più cartelle lo fanno con lo stesso
 * numero vincono tutte (ex aequo), anche oltre il massimo.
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
	numeri: number[]; // numeri estratti consecutivi che fanno il premio (tutti i 15 per la tombola)
	estrazione: number; // 1 = primo numero estratto
	numero: number; // numero che ha fatto scattare la vincita
	exAequo: boolean;
}

export interface StatoPremi {
	vincite: Vincita[];
	assegnati: Record<Premio, number>;
}

const PER_RIGA: Record<number, Premio> = { 2: 'ambo', 3: 'terno', 4: 'quaterna', 5: 'cinquina' };

/** Sequenza di numeri estratti consecutivi che contiene la posizione `pos`. */
function sequenza(numeri: number[], presi: Uint8Array, pos: number): number[] {
	let a = pos, b = pos;
	while (a > 0 && presi[a - 1]) a--;
	while (b < numeri.length - 1 && presi[b + 1]) b++;
	return numeri.slice(a, b + 1);
}

export function calcolaVincite(cartelle: Cartella[], estratti: number[], limiti: Limiti): StatoPremi {
	// per ogni riga i suoi numeri in ordine (senza caselle vuote) e quali sono stati estratti
	const righe = cartelle.map((c) => c.righe.map((r) => r.filter((n) => n)));
	const presi = righe.map((rr) => rr.map((r) => new Uint8Array(r.length)));
	const migliore = cartelle.map(() => [0, 0, 0]); // sequenza più lunga di ogni riga
	const dove = new Map<number, [number, number, number][]>(); // numero -> [cartella (indice), riga, posizione]
	righe.forEach((rr, i) => rr.forEach((r, ri) => r.forEach((n, k) => dove.set(n, [...(dove.get(n) ?? []), [i, ri, k]]))));
	const totale = cartelle.map(() => 0);
	const assegnati = Object.fromEntries(PREMI.map((p) => [p, 0])) as Record<Premio, number>;
	const giaVinto = new Set<string>(); // `${premio}:${indice cartella}`
	const vincite: Vincita[] = [];
	const visti = new Set<number>();

	estratti.forEach((numero, k) => {
		visti.add(numero);
		const candidati = new Map<Premio, { i: number; riga: number | null; numeri: number[] }[]>();
		const aggiungi = (p: Premio, i: number, riga: number | null, numeri: number[]) =>
			candidati.set(p, [...(candidati.get(p) ?? []), { i, riga, numeri }]);
		for (const [i, r, pos] of dove.get(numero) ?? []) {
			presi[i][r][pos] = 1;
			const seq = sequenza(righe[i][r], presi[i][r], pos);
			const prima = migliore[i][r];
			migliore[i][r] = Math.max(prima, seq.length);
			// cartella completa: solo la tombola (se ancora in palio), non anche il premio di riga
			if (++totale[i] === 15 && assegnati.tombola < limiti.tombola) {
				aggiungi('tombola', i, null, righe[i].flat());
				continue;
			}
			if (seq.length > prima) {
				// solo il premio più alto raggiunto ancora disponibile per questa cartella
				for (let lung = seq.length; lung > Math.max(1, prima); lung--) {
					const p = PER_RIGA[lung];
					if (assegnati[p] < limiti[p] && !(limiti.unaPerCartella && giaVinto.has(`${p}:${i}`))) {
						aggiungi(p, i, r, seq);
						break;
					}
				}
			}
		}
		for (const premio of PREMI) {
			const lista = candidati.get(premio);
			if (!lista || assegnati[premio] >= limiti[premio]) continue;
			const vincitori: typeof lista = [];
			for (const c of lista) {
				if (limiti.unaPerCartella && giaVinto.has(`${premio}:${c.i}`)) continue;
				if (vincitori.some((v) => v.i === c.i)) continue;
				vincitori.push(c);
			}
			for (const c of vincitori) {
				giaVinto.add(`${premio}:${c.i}`);
				const card = cartelle[c.i];
				vincite.push({
					premio, cartella: card.cartella, serie: card.serie, riga: c.riga,
					numeri: c.numeri, estrazione: k + 1, numero, exAequo: vincitori.length > 1
				});
			}
			assegnati[premio] += vincitori.length;
		}
	});
	return { vincite, assegnati };
}
