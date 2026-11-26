const KEY = 'tombola-dmi-v1';

import { pick } from './pick.ts';
import { OFF } from './memes.ts';

const secureRand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

class Game {
	drawn = $state<number[]>([]); // in ordine di estrazione
	total = 90 - OFF.size;
	remaining = $derived(Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => !OFF.has(n) && !this.drawn.includes(n)));
	preview = $state<number | null>(null); // solo modalità debug (dev): mostra un numero senza estrarlo
	current = $derived(this.drawn.at(-1) ?? null);
	previous = $derived(this.drawn.slice(-4, -1).reverse()); // ultimi 3 prima dell'attuale
	done = $derived(this.remaining.length === 0);

	load() {
		try {
			const d = JSON.parse(localStorage.getItem(KEY) ?? '[]');
			if (Array.isArray(d) && new Set(d).size === d.length && d.every((n) => n >= 1 && n <= 90 && !OFF.has(n))) this.drawn = d;
		} catch {}
	}
	draw(rand = secureRand): number | null {
		if (this.done) return null;
		const n = pick(this.remaining, rand);
		this.drawn.push(n);
		try { localStorage.setItem(KEY, JSON.stringify(this.drawn)); } catch {}
		return n;
	}
	reset() {
		this.drawn = [];
		try { localStorage.removeItem(KEY); } catch {}
	}
}

export const game = new Game();
