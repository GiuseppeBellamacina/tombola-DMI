/**
 * Generazione dei numeri delle cartelle (stesso algoritmo di cartelle/generatore.py).
 *
 * Le cartelle sono in serie da 6: ogni serie contiene tutti i numeri 1-90 una
 * volta, ogni cartella ha 3 righe da 5 numeri e ogni colonna è una decina
 * (1-9, 10-19, ..., 80-90) con 1-3 numeri in ordine crescente.
 *
 * Fasi: 1) costruzione (ogni serie è la migliore fra alcune casuali);
 * 2) bilanciamento: simulated annealing che scambia due numeri della stessa
 * decina fra due cartelle della stessa serie minimizzando la somma dei
 * quadrati dei numeri in comune fra tutte le coppie di cartelle (con
 * penalità crescente per 4+ in comune); 3) righe: a chi condivide ancora un
 * terno si cambia la disposizione delle caselle (stessi numeri, righe diverse).
 *
 * Con `esistenti` le cartelle già create restano fisse: le nuove vengono
 * generate in serie nuove e rese diverse sia fra loro sia da quelle vecchie.
 */
import { Rng } from './rng.ts';

export type Griglia = number[][]; // 3 righe x 9 colonne, 0 = casella vuota

export interface Cartella {
	cartella: number;
	serie: number;
	righe: Griglia;
}

export const RIGHE = 3;
export const COLONNE = 9;
export const PER_SERIE = 6;

export const colonnaDi = (n: number) => Math.min(Math.floor(n / 10), COLONNE - 1);
const NUMERI_PER_COLONNA: number[][] = Array.from({ length: COLONNE }, (_, c) =>
	Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => colonnaDi(n) === c)
);

// --- pesi del costo di somiglianza fra due cartelle --------------------------------
const QUADRATO = Array.from({ length: 16 }, (_, k) => k * k);
const CODA = [0, 0, 0, 0, 3, 80, 600, 3000, 10000, ...Array(7).fill(30000)];
const PESO_COMUNI = QUADRATO.map((q, k) => q + CODA[k]);
const PESO_RIGA = [0, 0, 1, 300, 3000, 10000];
const PESO_SIMILI = Array.from({ length: 61 }, (_, k) => 3 * Math.max(0, k / 2 - 9) ** 2);
const PESO_SCHEMA = Array.from({ length: 28 }, (_, k) => 4 * Math.max(0, k - 12) ** 2);

// --- serie valide -------------------------------------------------------------------

function conteggiSerie(rng: Rng): number[][] {
	const dim = NUMERI_PER_COLONNA.map((c) => c.length);
	for (;;) {
		const m = Array.from({ length: PER_SERIE }, () => Array(COLONNE).fill(1));
		const bisogno = Array(PER_SERIE).fill(15 - COLONNE);
		let ok = true;
		const ordine = Array.from({ length: COLONNE }, (_, c) => [c, -dim[c], rng.next()])
			.sort((a, b) => a[1] - b[1] || a[2] - b[2])
			.map((x) => x[0]);
		for (const c of ordine) {
			for (let e = 0; e < dim[c] - PER_SERIE && ok; e++) {
				const cand = [...Array(PER_SERIE).keys()].filter((k) => m[k][c] < 3 && bisogno[k] > 0);
				if (!cand.length) ok = false;
				else {
					const k = cand[rng.weighted(cand.map((k) => bisogno[k]))];
					m[k][c]++;
					bisogno[k]--;
				}
			}
			if (!ok) break;
		}
		if (ok && bisogno.every((b) => b === 0)) return m;
	}
}

