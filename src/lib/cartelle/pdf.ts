/**
 * Scrittore PDF minimale (nessuna dipendenza) con le sole operazioni che servono alle
 * cartelle: tracciati, ritagli, trasparenza del riempimento e testo in Helvetica-Bold.
 * L'API ricalca quella del canvas di ReportLab usato dallo script Python.
 */
import { LARGHEZZE_HELVETICA_BOLD } from './helvetica.ts';

export type Rgb = [number, number, number];

const f = (v: number) => {
	const s = (Math.round(v * 10000) / 10000).toString();
	return s === '-0' ? '0' : s;
};

const CP1252: Record<string, number> = {
	'€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a,
	'‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97,
	'˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f
};

/** Codici WinAnsi del testo (caratteri non rappresentabili -> '?'). */
function codifica(s: string): number[] {
	return [...s].map((ch) => {
		const c = ch.codePointAt(0)!;
		if (c >= 32 && c < 127) return c;
		if (c >= 0xa0 && c <= 0xff) return c;
		return CP1252[ch] ?? 63;
	});
}

export function larghezzaTesto(s: string, size: number): number {
	return codifica(s).reduce((t, c) => t + LARGHEZZE_HELVETICA_BOLD[c], 0) * size / 1000;
}

const KAPPA = 0.5523;

export class Pagina {
	ops: string[] = [];
	private doc: DocumentoPdf;
	readonly larghezza: number;
	readonly altezza: number;
	constructor(doc: DocumentoPdf, larghezza: number, altezza: number) {
		this.doc = doc;
		this.larghezza = larghezza;
		this.altezza = altezza;
	}

	private o(s: string) { this.ops.push(s); }

	saveState() { this.o('q'); }
	restoreState() { this.o('Q'); }
	transform(a: number, b: number, c: number, d: number, e: number, g: number) {
		this.o(`${f(a)} ${f(b)} ${f(c)} ${f(d)} ${f(e)} ${f(g)} cm`);
	}
	translate(x: number, y: number) { this.transform(1, 0, 0, 1, x, y); }
	scale(sx: number, sy: number) { this.transform(sx, 0, 0, sy, 0, 0); }
	rotate(gradi: number) {
		const r = (gradi * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
		this.transform(c, s, -s, c, 0, 0);
	}
	setFillColor([r, g, b]: Rgb) { this.o(`${f(r)} ${f(g)} ${f(b)} rg`); }
	setStrokeColor([r, g, b]: Rgb) { this.o(`${f(r)} ${f(g)} ${f(b)} RG`); }
	setLineWidth(w: number) { this.o(`${f(w)} w`); }
	setFillAlpha(a: number) { this.o(`/${this.doc.alpha(a)} gs`); }

	// tracciati
	private pathRect(x: number, y: number, w: number, h: number) { this.o(`${f(x)} ${f(y)} ${f(w)} ${f(h)} re`); }
	private pathRoundRect(x: number, y: number, w: number, h: number, r: number) {
		const t = KAPPA * r, x1 = x + w, y1 = y + h;
		this.o([
			`${f(x + r)} ${f(y)} m`,
			`${f(x1 - r)} ${f(y)} l`, `${f(x1 - r + t)} ${f(y)} ${f(x1)} ${f(y + r - t)} ${f(x1)} ${f(y + r)} c`,
			`${f(x1)} ${f(y1 - r)} l`, `${f(x1)} ${f(y1 - r + t)} ${f(x1 - r + t)} ${f(y1)} ${f(x1 - r)} ${f(y1)} c`,
			`${f(x + r)} ${f(y1)} l`, `${f(x + r - t)} ${f(y1)} ${f(x)} ${f(y1 - r + t)} ${f(x)} ${f(y1 - r)} c`,
			`${f(x)} ${f(y + r)} l`, `${f(x)} ${f(y + r - t)} ${f(x + r - t)} ${f(y)} ${f(x + r)} ${f(y)} c`, 'h'
		].join('\n'));
	}
	rect(x: number, y: number, w: number, h: number) { this.pathRect(x, y, w, h); this.o('f'); }
	roundRect(x: number, y: number, w: number, h: number, r: number, stroke = false, fill = true) {
		this.pathRoundRect(x, y, w, h, r);
		this.o(stroke && fill ? 'B' : stroke ? 'S' : 'f');
	}
	clipRoundRect(x: number, y: number, w: number, h: number, r: number) { this.pathRoundRect(x, y, w, h, r); this.o('W n'); }
	circle(cx: number, cy: number, r: number) {
		const t = KAPPA * r;
		this.o([
			`${f(cx + r)} ${f(cy)} m`,
			`${f(cx + r)} ${f(cy + t)} ${f(cx + t)} ${f(cy + r)} ${f(cx)} ${f(cy + r)} c`,
			`${f(cx - t)} ${f(cy + r)} ${f(cx - r)} ${f(cy + t)} ${f(cx - r)} ${f(cy)} c`,
			`${f(cx - r)} ${f(cy - t)} ${f(cx - t)} ${f(cy - r)} ${f(cx)} ${f(cy - r)} c`,
			`${f(cx + t)} ${f(cy - r)} ${f(cx + r)} ${f(cy - t)} ${f(cx + r)} ${f(cy)} c`, 'f'
		].join('\n'));
	}
	polygon(pts: [number, number][]) {
		this.o(pts.map(([x, y], i) => `${f(x)} ${f(y)} ${i ? 'l' : 'm'}`).join(' ') + ' h f');
	}
	line(x0: number, y0: number, x1: number, y1: number) { this.o(`${f(x0)} ${f(y0)} m ${f(x1)} ${f(y1)} l S`); }

	/** Testo; con `contorno` viene anche ripassato (modo 2: riempimento + contorno). */
	text(x: number, y: number, s: string, size: number, contorno: boolean) {
		const bytes = codifica(s).map((c) => {
			const ch = String.fromCharCode(c);
			return ch === '(' || ch === ')' || ch === '\\' ? '\\' + ch : c < 127 ? ch : '\\' + c.toString(8).padStart(3, '0');
		}).join('');
		this.o(`BT /F1 ${f(size)} Tf ${contorno ? 2 : 0} Tr ${f(x)} ${f(y)} Td (${bytes}) Tj ET`);
	}
}

export class DocumentoPdf {
	pagine: Pagina[] = [];
	private alfa = new Map<number, string>();
	titolo: string;
	constructor(titolo = 'Tombola di Matematica - Cartelle') {
		this.titolo = titolo;
	}

