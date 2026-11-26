<script lang="ts">
	import { onMount } from 'svelte';
	import { game } from '#lib/game.svelte.ts';
	import Board from '#lib/components/Board.svelte';
	import Draw from '#lib/components/Draw.svelte';
	import { strip } from '#lib/lights.ts';
	import Debug from '#lib/components/Debug.svelte';

	onMount(() => game.load());
</script>

<main>
	<div class="top">
		<svg class="bigstar l" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".55" stop-color="#f7b928"/><stop offset="1" stop-color="#d98a06"/></linearGradient></defs><polygon points="50,4 62,37 97,38 69,59 80,93 50,73 20,93 31,59 3,38 38,37" fill="url(#gl)" stroke="#fff6c8" stroke-width="3.5" stroke-linejoin="round"/></svg>
		<header class="sign">
			<div class="strip sm top" {@attach strip('sign', 'top', 26)}></div>
			<div class="strip sm right" {@attach strip('sign', 'right', 26)}></div>
			<div class="strip sm bottom" {@attach strip('sign', 'bottom', 26)}></div>
			<div class="strip sm left" {@attach strip('sign', 'left', 26)}></div>
			<h1>TOMBOLA DMI</h1>
			<p class="sub">★ BUONA FORTUNA A TUTTI ★</p>
		</header>
		<svg class="bigstar r" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".55" stop-color="#f7b928"/><stop offset="1" stop-color="#d98a06"/></linearGradient></defs><polygon points="50,4 62,37 97,38 69,59 80,93 50,73 20,93 31,59 3,38 38,37" fill="url(#gr)" stroke="#fff6c8" stroke-width="3.5" stroke-linejoin="round"/></svg>
	</div>

	<div class="grid">
		<Draw />
		<Board />
	</div>
</main>

{#if import.meta.env.DEV}<Debug />{/if}

<style>
	main { position: relative; z-index: 1; max-width: 1500px; min-height: 100dvh; margin: 0 auto; padding: 40px clamp(22px, 3vw, 48px); display: flex; flex-direction: column; justify-content: center; align-items: center; }
	.top { display: flex; justify-content: center; align-items: center; gap: clamp(8px, 3vw, 60px); margin-bottom: 34px; }
	.bigstar { flex: 0 0 auto; width: clamp(54px, 9vw, 130px); filter: drop-shadow(0 4px 6px rgb(0 0 0 / .4)); animation: bob 4s ease-in-out infinite; }
	.bigstar.l { transform: rotate(-12deg); } .bigstar.r { transform: rotate(14deg); animation-delay: 1s; }
	@keyframes bob { 0%, 100% { translate: 0 0; scale: 1; } 50% { translate: 0 -8px; scale: 1.08; } }

	.sign {
		position: relative; width: min(860px, 100%); text-align: center; padding: 40px 44px 38px; border-radius: 28px;
		background: linear-gradient(180deg, #ee4a5e, #c61d37 55%, #a5122c); border: 6px solid var(--gold);
		box-shadow: 0 0 0 3px #7a4a00, 0 14px 30px rgb(0 0 0 / .45), inset 0 0 40px rgb(0 0 0 / .25); animation: glow 2.4s ease-in-out infinite;
	}
	.strip { position: absolute; display: flex; justify-content: space-between; align-items: center; }
	.strip.top, .strip.bottom { left: 24px; right: 24px; height: 12px; flex-direction: row; }
	.strip.left, .strip.right { top: 24px; bottom: 24px; width: 12px; flex-direction: column; }
	.strip.top { top: 12px; } .strip.bottom { bottom: 12px; } .strip.left { left: 12px; } .strip.right { right: 12px; }
	h1 {
		margin: 0; font-family: var(--display); font-weight: 400; font-size: clamp(2rem, 6.2vw, 4.6rem); line-height: 1.1; color: #fff;
		-webkit-text-stroke: clamp(2px, .35vw, 4px) var(--gold); paint-order: stroke fill; text-shadow: 4px 5px 0 #6b0d1f, 0 0 24px rgb(255 220 120 / .5);
	}
	.sub {
		display: inline-block; margin: 14px 0 0; padding: 4px 20px; white-space: nowrap;
		font-size: clamp(.7rem, 1.6vw, 1.1rem); font-weight: 800; letter-spacing: .04em; background: #2a1005; color: #fff; border: 2px solid var(--gold); border-radius: 999px;
	}
	@keyframes glow { 0%, 100% { box-shadow: 0 0 0 3px #7a4a00, 0 14px 30px rgb(0 0 0 / .45), inset 0 0 40px rgb(0 0 0 / .25), 0 0 18px rgb(247 185 40 / .3); } 50% { box-shadow: 0 0 0 3px #7a4a00, 0 14px 30px rgb(0 0 0 / .45), inset 0 0 40px rgb(0 0 0 / .25), 0 0 44px rgb(247 185 40 / .75); } }

	.grid { display: grid; gap: 22px; align-items: center; justify-content: center; width: 100%; }
	@media (min-width: 1000px) { .grid { grid-template-columns: 360px minmax(0, 1fr); } }
	@media (prefers-reduced-motion: reduce) { .sign, .bigstar { animation: none; } }
	@media (max-width: 520px) { .bigstar { display: none; } .sign { padding: 34px 26px 32px; } .strip.top, .strip.bottom { left: 16px; right: 16px; } }
</style>