/** Schema 3x9 (true = casella piena) con cont[c] numeri in colonna c e 5 per riga. */
export function schemaCartella(cont: number[], rng: Rng): boolean[][] {
	for (;;) {
		const s = Array.from({ length: RIGHE }, () => Array(COLONNE).fill(false));
		const cap = [5, 5, 5];
		let ok = true;
		const ordine = Array.from({ length: COLONNE }, (_, c) => [c, -cont[c], rng.next()])
			.sort((a, b) => a[1] - b[1] || a[2] - b[2])
			.map((x) => x[0]);
		for (const c of ordine) {
			const cand = [0, 1, 2].filter((r) => cap[r] > 0);
			if (cand.length < cont[c]) { ok = false; break; }
			const pesi = cand.map((r) => cap[r] + rng.next());
			for (let k = 0; k < cont[c]; k++) {
				const i = rng.weighted(pesi);
				const r = cand[i];
				s[r][c] = true;
				cap[r]--;
				cand.splice(i, 1);
				pesi.splice(i, 1);
			}
		}
		if (ok && cap.every((v) => v === 0)) return s;
	}
}

function riempi(schema: boolean[][], colonne: number[][]): Griglia {
	const g = Array.from({ length: RIGHE }, () => Array(COLONNE).fill(0));
	for (let c = 0; c < COLONNE; c++) {
		const nums = [...colonne[c]].sort((a, b) => a - b);
		let i = 0;
		for (let r = 0; r < RIGHE; r++) if (schema[r][c]) g[r][c] = nums[i++];
	}
	return g;
}

export function generaSerie(rng: Rng): Griglia[] {
	const cont = conteggiSerie(rng);
	const schemi = cont.map((cc) => schemaCartella(cc, rng));
	const colonne: number[][][] = Array.from({ length: PER_SERIE }, () => Array.from({ length: COLONNE }, () => []));
	for (let c = 0; c < COLONNE; c++) {
		const nums = rng.shuffle([...NUMERI_PER_COLONNA[c]]);
		let i = 0;
		for (let k = 0; k < PER_SERIE; k++) for (let j = 0; j < cont[k][c]; j++) colonne[k][c].push(nums[i++]);
	}
	return schemi.map((s, k) => riempi(s, colonne[k]));
}

/** Messaggio d'errore se la cartella non rispetta le regole, altrimenti null. */
export function erroreCartella(g: unknown): string | null {
	if (!Array.isArray(g) || g.length !== RIGHE) return 'servono 3 righe';
	for (const riga of g) {
		if (!Array.isArray(riga) || riga.length !== COLONNE || !riga.every((v) => Number.isInteger(v) && v >= 0 && v <= 90))
			return 'ogni riga deve avere 9 caselle con numeri da 0 (vuota) a 90';
		if (riga.filter((v) => v > 0).length !== 5) return 'ogni riga deve avere 5 numeri';
	}
	const visti = new Set<number>();
	for (let c = 0; c < COLONNE; c++) {
		const col = g.map((r) => r[c]).filter((v) => v > 0);
		if (col.length < 1 || col.length > 3) return 'ogni colonna deve avere da 1 a 3 numeri';
		if (col.some((n) => colonnaDi(n) !== c)) return 'un numero è nella colonna (decina) sbagliata';
		if (col.some((n, i) => i > 0 && n <= col[i - 1])) return 'i numeri di una colonna devono crescere dall\'alto in basso';
		for (const n of col) visti.add(n);
	}
	return visti.size === 15 ? null : 'numeri ripetuti';
}

// --- rappresentazione per il calcolo dei costi ---------------------------------------

interface Vett {
	nums: number[];
	mem: Uint8Array; // 91: 1 se il numero c'è
	dil: Uint8Array; // 91: 1 se il numero o un suo vicino (stessa decina) c'è
	riga: Int8Array; // 91: riga del numero, -1
	pat: Uint8Array; // 27: caselle piene
}

function vettori(g: Griglia): Vett {
	const mem = new Uint8Array(91), dil = new Uint8Array(91), pat = new Uint8Array(27);
	const riga = new Int8Array(91).fill(-1);
	const nums: number[] = [];
	for (let r = 0; r < RIGHE; r++)
		for (let c = 0; c < COLONNE; c++) {
			const n = g[r][c];
			if (!n) continue;
			nums.push(n);
			mem[n] = 1;
			riga[n] = r;
			pat[r * COLONNE + c] = 1;
		}
	for (const n of nums) {
		dil[n] = 1;
		if (n > 1 && colonnaDi(n - 1) === colonnaDi(n)) dil[n - 1] = 1;
		if (n < 90 && colonnaDi(n + 1) === colonnaDi(n)) dil[n + 1] = 1;
	}
	return { nums, mem, dil, riga, pat };
}