	alpha(a: number): string {
		const k = Math.round(a * 1000) / 1000;
		let n = this.alfa.get(k);
		if (!n) this.alfa.set(k, (n = `G${this.alfa.size}`));
		return n;
	}

	nuovaPagina(larghezza: number, altezza: number): Pagina {
		const p = new Pagina(this, larghezza, altezza);
		this.pagine.push(p);
		return p;
	}

	async salva(): Promise<Uint8Array> {
		const enc = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff);
		const parti: Uint8Array[] = [];
		let lunghezza = 0;
		const offsets: number[] = [];
		const push = (b: Uint8Array) => { parti.push(b); lunghezza += b.length; };
		const obj = (id: number, corpo: string | Uint8Array[]) => {
			offsets[id] = lunghezza;
			if (typeof corpo === 'string') push(enc(`${id} 0 obj\n${corpo}\nendobj\n`));
			else { push(enc(`${id} 0 obj\n`)); corpo.forEach(push); push(enc('\nendobj\n')); }
		};
		push(enc('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'));
		const np = this.pagine.length;
		// 1 catalogo, 2 pagine, 3 font, 4 risorse, 5 info, poi pagina/contenuto a coppie
		const idPagina = (i: number) => 6 + 2 * i;
		obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
		obj(2, `<< /Type /Pages /Count ${np} /Kids [${this.pagine.map((_, i) => `${idPagina(i)} 0 R`).join(' ')}] >>`);
		obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
		const gs = [...this.alfa].map(([a, n]) => `/${n} << /Type /ExtGState /ca ${f(a)} >>`).join(' ');
		obj(4, `<< /ProcSet [/PDF /Text] /Font << /F1 3 0 R >> /ExtGState << ${gs} >> >>`);
		const titolo = codifica(this.titolo).map((c) => String.fromCharCode(c)).join('').replace(/[()\\]/g, '\\$&');
		obj(5, `<< /Title (${titolo}) /Producer (Tombola di Matematica) >>`);
		for (let i = 0; i < np; i++) {
			const p = this.pagine[i];
			obj(idPagina(i), `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(p.larghezza)} ${f(p.altezza)}] /Resources 4 0 R /Contents ${idPagina(i) + 1} 0 R >>`);
			const raw = enc(p.ops.join('\n'));
			const z = await comprimi(raw);
			const dict = z ? `<< /Length ${z.length} /Filter /FlateDecode >>` : `<< /Length ${raw.length} >>`;
			obj(idPagina(i) + 1, [enc(dict + '\nstream\n'), z ?? raw, enc('\nendstream')]);
			p.ops = []; // libera memoria
		}
		const n = 6 + 2 * np;
		const xref = lunghezza;
		let x = `xref\n0 ${n}\n0000000000 65535 f \n`;
		for (let id = 1; id < n; id++) x += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
		x += `trailer\n<< /Size ${n} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
		push(enc(x));
		const out = new Uint8Array(lunghezza);
		let o = 0;
		for (const b of parti) { out.set(b, o); o += b.length; }
		return out;
	}
}

async function comprimi(dati: Uint8Array): Promise<Uint8Array | null> {
	if (typeof CompressionStream === 'undefined') return null;
	const stream = new Blob([dati as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));
	return new Uint8Array(await new Response(stream).arrayBuffer());
}
