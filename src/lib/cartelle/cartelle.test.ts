import { test } from 'node:test';
import assert from 'node:assert/strict';
import { erroreCartella, generaCartelle, type Cartella } from './generatore.ts';
import { estendiFile, leggiFile, nuovoFile, scriviFile, type Generazione } from './formato.ts';
import { calcolaVincite, LIMITI_PREDEFINITI } from './vincite.ts';
import { intervalli, leggiElenco, scegli } from './gioco.ts';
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

const C = carta(3, [[4, 25, 37, 48, 81], [5, 16, 29, 57, 72], [7, 13, 24, 67, 87]]);
const premi = (vs: { premio: string; cartella: number; estrazione: number; exAequo: boolean }[]) => vs.map((v) => `${v.premio} ${v.cartella} @${v.estrazione}${v.exAequo ? ' ex aequo' : ''}`);

test('cartelle in gioco: elenco, prime N, intervalli', () => {
	assert.deepEqual([...leggiElenco('1-3, 5;7  9–10').numeri], [1, 2, 3, 5, 7, 9, 10]);
	assert.match(leggiElenco('1-a').errore, /non capisco/);
	assert.match(leggiElenco('5-3').errore, /non valido/);
	assert.equal(intervalli([7, 1, 2, 3, 5, 8, 2]), '1–3, 5, 7–8');

	const tante = [3, 1, 2, 10, 4].map((n) => ({ ...A, cartella: n }));
	assert.deepEqual(scegli(tante, { modo: 'prime', quante: 3 }).cartelle.map((c) => c.cartella), [3, 1, 2]);
	assert.equal(scegli(tante, { modo: 'prime', quante: 9 }).errore, 'nel file ci sono solo 5 cartelle');
	const s = scegli(tante, { modo: 'elenco', testo: '2-4, 12' });
	assert.deepEqual(s.cartelle.map((c) => c.cartella), [3, 2, 4]);
	assert.deepEqual(s.mancanti, [12]);
	assert.equal(scegli(tante, { modo: 'elenco', testo: 'boh' }).cartelle.length, 5); // testo sbagliato: giocano tutte
});

test('le cartelle non in gioco non vincono e non tolgono premi', () => {
	const estratti = [2, 12, 1]; // B farebbe ambo al 2º numero, A al 3º
	assert.deepEqual(premi(calcolaVincite([A, B], estratti, LIMITI_PREDEFINITI).vincite), ['ambo 2 @2']);
	const soloA = scegli([A, B], { modo: 'prime', quante: 1 }).cartelle;
	assert.deepEqual(premi(calcolaVincite(soloA, estratti, LIMITI_PREDEFINITI).vincite), ['ambo 1 @3']);
	const soloElenco = scegli([A, B, C], { modo: 'elenco', testo: '1, 3' }).cartelle;
	assert.deepEqual(premi(calcolaVincite(soloElenco, estratti, LIMITI_PREDEFINITI).vincite), ['ambo 1 @3']);
});

test('vincite contemporanee', () => {
	// ex aequo con il premio già in parte assegnato: 2 ambi in palio, A fa il primo,
	// poi il 25 fa ambo a B e C insieme: vincono entrambe (3 ambi in tutto)
	const r1 = calcolaVincite([A, B, C], [1, 12, 4, 25], { ...LIMITI_PREDEFINITI, ambo: 2 });
	assert.deepEqual(premi(r1.vincite), ['ambo 1 @2', 'ambo 2 @4 ex aequo', 'ambo 3 @4 ex aequo']);
	assert.equal(r1.assegnati.ambo, 3);

	// premi diversi con lo stesso numero: il 12 dà terno ad A (1 12 23, salta l'ambo) e ambo a B (2 12)
	const r2 = calcolaVincite([A, B], [1, 23, 2, 12], { ...LIMITI_PREDEFINITI, ambo: 2 });
	assert.deepEqual(premi(r2.vincite), ['ambo 2 @4', 'terno 1 @4']);

	// l'ultimo numero chiude una riga e completa la cartella: solo tombola, la cinquina resta in palio
	const ordine = [...A.righe[1], ...A.righe[2], ...A.righe[0]].filter(Boolean);
	const r3 = calcolaVincite([A], ordine, { ...LIMITI_PREDEFINITI, cinquina: 3, unaPerCartella: false });
	assert.deepEqual(premi(r3.vincite.filter((v) => v.estrazione === 15)), ['tombola 1 @15']);
	assert.equal(r3.assegnati.cinquina, 2);

	// a 14 numeri niente tombola
	assert.equal(calcolaVincite([A], ordine.slice(0, 14), LIMITI_PREDEFINITI).vincite.filter((v) => v.premio === 'tombola').length, 0);

	// tombola già assegnata: chi completa la cartella prende il premio di riga più alto disponibile
	const estratti4 = [...new Set([...B.righe.flat().filter(Boolean), ...ordine])]; // prima B completa, poi A
	const r4 = calcolaVincite([A, B], estratti4, { ...LIMITI_PREDEFINITI, cinquina: 9, unaPerCartella: false });
	const ultimo = r4.vincite.filter((v) => v.estrazione === estratti4.length);
	assert.deepEqual(premi(ultimo), [`cinquina 1 @${estratti4.length}`]);
	assert.equal(r4.assegnati.tombola, 1);
});