interface Dettaglio {
	comuni: number;
	simili: number;
	maxRiga: number;
	ambi: number;
	terni: number;
}

function confronta(a: Vett, b: Vett): Dettaglio & { costo: number } {
	let comuni = 0, simili = 0;
	const rr = new Int8Array(9);
	for (const x of a.nums) {
		simili += b.dil[x];
		if (b.mem[x]) {
			comuni++;
			rr[a.riga[x] * 3 + b.riga[x]]++;
		}
	}
	for (const x of b.nums) simili += a.dil[x];
	let costoRighe = 0, maxRiga = 0, ambi = 0, terni = 0;
	for (const v of rr) {
		costoRighe += PESO_RIGA[v];
		if (v > maxRiga) maxRiga = v;
		if (v === 2) ambi++;
		if (v >= 3) terni++;
	}
	let sch = 0;
	for (let i = 0; i < 27; i++) sch += a.pat[i] & b.pat[i];
	const costo = PESO_COMUNI[comuni] + PESO_SIMILI[simili] + costoRighe + PESO_SCHEMA[sch];
	return { comuni, simili, maxRiga, ambi, terni, costo };
}

export interface Statistiche {
	cartelle: number;
	coppie: number;
	maxComuni: number;
	mediaComuni: number;
	istogramma: Record<number, number>;
	maxComuniRiga: number;
	righeConAmbo: number;
	righeConTerno: number;
	maxSimili: number;
}

export interface Opzioni {
	n: number; // cartelle nuove
	seme: number;
	intensita?: number;
	candidati?: number;
	esistenti?: Cartella[]; // restano invariate
	progresso?: (fase: string, frazione: number) => void;
}

export interface Risultato {
	nuove: Cartella[];
	statistiche: Statistiche;
}

export function statistiche(cartelle: Cartella[]): Statistiche {
	const v = cartelle.map((c) => vettori(c.righe));
	const isto: Record<number, number> = {};
	let coppie = 0, somma = 0, maxComuni = 0, maxRiga = 0, ambi = 0, terni = 0, maxSimili = 0;
	for (let i = 0; i < v.length; i++)
		for (let j = i + 1; j < v.length; j++) {
			if (cartelle[i].serie === cartelle[j].serie) continue;
			const d = confronta(v[i], v[j]);
			coppie++;
			somma += d.comuni;
			isto[d.comuni] = (isto[d.comuni] ?? 0) + 1;
			maxComuni = Math.max(maxComuni, d.comuni);
			maxRiga = Math.max(maxRiga, d.maxRiga);
			maxSimili = Math.max(maxSimili, d.simili / 2);
			ambi += d.ambi;
			terni += d.terni;
		}
	return {
		cartelle: cartelle.length, coppie, maxComuni, mediaComuni: coppie ? somma / coppie : 0, istogramma: isto,
		maxComuniRiga: maxRiga, righeConAmbo: ambi, righeConTerno: terni, maxSimili
	};
}

