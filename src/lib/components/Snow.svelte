<script lang="ts">
	import { onMount } from 'svelte';
	let cv: HTMLCanvasElement;

	// Neve di fondo: fiocchi disegnati a mano che cadono dietro a tutto e non compaiono mai
	// sopra insegna, tabellone e pannello di estrazione (quelle zone vengono ritagliate).
	const ZONE = '.sign, .board, .panel';
	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const ctx = cv.getContext('2d')!;
		let w = 0, h = 0, dpr = 1;
		const resize = () => {
			dpr = Math.min(devicePixelRatio, 2); w = innerWidth; h = innerHeight;
			cv.width = w * dpr; cv.height = h * dpr;
		};
		resize();
		addEventListener('resize', resize);
		const fiocchi = Array.from({ length: 120 }, () => ({
			x: Math.random() * w, y: Math.random() * h, r: 2 + Math.random() * 7, v: 0.4 + Math.random() * 1.1,
			p: Math.random() * 6.28, s: 0.3 + Math.random() * 0.9, a: Math.random() * 6.28, g: (Math.random() - 0.5) * 0.02
		}));

		function fiocco(x: number, y: number, r: number, a: number) {
			if (r < 3.2) { ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, 6.283); ctx.fill(); return; }
			ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath();
			for (let k = 0; k < 6; k++) {
				ctx.rotate(Math.PI / 3);
				ctx.moveTo(0, 0); ctx.lineTo(r, 0);
				ctx.moveTo(r * 0.55, 0); ctx.lineTo(r * 0.8, r * 0.28);
				ctx.moveTo(r * 0.55, 0); ctx.lineTo(r * 0.8, -r * 0.28);
			}
			ctx.stroke(); ctx.restore();
		}

		let raf = 0;
		const frame = (t: number) => {
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, w, h);
			ctx.save();
			ctx.beginPath(); ctx.rect(0, 0, w, h);
			for (const el of document.querySelectorAll(ZONE)) { const b = el.getBoundingClientRect(); ctx.rect(b.left, b.top, b.width, b.height); }
			ctx.clip('evenodd');
			ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
			for (const f of fiocchi) {
				f.y += f.v; f.a += f.g; f.x += Math.sin((t / 1000) * f.s + f.p) * 0.45;
				if (f.y > h + 12) { f.y = -12; f.x = Math.random() * w; }
				ctx.globalAlpha = 0.5 + f.r / 16;
				fiocco(f.x, f.y, f.r, f.a);
			}
			ctx.restore();
			raf = requestAnimationFrame(frame);
		};
		raf = requestAnimationFrame(frame);
		return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); };
	});
</script>

<canvas bind:this={cv} aria-hidden="true"></canvas>

<style>
	canvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; }
</style>