test('ambo, terno, ... solo con numeri estratti consecutivi nella riga', () => {
	// la riga dello screenshot: 3 12 23 _ _ 50 _ _ 80
	const D = carta(24, [[3, 12, 23, 50, 80], [37, 46, 69, 74, 82], [15, 29, 56, 77, 83]]);
	assert.deepEqual(calcolaVincite([D], [3, 50], LIMITI_PREDEFINITI).vincite, []); // separati da 12 e 23
	const r = calcolaVincite([D], [3, 50, 80], LIMITI_PREDEFINITI).vincite; // le caselle vuote non separano
	assert.deepEqual(r.map((v) => [v.premio, v.numeri, v.estrazione]), [['ambo', [50, 80], 3]]);

	// un numero che unisce due sequenze dà solo il premio più alto (qui la cinquina);
	// terno e quaterna saltati si possono vincere dopo con un'altra riga
	const salto = calcolaVincite([D], [3, 12, 50, 80, 23, 37, 46, 69, 74], LIMITI_PREDEFINITI).vincite;
	// il conteggio dei premi assegnati segue i premi dati, non quelli saltati
	assert.deepEqual(calcolaVincite([D], [3, 12, 50, 80, 23], LIMITI_PREDEFINITI).assegnati, { ambo: 1, terno: 0, quaterna: 0, cinquina: 1, tombola: 0 });
	assert.deepEqual(salto.map((v) => `${v.premio} @${v.estrazione} ${v.numeri.join(' ')}`), [
		'ambo @2 3 12', 'cinquina @5 3 12 23 50 80', 'terno @8 37 46 69', 'quaterna @9 37 46 69 74'
	]);
	// da 1 a 3 numeri: solo terno, l'ambo resta in palio per gli altri
	const daUno = calcolaVincite([D, A], [3, 23, 12, 1], LIMITI_PREDEFINITI).vincite;
	assert.deepEqual(premi(daUno), ['ambo 1 @3', 'terno 24 @3']); // la 24 salta l'ambo, che va ad A

	// se il premio più alto raggiunto è già assegnato vince il più alto ancora disponibile:
	// F fa ambo, terno e quaterna; poi la riga di E passa da 2 a 4 (3 12 _ 50 -> 3 12 23 50):
	// la quaterna non c'è più e prende il terno
	const E = carta(24, [[3, 12, 23, 50, 81], [37, 46, 69, 74, 82], [15, 29, 56, 77, 83]]);
	const F = carta(5, [[2, 13, 24, 35, 46], [4, 14, 25, 36, 47], [5, 16, 26, 38, 48]]);
	const ripiego = calcolaVincite([E, F], [2, 13, 24, 35, 3, 12, 50, 23], { ...LIMITI_PREDEFINITI, ambo: 2, terno: 2 }).vincite;
	assert.deepEqual(premi(ripiego), ['ambo 5 @2', 'terno 5 @3', 'quaterna 5 @4', 'ambo 24 @6', 'terno 24 @8']);
	// senza premi disponibili fra quelli raggiunti non vince niente
	const niente = calcolaVincite([E, F], [2, 13, 24, 35, 3, 12, 50, 23], { ...LIMITI_PREDEFINITI, ambo: 2 }).vincite;
	assert.deepEqual(premi(niente), ['ambo 5 @2', 'terno 5 @3', 'quaterna 5 @4', 'ambo 24 @6']);
	// ... se ancora in palio
	const giaDati = calcolaVincite([D, A], [1, 12, 23, 34, 3, 50, 80], LIMITI_PREDEFINITI).vincite;
	assert.deepEqual(premi(giaDati), ['ambo 1 @2', 'terno 1 @3', 'quaterna 1 @4', 'cinquina 24 @7']);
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
