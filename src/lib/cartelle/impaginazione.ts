/**
 * Quante cartelle (rettangoli uguali) entrano in una pagina e dove (come cartelle/impaginazione.py).
 * Tagli "a ghigliottina" ricorsivi: un blocco di cartelle in un orientamento (dritte o
 * ruotate di 90°) e gli avanzi riempiti allo stesso modo, anche con l'altro orientamento.
 */
export const MM = 72 / 25.4;
const PROFONDITA = 3;

export const FORMATI: Record<string, [number, number]> = {
	A4: [210, 297],
	A3: [297, 420],
	A5: [148, 210],
	LETTER: [215.9, 279.4]
};

export interface Posto { x: number; y: number; ruotata: boolean }
export interface Impaginazione { pagina: [number, number]; scala: number; posti: Posto[] }

type Soluzione = [number, number, Posto[]]; // quante, ruotate, posti

function disponi(W: number, H: number, w: number, h: number, g: number): Soluzione {
	const memo = new Map<string, Soluzione>();
	const q = (v: number) => Math.max(0, Math.floor(v * 4 + 1e-6));

	function migliore(Wq: number, Hq: number, livello: number): Soluzione {
		const key = `${Wq},${Hq},${livello}`;
		const m = memo.get(key);
		if (m) return m;
		const W_ = Wq / 4, H_ = Hq / 4;
		let best: Soluzione = [0, 0, []];
		if (livello <= PROFONDITA) {
			for (const [cw, ch, rot] of [[w, h, false], [h, w, true]] as [number, number, boolean][]) {
				const nx = Math.floor((W_ + g) / (cw + g));
				const ny = Math.floor((H_ + g) / (ch + g));
				if (nx < 1 || ny < 1) continue;
				const blocchi: [number, number][] = [];
				for (let i = 1; i <= nx; i++) blocchi.push([i, ny]);
				for (let j = 1; j < ny; j++) blocchi.push([nx, j]);
				for (const [i, j] of blocchi) {
					const bw = i * (cw + g), bh = j * (ch + g);
					const blocco: Posto[] = [];
					for (let b = 0; b < j; b++) for (let a = 0; a < i; a++) blocco.push({ x: a * (cw + g), y: b * (ch + g), ruotata: rot });
					const nrot = rot ? blocco.length : 0;
					for (const [dw, dh, sw, sh] of [[W_ - bw, H_, bw - g, H_ - bh], [W_ - bw, bh - g, W_, H_ - bh]]) {
						const s1 = dw > 0 ? migliore(q(dw), q(dh), livello + 1) : ([0, 0, []] as Soluzione);
						const s2 = sh > 0 ? migliore(q(sw), q(sh), livello + 1) : ([0, 0, []] as Soluzione);
						const tot = blocco.length + s1[0] + s2[0];
						const rr = nrot + s1[1] + s2[1];
						if (tot > best[0] || (tot === best[0] && rr < best[1])) {
							best = [tot, rr, [
								...blocco,
								...s1[2].map((p) => ({ ...p, x: p.x + bw })),
								...s2[2].map((p) => ({ ...p, y: p.y + bh }))
							]];
						}
					}
				}
			}
		}
		memo.set(key, best);
		return best;
	}
	return migliore(q(W), q(H), 0);
}

export interface ParametriPagina { formato: string; margineMm: number; spazioMm: number }

export function impagina(ingombro: [number, number], scala: number, pp: ParametriPagina): Impaginazione {
	let [PW, PH] = FORMATI[pp.formato].map((v) => v * MM);
	const m = pp.margineMm * MM, g = pp.spazioMm * MM;
	const w = ingombro[0] * scala, h = ingombro[1] * scala;
	let [n, nrot, posti] = disponi(PW - 2 * m, PH - 2 * m, w, h, g);
	if (n && nrot === n) { // tutte ruotate: meglio la pagina orizzontale
		[PW, PH] = [PH, PW];
		[n, nrot, posti] = disponi(PW - 2 * m, PH - 2 * m, w, h, g);
	}
	if (!n) return { pagina: [PW, PH], scala, posti: [] };
	const dim = posti.map((p) => (p.ruotata ? [h, w] : [w, h]));
	const x1 = Math.max(...posti.map((p, i) => p.x + dim[i][0]));
	const y1 = Math.max(...posti.map((p, i) => p.y + dim[i][1]));
	const ox = (PW - x1) / 2, oy = (PH - y1) / 2;
	const ordinati = posti
		.map((p, i) => ({ p, top: p.y + dim[i][1] }))
		.sort((a, b) => Math.round((b.top - a.top) * 10) || Math.round((a.p.x - b.p.x) * 10))
		.map(({ p }) => ({ ...p, x: p.x + ox, y: p.y + oy }));
	return { pagina: [PW, PH], scala, posti: ordinati };
}

/** La scala più grande con cui entrano almeno `perPagina` cartelle. */
export function scalaMassima(ingombro: [number, number], perPagina: number, pp: ParametriPagina): number {
	const [PW, PH] = FORMATI[pp.formato].map((v) => v * MM);
	let hi = Math.sqrt((PW * PH) / (perPagina * ingombro[0] * ingombro[1]));
	let lo = hi / 3;
	if (impagina(ingombro, lo, pp).posti.length < perPagina) throw new Error('troppe cartelle per pagina');
	for (let i = 0; i < 18; i++) {
		const mid = (lo + hi) / 2;
		if (impagina(ingombro, mid, pp).posti.length >= perPagina) lo = mid;
		else hi = mid;
	}
	return lo;
}
