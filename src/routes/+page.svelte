<script lang="ts">
	import Board from '#lib/components/Board.svelte';
	import Draw from '#lib/components/Draw.svelte';
	import Debug from '#lib/components/Debug.svelte';
	import Paesaggio from '#lib/components/Paesaggio.svelte';
	import Premi from '#lib/components/Premi.svelte';
	import { strip } from '#lib/lights.ts';
	import { intro } from '#lib/intro.svelte.ts';

	// Su schermi larghi rimpicciolisce tutto il contenuto finché sta intero nella finestra: niente scroll.
	function fit(el: HTMLElement) {
		const run = () => {
			el.style.zoom = '1';
			if (innerWidth < 1000) return; // su telefono si scorre
			const main = el.parentElement!;
			const cs = getComputedStyle(main);
			const room = main.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
			el.style.zoom = String(Math.max(0.4, Math.min(1, room / el.offsetHeight)));
		};
		run();
		addEventListener('resize', run);
		document.fonts.ready.then(run);
		return () => removeEventListener('resize', run);
	}

	const STAR = '50,4 62,37 97,38 69,59 80,93 50,73 20,93 31,59 3,38 38,37';
	// stelline di contorno a ogni stella grande: [sinistra %, alto %, grandezza px, colore, ritardo s]
	const minis: [number, number, number, string, number][] = [
		[-38, 6, 26, '#ffd84a', 0], [112, -14, 20, '#ffffff', 0.8], [124, 52, 30, '#f7b928', 1.6],
		[-26, 88, 20, '#9be7ff', 2.2], [40, 118, 24, '#ff9bd0', 0.4], [60, -34, 18, '#1fb38f', 1.2]
	];
</script>

