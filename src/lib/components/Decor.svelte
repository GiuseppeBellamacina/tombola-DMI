<script lang="ts">
	// Generatore pseudo-casuale con seme fisso: stesso risultato in prerender e nel browser.
	// front: strato sopra al tabellone, con pochi coriandoli e scintille come nell'originale
	let { front = false }: { front?: boolean } = $props();
	let seed = front ? 99 : 7;
	const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const colors = ['#f7b928', '#e63950', '#2f6fd6', '#1fb38f', '#e75a9f', '#ffffff', '#ee6a2b', '#9be7ff', '#b07cff'];
	// lo strato davanti resta nella metà bassa, così non copre stelle e insegna
	const Y = () => (front ? 44 + rnd() * 56 : rnd() * 100);
	const pick =<T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

	const confetti = Array.from({ length: front ? 34 : 80 }, () => ({ x: rnd() * 100, y: Y(), w: 4 + rnd() * 9, h: 2 + rnd() * 4, r: rnd() * 360, c: pick(colors), round: rnd() < 0.25, d: rnd() * 5, t: 5 + rnd() * 6 }));
	const stars = Array.from({ length: front ? 5 : 34 }, () => ({ x: rnd() * 100, y: Y(), s: 14 + rnd() * 22, r: rnd() * 40 - 20, c: pick(['#f7b928', '#f7b928', '#ffd84a', '#e63950', '#1fb38f', '#9be7ff']), d: rnd() * 4 }));
	const sparks = Array.from({ length: front ? 16 : 34 }, () => ({ x: rnd() * 100, y: Y(), s: 8 + rnd() * 22, d: rnd() * 4, w: rnd() < 0.8 }));
</script>

<div class="decor" class:front aria-hidden="true">
	{#each confetti as c}
		<i class="cf" style="left:{c.x}%;top:{c.y}%;width:{c.w}px;height:{c.round ? c.w : c.h}px;background:{c.c};border-radius:{c.round ? '50%' : '1px'};--r:{c.r}deg;animation-delay:{c.d}s;animation-duration:{c.t}s"></i>
	{/each}
	{#each stars as s}
		<svg class="st" viewBox="0 0 100 100" style="left:{s.x}%;top:{s.y}%;width:{s.s}px;--r:{s.r}deg;animation-delay:{s.d}s">
			<polygon points="50,5 61,38 96,38 68,59 79,92 50,72 21,92 32,59 4,38 39,38" fill={s.c} stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linejoin="round" />
		</svg>
	{/each}
	{#each sparks as s}
		<b class="sp" style="left:{s.x}%;top:{s.y}%;width:{s.s}px;height:{s.s}px;animation-delay:{s.d}s;background:{s.w ? '#fff' : '#cfe9ff'}"></b>
	{/each}
</div>

<style>
	.decor { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
	.decor.front { z-index: 3; }
	.cf { position: absolute; opacity: .85; transform: rotate(var(--r)); animation: drift 7s ease-in-out infinite; }
	.st { position: absolute; transform: rotate(var(--r)); filter: drop-shadow(0 2px 3px rgb(0 0 0 / .35)); animation: bob 4.5s ease-in-out infinite; }
	.sp { position: absolute; clip-path: polygon(50% 0, 58% 42%, 100% 50%, 58% 58%, 50% 100%, 42% 58%, 0 50%, 42% 42%); opacity: .0; animation: twinkle 3.4s ease-in-out infinite; }
	@keyframes drift { 0%, 100% { transform: rotate(var(--r)) translateY(0); } 50% { transform: rotate(calc(var(--r) + 40deg)) translateY(10px); } }
	@keyframes bob { 0%, 100% { transform: rotate(var(--r)) scale(1); } 50% { transform: rotate(calc(var(--r) + 12deg)) scale(1.12); } }
	@keyframes twinkle { 0%, 100% { opacity: 0; transform: scale(.3); } 50% { opacity: .95; transform: scale(1); } }
	@media (prefers-reduced-motion: reduce) { .cf, .st, .sp { animation: none; } .sp { opacity: .6; } }
</style>
