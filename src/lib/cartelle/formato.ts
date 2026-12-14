/**
 * File JSON delle cartelle, condiviso fra sito e script Python (cartelle/genera_cartelle.py).
 *
 * {
 *   "formato": "tombola-dmi-cartelle", "versione": 2, "titolo": "TOMBOLA DI MATEMATICA",
 *   "seme": 123,                       // seme della prima generazione
 *   "generazioni": [                   // una voce per ogni volta che si sono create cartelle
 *     { "seme": 123, "da": 1, "a": 120, "cartelle": 120, "intensita": 1, "data": "...", "origine": "web" }
 *   ],
 *   "cartelle": [ { "cartella": 1, "serie": 1, "righe": [[...9], [...9], [...9]] }, ... ]
 * }
 * Si accetta anche il formato semplice delle prime versioni dello script ({ seme, cartelle }).
 */
import { erroreCartella, type Cartella } from './generatore.ts';

export interface Generazione {
	seme: number;
	da: number;
	a: number;
	cartelle: number;
	intensita: number;
	data: string;
	origine: string;
}

export interface FileCartelle {
	formato: 'tombola-dmi-cartelle';
	versione: 2;
	titolo: string;
	seme: number | null;
	generazioni: Generazione[];
	cartelle: Cartella[];
}

export function nuovoFile(titolo: string, gen: Generazione, cartelle: Cartella[]): FileCartelle {
	return { formato: 'tombola-dmi-cartelle', versione: 2, titolo, seme: gen.seme, generazioni: [gen], cartelle };
}

export function estendiFile(f: FileCartelle, gen: Generazione, nuove: Cartella[]): FileCartelle {
	return { ...f, generazioni: [...f.generazioni, gen], cartelle: [...f.cartelle, ...nuove] };
}

export function leggiFile(testo: string): FileCartelle {
	let d: any;
	try {
		d = JSON.parse(testo);
	} catch {
		throw new Error('il file non è un JSON valido');
	}
	if (!d || typeof d !== 'object' || !Array.isArray(d.cartelle)) throw new Error('nel file manca l\'elenco "cartelle"');
	if (!d.cartelle.length) throw new Error('il file non contiene cartelle');
	const cartelle: Cartella[] = d.cartelle.map((c: any, i: number) => {
		const nome = `cartella ${c?.cartella ?? i + 1}`;
		if (!Number.isInteger(c?.cartella) || c.cartella < 1) throw new Error(`${nome}: numero di cartella mancante`);
		if (!Number.isInteger(c?.serie) || c.serie < 1) throw new Error(`${nome}: numero di serie mancante`);
		const err = erroreCartella(c.righe);
		if (err) throw new Error(`${nome}: ${err}`);
		return { cartella: c.cartella, serie: c.serie, righe: c.righe.map((r: number[]) => [...r]) };
	});
	const numeri = new Set<number>();
	const perSerie = new Map<number, Set<number>>();
	for (const c of cartelle) {
		if (numeri.has(c.cartella)) throw new Error(`la cartella ${c.cartella} compare due volte`);
		numeri.add(c.cartella);
		const s = perSerie.get(c.serie) ?? new Set<number>();
		for (const n of c.righe.flat()) {
			if (!n) continue;
			if (s.has(n)) throw new Error(`il numero ${n} compare due volte nella serie ${c.serie}`);
			s.add(n);
		}
		perSerie.set(c.serie, s);
	}
	const generazioni: Generazione[] = Array.isArray(d.generazioni)
		? d.generazioni
		: [{ seme: d.seme ?? null, da: 1, a: cartelle.length, cartelle: cartelle.length, intensita: 1, data: '', origine: 'python' }];
	return {
		formato: 'tombola-dmi-cartelle',
		versione: 2,
		titolo: typeof d.titolo === 'string' && d.titolo.trim() ? d.titolo : 'TOMBOLA DI MATEMATICA',
		seme: d.seme ?? generazioni[0]?.seme ?? null,
		generazioni,
		cartelle
	};
}

export function scriviFile(f: FileCartelle): string {
	// una cartella per riga: leggibile e compatto
	const righe = f.cartelle.map((c) => '  ' + JSON.stringify(c));
	const { cartelle: _, ...testa } = f;
	const t = JSON.stringify(testa, null, 2);
	return t.slice(0, -2) + ',\n  "cartelle": [\n' + righe.join(',\n') + '\n  ]\n}\n';
}