export function generaCartelle(o: Opzioni): Risultato {
	const rng = new Rng(o.seme);
	const intensita = o.intensita ?? 1;
	const candidati = o.candidati ?? 8;
	const prog = o.progresso ?? (() => {});
	const esistenti = o.esistenti ?? [];
	if (!(o.n >= 1)) throw new Error('serve almeno una cartella');

	// indici interni: prima le esistenti (fisse), poi le serie nuove complete (6 cartelle ciascuna)
	const mappaSerie = new Map<number, number>();
	for (const c of esistenti) if (!mappaSerie.has(c.serie)) mappaSerie.set(c.serie, mappaSerie.size);
	const NE = esistenti.length;
	const SE = mappaSerie.size;
	const nuoveSerie = Math.ceil(o.n / PER_SERIE);
	const NS = SE + nuoveSerie;
	const M = NE + nuoveSerie * PER_SERIE;
	const serieDi = new Int32Array(M);
	const attiva = new Uint8Array(M);
	const griglie: Griglia[] = [];
	esistenti.forEach((c, i) => {
		serieDi[i] = mappaSerie.get(c.serie)!;
		attiva[i] = 1;
		griglie.push(c.righe.map((r) => [...r]));
	});
	for (let k = 0; k < nuoveSerie * PER_SERIE; k++) {
		serieDi[NE + k] = SE + Math.floor(k / PER_SERIE);
		attiva[NE + k] = k < o.n ? 1 : 0;
		griglie.push([]);
	}
	const vett: Vett[] = griglie.map((g) => (g.length ? vettori(g) : (null as unknown as Vett)));
	const aggiorna = (i: number, g: Griglia) => { griglie[i] = g; vett[i] = vettori(g); };

	const costoContro = (v: Vett, limite: number, serie: number) => {
		let tot = 0;
		for (let k = 0; k < limite; k++) if (attiva[k] && serieDi[k] !== serie) tot += confronta(v, vett[k]).costo;
		return tot;
	};

	// 1) costruzione
	for (let s = 0; s < nuoveSerie; s++) {
		const base = NE + s * PER_SERIE;
		const serie = SE + s;
		let migliore: Griglia[] = [], costoMigliore = Infinity;
		const tentativi = base === 0 ? 1 : candidati;
		for (let t = 0; t < tentativi; t++) {
			const cand = generaSerie(rng);
			let costo = 0;
			cand.forEach((g, k) => { if (attiva[base + k]) costo += costoContro(vettori(g), base, serie); });
			if (costo < costoMigliore) { migliore = cand; costoMigliore = costo; }
		}
		rng.shuffle(migliore).forEach((g, k) => aggiorna(base + k, g));
		prog('costruzione', (s + 1) / nuoveSerie);
	}

	// 2) bilanciamento dei numeri in comune
	if (NS >= 2) bilancia();

	function bilancia() {
		const iterazioni = Math.round(intensita * Math.min(8_000_000, 200_000 * nuoveSerie + 20_000 * SE));
		const O = new Int16Array(M * M);
		for (let i = 0; i < M; i++)
			for (let j = i + 1; j < M; j++) {
				let o = 0;
				for (const x of vett[i].nums) o += vett[j].mem[x];
				O[i * M + j] = O[j * M + i] = o;
			}
		// chi[x * NS + s] = cartella della serie s che contiene x (-1 se nessuna: serie incompleta)
		const chi = new Int32Array(91 * NS).fill(-1);
		for (let i = 0; i < M; i++) for (const x of vett[i].nums) chi[x * NS + serieDi[i]] = i;
		// numeri per cartella e colonna, modificabili
		const col: number[][][] = griglie.map((g) =>
			Array.from({ length: COLONNE }, (_, c) => [0, 1, 2].map((r) => g[r][c]).filter((v) => v > 0)));
		let W = [...QUADRATO];
		const T0 = 6, T1 = 0.05;
		let T = T0;
		for (let it = 0; it < iterazioni; it++) {
			if ((it & 4095) === 0) {
				const f = it / iterazioni;
				T = T0 * (T1 / T0) ** f;
				const lam = Math.min(1, 1.6 * f) ** 2;
				W = QUADRATO.map((q, k) => q + lam * CODA[k]);
				if ((it & 262143) === 0) prog('bilanciamento', f);
			}
			const s = SE + rng.int(nuoveSerie);
			const c = rng.int(COLONNE);
			const a = NE + (s - SE) * PER_SERIE + rng.int(PER_SERIE);
			let b = NE + (s - SE) * PER_SERIE + rng.int(PER_SERIE - 1);
			if (b >= a) b++;
			const ca = col[a][c], cb = col[b][c];
			const x = ca[rng.int(ca.length)], y = cb[rng.int(cb.length)];
			const aa = attiva[a], ab = attiva[b];
			const ra = a * M, rb = b * M;
			let d = 0;
			for (let t = 0; t < NS; t++) {
				if (t === s) continue;
				const kx = chi[x * NS + t], ky = chi[y * NS + t];
				if (kx === ky) continue;
				if (kx >= 0 && attiva[kx]) {
					if (aa) { const v = O[ra + kx]; d += W[v - 1] - W[v]; }
					if (ab) { const v = O[rb + kx]; d += W[v + 1] - W[v]; }
				}
				if (ky >= 0 && attiva[ky]) {
					if (aa) { const v = O[ra + ky]; d += W[v + 1] - W[v]; }
					if (ab) { const v = O[rb + ky]; d += W[v - 1] - W[v]; }
				}
			}
			if (d <= 0 || rng.next() < Math.exp(-d / T)) {
				for (let t = 0; t < NS; t++) {
					if (t === s) continue;
					const kx = chi[x * NS + t], ky = chi[y * NS + t];
					if (kx === ky) continue;
					if (kx >= 0) { O[ra + kx]--; O[kx * M + a]--; O[rb + kx]++; O[kx * M + b]++; }
					if (ky >= 0) { O[ra + ky]++; O[ky * M + a]++; O[rb + ky]--; O[ky * M + b]--; }
				}
				chi[x * NS + s] = b;
				chi[y * NS + s] = a;
				ca[ca.indexOf(x)] = y;
				cb[cb.indexOf(y)] = x;
			}
		}
		for (let i = NE; i < M; i++) {
			const g = griglie[i];
			const schema = g.map((r) => r.map((v) => v > 0));
			aggiorna(i, riempi(schema, col[i]));
		}
		prog('bilanciamento', 1);
	}

	// 3) disposizione nelle righe di chi condivide un terno
	if (NS >= 2) {
		for (let passata = 0; passata < 8; passata++) {
			const problematiche: number[] = [];
			for (let i = NE; i < M; i++) {
				if (!attiva[i]) continue;
				for (let k = 0; k < M; k++)
					if (k !== i && attiva[k] && serieDi[k] !== serieDi[i] && confronta(vett[i], vett[k]).maxRiga >= 3) {
						problematiche.push(i);
						break;
					}
			}
			if (!problematiche.length) break;
			for (const i of rng.shuffle(problematiche)) {
				const g = griglie[i];
				const cont = Array.from({ length: COLONNE }, (_, c) => g.filter((r) => r[c] > 0).length);
				const colonne = Array.from({ length: COLONNE }, (_, c) => g.map((r) => r[c]).filter((v) => v > 0));
				let migliore = g, costoMigliore = costoContro(vett[i], M, serieDi[i]);
				for (let t = 0; t < 40; t++) {
					const ng = riempi(schemaCartella(cont, rng), colonne);
					const costo = costoContro(vettori(ng), M, serieDi[i]);
					if (costo < costoMigliore) { migliore = ng; costoMigliore = costo; }
				}
				if (migliore !== g) aggiorna(i, migliore);
			}
			prog('righe', (passata + 1) / 8);
		}
	}

	const ultimaCartella = esistenti.reduce((m, c) => Math.max(m, c.cartella), 0);
	const ultimaSerie = esistenti.reduce((m, c) => Math.max(m, c.serie), 0);
	const nuove: Cartella[] = [];
	for (let k = 0; k < o.n; k++) {
		const g = griglie[NE + k];
		const err = erroreCartella(g);
		if (err) throw new Error(`errore interno: ${err}`);
		nuove.push({ cartella: ultimaCartella + k + 1, serie: ultimaSerie + 1 + Math.floor(k / PER_SERIE), righe: g });
	}
	return { nuove, statistiche: statistiche([...esistenti, ...nuove]) };
}
