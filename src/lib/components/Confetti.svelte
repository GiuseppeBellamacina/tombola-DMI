<script lang="ts">
	let canvas: HTMLCanvasElement;
	type P = { x: number; y: number; vx: number; vy: number; s: number; r: number; vr: number; c: string; life: number };
	let ps: P[] = [];
	let raf = 0;
	const colors = ['#f7b928', '#e63950', '#2f6fd6', '#1f9e86', '#e75a9f', '#fff', '#ee6a2b'];

	export function burst(x = 0.5, y = 0.35) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const w = canvas.width, h = canvas.height;
		for (let i = 0; i < 150; i++) {
			const a = Math.random() * Math.PI * 2, v = 6 + Math.random() * 12;
			ps.push({ x: w * x, y: h * y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: colors[i % colors.length], life: 1 });
		}
		if (!raf) raf = requestAnimationFrame(tick);
	}

	function tick() {
		const ctx = canvas.getContext('2d')!;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ps = ps.filter((p) => p.life > 0 && p.y < canvas.height + 20);
		for (const p of ps) {
			p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 0.006;
			ctx.save(); ctx.globalAlpha = Math.max(p.life, 0); ctx.translate(p.x, p.y); ctx.rotate(p.r);
			ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
		}
		raf = ps.length ? requestAnimationFrame(tick) : 0;
	}

	function size() { canvas.width = innerWidth; canvas.height = innerHeight; }
</script>

<svelte:window onresize={size} />
<canvas bind:this={canvas} {@attach (c) => { c.width = innerWidth; c.height = innerHeight; }} aria-hidden="true"></canvas>

<style>
	canvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 20; }
</style>
