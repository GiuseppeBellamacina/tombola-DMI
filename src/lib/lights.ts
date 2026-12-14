// Motore delle lampadine: ogni "anello" (cornice, insegna) è un giro di lampadine; ogni pattern
// calcola luminosità e colore in base alla posizione t∈[0,1) lungo l'anello. Ogni tanto cambia pattern.
type Side = 'top' | 'right' | 'bottom' | 'left';
type Bulb = { el: HTMLElement; t: number; k: number; r: number; lastB: number; lastC: string };
type Strip = { el: HTMLElement; side: Side; gap: number; bulbs: Bulb[]; len: number };
type Out = { b: number; hue?: number };
type Mode = (t: number, k: number, r: number, now: number) => Out;

const PALETTE = ['#ffd84a', '#ffffff', '#ffb35c', '#7ff0d4', '#9ad7ff'];
const GOLD = ['#ffd84a', '#ffffff'];
const frac = (x: number) => x - Math.floor(x);

const modes: Record<string, { fn: Mode; colors?: string[] }> = {
	// tre gruppi che girano, come le luci a inseguimento
	chase: { fn: (_t, k, _r, now) => ({ b: (k + Math.floor(now * 7)) % 3 === 0 ? 1 : 0.12 }) },
	// cometa con coda che gira intorno
	comet: { fn: (t, _k, _r, now) => ({ b: Math.exp(-frac(frac(now * 0.18) - t) * 9) * 0.95 + 0.05 }), colors: GOLD },
	// onda sinusoidale
	wave: { fn: (t, _k, _r, now) => ({ b: 0.5 + 0.5 * Math.sin(Math.PI * 2 * (t * 7 - now * 0.9)) }) },
	// ogni lampadina respira per conto suo
	twinkle: { fn: (_t, _k, r, now) => ({ b: Math.pow(0.5 + 0.5 * Math.sin(now * (1.2 + r * 2.5) + r * 40), 3) }) },
	// pari e dispari che si scambiano
	alternate: { fn: (_t, k, _r, now) => ({ b: (k + Math.floor(now * 1.6)) % 2 === 0 ? 1 : 0.1 }) },
	// arcobaleno che scorre
	rainbow: { fn: (t, _k, _r, now) => ({ b: 0.9, hue: (t * 360 + now * 70) % 360 }) },
	// si riempie giro dopo giro e poi si svuota
	fill: {
		fn: (t, _k, _r, now) => {
			const h = (now * 0.16) % 2;
			return { b: (h <= 1 ? t < h : t >= h - 1) ? 1 : 0.1 };
		},
		colors: PALETTE
	},
	// scintille casuali su fondo spento
	sparkle: { fn: (_t, _k, r, now) => ({ b: Math.pow(Math.max(0, Math.sin(now * (0.8 + r * 1.5) + r * 99)), 14) * 1 + 0.08 }) },
	// tutte insieme che pulsano
	pulse: { fn: (_t, _k, _r, now) => ({ b: 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(now * 3.2)) }), colors: GOLD },
	// due colori alternati a gruppi di 4
	candy: { fn: (_t, k, _r, now) => ({ b: 0.35 + 0.65 * (Math.floor((k - now * 5) / 4) % 2 === 0 ? 1 : 0.2) }), colors: ['#7ff0d4', '#ffffff'] }
};
const names = Object.keys(modes);
const celebrate_: Mode = (t, _k, _r, now) => ({ b: frac(t * 4 - now * 1.6) < 0.5 ? 1 : 0.15, hue: (t * 720 + now * 220) % 360 });

const rings = new Map<string, Strip[]>();
let raf = 0;
let current = 'chase';
let switchAt = 0;
let celebrateUntil = 0;

export function celebrate(ms = 4500) {
	celebrateUntil = performance.now() + ms;
}

function layout(ring: string) {
	const strips = rings.get(ring) ?? [];
	const len = (s: Side) => strips.find((x) => x.side === s)?.len ?? 0;
	const W = Math.max(len('top'), len('bottom')), H = Math.max(len('left'), len('right'));
	const total = 2 * W + 2 * H || 1;
	for (const s of strips) {
		s.bulbs.forEach((b, i) => {
			const px = (i / Math.max(s.bulbs.length - 1, 1)) * s.len;
			const d = s.side === 'top' ? px : s.side === 'right' ? W + px : s.side === 'bottom' ? W + H + (s.len - px) : 2 * W + H + (s.len - px);
			b.t = d / total;
			b.k = Math.round(d / s.gap);
		});
	}
}

function build(ring: string, s: Strip) {
	const horiz = s.side === 'top' || s.side === 'bottom';
	s.len = horiz ? s.el.clientWidth : s.el.clientHeight;
	const n = Math.max(2, Math.round(s.len / s.gap));
	if (n !== s.bulbs.length) {
		s.el.replaceChildren();
		s.bulbs = Array.from({ length: n }, () => {
			const el = document.createElement('i');
			el.className = 'bulb';
			s.el.appendChild(el);
			return { el, t: 0, k: 0, r: Math.random(), lastB: -1, lastC: '' };
		});
	}
	layout(ring);
}

function frame(now: number) {
	raf = requestAnimationFrame(frame);
	if (document.hidden) return;
	const sec = now / 1000;
	const celebrating = now < celebrateUntil;
	if (now > switchAt) {
		current = names.filter((n) => n !== current)[Math.floor(Math.random() * (names.length - 1))];
		switchAt = now + 7000 + Math.random() * 5000;
	}
	const m = modes[current];
	for (const strips of rings.values()) {
		for (const s of strips) {
			for (const b of s.bulbs) {
				const o = celebrating ? celebrate_(b.t, b.k, b.r, sec) : m.fn(b.t, b.k, b.r, sec);
				const colors = m.colors ?? PALETTE;
				const c = o.hue !== undefined ? `hsl(${o.hue | 0} 100% 62%)` : colors[b.k % colors.length];
				const v = Math.round(Math.min(1, Math.max(0, o.b)) * 20) / 20;
				if (v !== b.lastB) { b.el.style.setProperty('--b', String(v)); b.lastB = v; }
				if (c !== b.lastC) { b.el.style.setProperty('--c', c); b.lastC = c; }
			}
		}
	}
}

/** Attachment Svelte: trasforma un elemento in una fila di lampadine appartenente a `ring`. */
export function strip(ring: string, side: Side, gap = 30) {
	return (el: HTMLElement) => {
		const s: Strip = { el, side, gap, bulbs: [], len: 0 };
		rings.set(ring, [...(rings.get(ring) ?? []), s]);
		const redo = () => build(ring, s);
		const ro = new ResizeObserver(redo);
		ro.observe(el);
		redo();
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			s.bulbs.forEach((b) => { b.el.style.setProperty('--b', '0.9'); b.el.style.setProperty('--c', PALETTE[b.k % PALETTE.length]); });
		} else if (!raf) raf = requestAnimationFrame(frame);
		return () => {
			ro.disconnect();
			rings.set(ring, (rings.get(ring) ?? []).filter((x) => x !== s));
			if (![...rings.values()].some((v) => v.length) && raf) { cancelAnimationFrame(raf); raf = 0; }
		};
	};
}
