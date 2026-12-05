import { test } from 'node:test';
import assert from 'node:assert/strict';
import { erroreCartella, generaCartelle, type Cartella } from './generatore.ts';
import { estendiFile, leggiFile, nuovoFile, scriviFile, type Generazione } from './formato.ts';
import { calcolaVincite, LIMITI_PREDEFINITI } from './vincite.ts';
import { creaPdf, scegliImpaginazione, STAMPA_PREDEFINITA } from './stampa.ts';

const gen = (seme: number, nuove: Cartella[]): Generazione => ({
	seme, da: nuove[0].cartella, a: nuove[nuove.length - 1].cartella, cartelle: nuove.length, intensita: 0.3, data: '', origine: 'test'
});

function controllaSerie(cartelle: Cartella[]) {
	const perSerie = new Map<number, number[]>();
	for (const c of cartelle) {
		assert.equal(erroreCartella(c.righe), null, `cartella ${c.cartella}`);
		perSerie.set(c.serie, [...(perSerie.get(c.serie) ?? []), ...c.righe.flat().filter(Boolean)]);
	}
	for (const [s, nums] of perSerie) assert.equal(new Set(nums).size, nums.length, `numeri ripetuti nella serie ${s}`);
	// una serie completa contiene tutti i numeri da 1 a 90
	for (const [s, nums] of perSerie) if (cartelle.filter((c) => c.serie === s).length === 6) assert.equal(nums.length, 90);
}

test('cartelle valide, serie complete e numerazione continua', () => {
	const { nuove, statistiche } = generaCartelle({ n: 20, seme: 7, intensita: 0.3 });
	assert.equal(nuove.length, 20);
	assert.deepEqual(nuove.map((c) => c.cartella), Array.from({ length: 20 }, (_, i) => i + 1));
	controllaSerie(nuove);
	assert.equal(statistiche.cartelle, 20);
	assert.equal(statistiche.righeConTerno, 0);
});

test('stesso seme, stesse cartelle; seme diverso, cartelle diverse', () => {
	const a = generaCartelle({ n: 12, seme: 99, intensita: 0.3 }).nuove;
	const b = generaCartelle({ n: 12, seme: 99, intensita: 0.3 }).nuove;
	const c = generaCartelle({ n: 12, seme: 100, intensita: 0.3 }).nuove;
	assert.deepEqual(a, b);
	assert.notDeepEqual(a, c);
});

test('aggiunta: le vecchie restano uguali, le nuove continuano numerazione e serie', () => {
	const vecchie = generaCartelle({ n: 9, seme: 1, intensita: 0.3 }).nuove;
	const copia = structuredClone(vecchie);
	const { nuove, statistiche } = generaCartelle({ n: 8, seme: 2, intensita: 0.3, esistenti: vecchie });
	assert.deepEqual(vecchie, copia);
	assert.deepEqual(nuove.map((c) => c.cartella), Array.from({ length: 8 }, (_, i) => i + 10));
	assert.ok(Math.min(...nuove.map((c) => c.serie)) > Math.max(...vecchie.map((c) => c.serie)));
	controllaSerie([...vecchie, ...nuove]);
	assert.equal(statistiche.cartelle, 17);
	assert.ok(statistiche.maxComuni <= 6);
});

test('JSON: andata e ritorno, aggiunta, formato vecchio, errori', () => {
	const a = generaCartelle({ n: 6, seme: 5, intensita: 0.3 }).nuove;
	const f = nuovoFile('PROVA', gen(5, a), a);
	const letto = leggiFile(scriviFile(f));
	assert.deepEqual(letto, f);

	const b = generaCartelle({ n: 3, seme: 6, intensita: 0.3, esistenti: a }).nuove;
	const g = estendiFile(letto, gen(6, b), b);
	assert.equal(g.cartelle.length, 9);
	assert.deepEqual(g.generazioni.map((x) => x.seme), [5, 6]);
	assert.equal(g.seme, 5);

	const v1 = leggiFile(JSON.stringify({ seme: 3, cartelle: a }));
	assert.equal(v1.seme, 3);
	assert.equal(v1.generazioni[0].a, 6);

	assert.throws(() => leggiFile('non json'), /JSON/);
	assert.throws(() => leggiFile('{"cartelle": []}'), /non contiene/);
	assert.throws(() => leggiFile(JSON.stringify({ cartelle: [a[0], a[0]] })), /due volte/);
	const rotta = structuredClone(a[0]);
	rotta.righe[0][0] = rotta.righe[0][0] ? 0 : 5; // 4 o 6 numeri nella prima riga
	assert.throws(() => leggiFile(JSON.stringify({ cartelle: [rotta] })), /cartella 1/);
});

