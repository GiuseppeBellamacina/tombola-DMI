/** Generatore pseudo-casuale con seme (sfc32 inizializzato con splitmix32): stesso seme, stesse cartelle. */
export class Rng {
	private a: number;
	private b: number;
	private c: number;
	private d: number;

	constructor(seed: number) {
		let s = seed >>> 0;
		const mix = () => {
			s = (s + 0x9e3779b9) >>> 0;
			let z = s;
			z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
			z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
			return (z ^ (z >>> 16)) >>> 0;
		};
		this.a = mix();
		this.b = mix();
		this.c = mix();
		this.d = mix();
		for (let i = 0; i < 12; i++) this.next();
	}

	/** Numero in [0, 1). */
	next(): number {
		const t = (((this.a + this.b) >>> 0) + this.d) >>> 0;
		this.d = (this.d + 1) >>> 0;
		this.a = this.b ^ (this.b >>> 9);
		this.b = (this.c + (this.c << 3)) >>> 0;
		this.c = ((this.c << 21) | (this.c >>> 11)) >>> 0;
		this.c = (this.c + t) >>> 0;
		return t / 4294967296;
	}

	int(n: number): number {
		return Math.floor(this.next() * n);
	}

	choice<T>(arr: ArrayLike<T>): T {
		return arr[this.int(arr.length)];
	}

	/** Indice scelto con probabilità proporzionale ai pesi. */
	weighted(pesi: number[]): number {
		let tot = 0;
		for (const p of pesi) tot += p;
		let r = this.next() * tot;
		for (let i = 0; i < pesi.length; i++) {
			r -= pesi[i];
			if (r < 0) return i;
		}
		return pesi.length - 1;
	}

	shuffle<T>(arr: T[]): T[] {
		for (let i = arr.length - 1; i > 0; i--) {
			const j = this.int(i + 1);
			[arr[i], arr[j]] = [arr[j], arr[i]];
		}
		return arr;
	}
}

/** Seme casuale "vero" (per quando non lo sceglie l'utente). */
export function semeCasuale(): number {
	const v = new Uint32Array(1);
	crypto.getRandomValues(v);
	return v[0] % 2147483647;
}