{#snippet bigstar(side: string)}
	<div class="starwrap {side}" aria-hidden="true">
		<svg class="bigstar" viewBox="0 0 100 100">
			<defs><linearGradient id="g{side}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8" /><stop offset=".55" stop-color="#f7b928" /><stop offset="1" stop-color="#d98a06" /></linearGradient></defs>
			<polygon points={STAR} fill="url(#g{side})" stroke="#fff6c8" stroke-width="3.5" stroke-linejoin="round" />
		</svg>
		{#each minis as [x, y, s, c, d]}
			<svg class="mini" viewBox="0 0 100 100" style="left:{x}%;top:{y}%;width:{s}px;animation-delay:{d}s"><polygon points={STAR} fill={c} stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-linejoin="round" /></svg>
		{/each}
		<b class="shine" style="left:8%;top:6%"></b><b class="shine s2" style="left:86%;top:70%"></b>
	</div>
{/snippet}

<Paesaggio />
{#if !intro.aperto}
	<button class="inizia" {@attach (b) => b.focus()} onclick={() => (intro.aperto = true)}>INIZIA</button>
{/if}
<div class="page" class:nascosta={!intro.aperto} inert={!intro.aperto}>
<main>
<div class="fit" {@attach fit}>
	<div class="hero">
		<div class="rays" aria-hidden="true"></div>
		<div class="beam" aria-hidden="true"></div>
		{@render bigstar('l')}
		<header class="sign">
			<div class="strip sm top" {@attach strip('sign', 'top', 26)}></div>
			<div class="strip sm right" {@attach strip('sign', 'right', 26)}></div>
			<div class="strip sm bottom" {@attach strip('sign', 'bottom', 26)}></div>
			<div class="strip sm left" {@attach strip('sign', 'left', 26)}></div>
			<h1>TOMBOLA DI MATEMATICA</h1>
			<p class="sub">★ BUONA FORTUNA A TUTTI ★</p>
		</header>
		{@render bigstar('r')}
	</div>

	<div class="grid">
		<Draw />
		<Board />
	</div>
</div>
</main>
</div>

<Premi />
{#if import.meta.env.DEV}<Debug />{/if}

<style>
	/* ritaglia raggiera e fascio: senza, sbordano e fanno scorrere la pagina */
	.page { position: relative; overflow: clip; transition: opacity .9s ease, visibility .9s; }
	.page.nascosta { opacity: 0; visibility: hidden; pointer-events: none; }
	.inizia {
		position: fixed; z-index: 30; left: 50%; bottom: clamp(28px, 7vh, 80px); translate: -50% 0; padding: 14px 54px; border-radius: 999px; cursor: pointer;
		font: inherit; font-family: var(--display); font-size: clamp(1.3rem, 2.4vw, 1.9rem); letter-spacing: .06em; color: #3a1d00; border: 3px solid #fff6c8;
		background: linear-gradient(180deg, #ffe27a, var(--gold) 55%, #e39a10); box-shadow: 0 8px 22px rgb(0 0 0 / .5), 0 0 26px rgb(247 185 40 / .6);
		animation: pulsa 2.2s ease-in-out infinite;
	}
	.inizia:hover { filter: brightness(1.08); scale: 1.04; } .inizia:active { scale: .97; }
	@keyframes pulsa { 0%, 100% { box-shadow: 0 8px 22px rgb(0 0 0 / .5), 0 0 16px rgb(247 185 40 / .4); } 50% { box-shadow: 0 8px 22px rgb(0 0 0 / .5), 0 0 40px rgb(247 185 40 / .95); } }
	main { position: relative; z-index: 1; max-width: 1500px; min-height: 100dvh; margin: 0 auto; padding: 40px clamp(22px, 3vw, 48px); display: flex; flex-direction: column; justify-content: center; align-items: center; }
	.fit { width: 100%; display: flex; flex-direction: column; align-items: center; }
	@media (min-width: 1000px) { main { height: 100dvh; min-height: 0; padding-block: 28px; } }
	.hero { position: relative; width: 100%; display: flex; justify-content: center; align-items: center; gap: clamp(14px, 4vw, 90px); margin-bottom: 34px; }

	/* raggiera e fascio di luce che escono da dietro l'insegna */
	.rays {
		position: absolute; z-index: -2; left: 50%; top: 50%; width: min(2200px, 220vw); aspect-ratio: 1; translate: -50% -50%; pointer-events: none;
		background: repeating-conic-gradient(from 0deg, rgb(170 255 235 / .09) 0 5deg, transparent 5deg 15deg);
		-webkit-mask: radial-gradient(circle, #000 0, rgb(0 0 0 / .5) 22%, transparent 52%); mask: radial-gradient(circle, #000 0, rgb(0 0 0 / .5) 22%, transparent 52%);
		animation: spin 140s linear infinite;
	}
	.beam {
		position: absolute; z-index: -1; left: 50%; bottom: 40%; width: min(760px, 90%); height: 100vh; translate: -50% 0; pointer-events: none;
		background: linear-gradient(to top, rgb(150 240 255 / .38), rgb(200 180 255 / .10) 55%, transparent 100%);
		clip-path: polygon(30% 100%, 70% 100%, 100% 0, 0 0); filter: blur(10px); animation: beam 5s ease-in-out infinite;
	}
	@keyframes spin { to { rotate: 360deg; } }
	@keyframes beam { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }

	.starwrap { position: relative; flex: 0 0 auto; width: clamp(58px, 9.5vw, 140px); }
	.starwrap.l { rotate: -12deg; } .starwrap.r { rotate: 14deg; }
	.bigstar { display: block; width: 100%; filter: drop-shadow(0 4px 8px rgb(0 0 0 / .45)) drop-shadow(0 0 14px rgb(247 185 40 / .45)); animation: bob 4s ease-in-out infinite; }
	.starwrap.r .bigstar { animation-delay: 1s; }
	.mini { position: absolute; filter: drop-shadow(0 2px 3px rgb(0 0 0 / .4)); animation: bob 3.4s ease-in-out infinite; }
	.shine { position: absolute; width: 22%; aspect-ratio: 1; background: #fff; clip-path: polygon(50% 0, 58% 42%, 100% 50%, 58% 58%, 50% 100%, 42% 58%, 0 50%, 42% 42%); animation: glint 2.6s ease-in-out infinite; }
	.shine.s2 { animation-delay: 1.3s; width: 16%; }
	@keyframes bob { 0%, 100% { translate: 0 0; scale: 1; } 50% { translate: 0 -8px; scale: 1.08; } }
	@keyframes glint { 0%, 100% { opacity: 0; scale: .3; } 50% { opacity: 1; scale: 1; } }

	.sign {
		position: relative; container-type: inline-size; flex: 0 1 860px; min-width: 0; text-align: center; padding: 40px 44px 38px; border-radius: 28px;
		background: linear-gradient(180deg, rgb(255 255 255 / .3), rgb(255 255 255 / 0) 42%), linear-gradient(180deg, #f2566a, #c61d37 55%, #9c0f27); border: 7px solid var(--gold);
		box-shadow: 0 0 0 3px #7a4a00, 0 14px 30px rgb(0 0 0 / .45), inset 0 0 40px rgb(0 0 0 / .25); animation: glow 2.4s ease-in-out infinite;
	}
	.strip { position: absolute; display: flex; justify-content: space-between; align-items: center; }
	.strip.top, .strip.bottom { left: 24px; right: 24px; height: 12px; flex-direction: row; }
	.strip.left, .strip.right { top: 24px; bottom: 24px; width: 12px; flex-direction: column; }
	.strip.top { top: 12px; } .strip.bottom { bottom: 12px; } .strip.left { left: 12px; } .strip.right { right: 12px; }
	h1 {
		margin: 0; font-family: var(--display); font-weight: 400; font-size: clamp(1rem, 5.8cqw, 3.4rem); line-height: 1.1; white-space: nowrap; color: #fff;
		-webkit-text-stroke: clamp(3px, .5vw, 6px) var(--gold); paint-order: stroke fill;
		text-shadow: 1px 1px 0 #7a0f22, 2px 2px 0 #7a0f22, 3px 3px 0 #7a0f22, 4px 4px 0 #6b0d1f, 5px 5px 0 #6b0d1f, 6px 7px 0 #5a0b1a, 0 0 28px rgb(255 220 120 / .55);
	}
	.sub {
		display: inline-block; margin: 14px 0 0; padding: 4px 20px; white-space: nowrap;
		font-size: clamp(.7rem, 1.6vw, 1.1rem); font-weight: 800; letter-spacing: .04em; background: #2a1005; color: #fff; border: 2px solid var(--gold); border-radius: 999px;
	}
	@keyframes glow { 0%, 100% { box-shadow: 0 0 0 3px #7a4a00, 0 14px 30px rgb(0 0 0 / .45), inset 0 0 40px rgb(0 0 0 / .25), 0 0 18px rgb(247 185 40 / .3); } 50% { box-shadow: 0 0 0 3px #7a4a00, 0 14px 30px rgb(0 0 0 / .45), inset 0 0 40px rgb(0 0 0 / .25), 0 0 44px rgb(247 185 40 / .75); } }

	.grid { display: grid; gap: 22px; align-items: center; justify-content: center; width: 100%; }
	@media (min-width: 1000px) { .grid { grid-template-columns: clamp(360px, 30vw, 450px) minmax(0, 1fr); } }
	@media (prefers-reduced-motion: reduce) { .inizia, .sign, .bigstar, .mini, .shine, .rays, .beam { animation: none; } .shine { opacity: .8; } }
	@media (max-width: 700px) { main { padding-top: 70px; } .starwrap { display: none; } .sign { padding: 34px 26px 32px; } .strip.top, .strip.bottom { left: 16px; right: 16px; } }
</style>