// cartelle fatte a mano per controllare le regole dei premi
const riga = (nums: number[]) => {
	const r = Array(9).fill(0);
	for (const n of nums) r[Math.min(Math.floor(n / 10), 8)] = n;
	return r;
};
const carta = (cartella: number, righe: number[][]): Cartella => ({ cartella, serie: cartella, righe: righe.map(riga) });
const A = carta(1, [[1, 12, 23, 34, 45], [6, 17, 28, 59, 70], [9, 19, 39, 69, 89]]);
const B = carta(2, [[2, 12, 25, 36, 47], [3, 14, 26, 58, 71], [8, 18, 38, 68, 88]]);

test('premi: primo ambo, ex aequo, limiti e premi non in palio', () => {
	// 12 è in entrambe le prime righe: dopo 1 e 2, il 12 fa ambo ad A e B insieme
	const { vincite, assegnati } = calcolaVincite([A, B], [1, 2, 12, 23], LIMITI_PREDEFINITI);
	const ambi = vincite.filter((v) => v.premio === 'ambo');
	assert.deepEqual(ambi.map((v) => [v.cartella, v.riga, v.estrazione, v.exAequo]), [[1, 0, 3, true], [2, 0, 3, true]]);
	assert.equal(assegnati.ambo, 2); // ex aequo: anche oltre il massimo di 1
	assert.deepEqual(vincite.find((v) => v.premio === 'terno')?.numeri, [1, 12, 23]);

	const senzaAmbo = calcolaVincite([A, B], [1, 2, 12, 23], { ...LIMITI_PREDEFINITI, ambo: 0 });
	assert.equal(senzaAmbo.vincite.filter((v) => v.premio === 'ambo').length, 0);
	assert.equal(senzaAmbo.vincite.filter((v) => v.premio === 'terno').length, 1);
});

test('premi: una vincita per cartella e tombola', () => {
	const estratti = [1, 12, 6, 17]; // A fa ambo sulla riga 1 e poi sulla riga 2
	const una = calcolaVincite([A, B], estratti, { ...LIMITI_PREDEFINITI, ambo: 3 });
	assert.equal(una.vincite.filter((v) => v.premio === 'ambo').length, 1);
	const piu = calcolaVincite([A, B], estratti, { ...LIMITI_PREDEFINITI, ambo: 3, unaPerCartella: false });
	assert.deepEqual(piu.vincite.filter((v) => v.premio === 'ambo').map((v) => v.riga), [0, 1]);

	const tutti = A.righe.flat().filter(Boolean);
	const t = calcolaVincite([A, B], [...tutti].reverse(), LIMITI_PREDEFINITI);
	const tombola = t.vincite.find((v) => v.premio === 'tombola');
	assert.equal(tombola?.cartella, 1);
	assert.equal(tombola?.estrazione, 15);
	assert.equal(tombola?.riga, null);
});

test('impaginazione e PDF', async () => {
	const imp = scegliImpaginazione(STAMPA_PREDEFINITA);
	assert.ok(imp.posti.length >= 8);
	const otto = scegliImpaginazione({ ...STAMPA_PREDEFINITA, modo: 'perPagina', perPagina: 3 });
	assert.equal(otto.posti.length, 3);
	assert.throws(() => scegliImpaginazione({ ...STAMPA_PREDEFINITA, modo: 'larghezza', larghezzaMm: 1000 }));

	const cartelle = generaCartelle({ n: 7, seme: 3, intensita: 0.3 }).nuove;
	const pdf = await creaPdf(cartelle, { ...STAMPA_PREDEFINITA, modo: 'perPagina', perPagina: 4 }, 3);
	const testo = new TextDecoder('latin1').decode(pdf);
	assert.ok(testo.startsWith('%PDF-1.4'));
	assert.ok(testo.trimEnd().endsWith('%%EOF'));
	assert.match(testo, /\/Count 2 /);
});
