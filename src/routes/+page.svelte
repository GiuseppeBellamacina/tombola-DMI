<script lang="ts">
	import { onMount } from 'svelte';
	import { game } from '#lib/game.svelte.ts';
	import Board from '#lib/components/Board.svelte';
	import Draw from '#lib/components/Draw.svelte';

	onMount(() => game.load());
</script>

<main>
	<div class="top">
		<svg class="bigstar l" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".55" stop-color="#f7b928"/><stop offset="1" stop-color="#d98a06"/></linearGradient></defs><polygon points="50,4 62,37 97,38 69,59 80,93 50,73 20,93 31,59 3,38 38,37" fill="url(#gl)" stroke="#fff6c8" stroke-width="3.5" stroke-linejoin="round"/></svg>
	<header class="sign">
		<h1>TOMBOLA DMI</h1>
		<p class="sub">★ BUONA FORTUNA A TUTTI ★</p>
	</header>
		<svg class="bigstar r" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".55" stop-color="#f7b928"/><stop offset="1" stop-color="#d98a06"/></linearGradient></defs><polygon points="50,4 62,37 97,38 69,59 80,93 50,73 20,93 31,59 3,38 38,37" fill="url(#gr)" stroke="#fff6c8" stroke-width="3.5" stroke-linejoin="round"/></svg>
	</div>

	<div class="grid">
		<Draw />
		<Board />
	</div>

	<footer class="awards">AMBO <i>★</i> TERNA <i>★</i> QUATERNA <i>★</i> CINQUINA <i>★</i> TOMBOLA</footer>
</main>

<style>
	main { position: relative; z-index: 1; max-width: 1500px; margin: 0 auto; padding: 34px clamp(18px, 3vw, 44px) 40px; }
	.top { position: relative; display: flex; justify-content: center; align-items: center; gap: clamp(8px, 3vw, 60px); margin-bottom: 26px; }
	.bigstar { flex: 0 0 auto; width: clamp(54px, 9vw, 130px); filter: drop-shadow(0 4px 6px rgb(0 0 0 / .4)); animation: bob 4s ease-in-out infinite; }
	.bigstar.l { transform: rotate(-12deg); } .bigstar.r { transform: rotate(14deg); animation-delay: 1s; }
	@keyframes bob { 0%, 100% { translate: 0 0; scale: 1; } 50% { translate: 0 -8px; scale: 1.08; } }
	.sign::before, .sign::after { content: ''; position: absolute; left: 14px; right: 14px; height: 14px; background-size: 72px 14px; background-repeat: repeat-x; animation: blink 1.4s steps(1) infinite;
		background-image: radial-gradient(circle at 9px 7px, #ffe27a 5px, transparent 6px), radial-gradient(circle at 33px 7px, #fff 5px, transparent 6px), radial-gradient(circle at 57px 7px, #ffe27a 5px, transparent 6px); }
	.sign::before { top: 8px; } .sign::after { bottom: 8px; animation-delay: .7s; }
	@keyframes blink { 0%, 100% { filter: brightness(1.3) drop-shadow(0 0 3px #fff3a8); } 50% { filter: brightness(.65); } }
	.sign {
		position: relative; width: min(760px, 100%); margin: 0; text-align: center; padding: 22px 20px 34px; border-radius: 28px;
		background: linear-gradient(180deg, #ee4a5e, #c61d37 55%, #a5122c); border: 6px solid var(--gold);
		box-shadow: 0 0 0 3px #7a4a00, 0 14px 30px rgb(0 0 0 / .45), inset 0 0 40px rgb(0 0 0 / .25); animation: glow 2.4s ease-in-out infinite;
	}
	h1 {
		margin: 0; font-family: var(--display); font-weight: 400; font-size: clamp(2.2rem, 7.5vw, 5.4rem); line-height: 1.05; color: #fff;
		-webkit-text-stroke: clamp(2px, .4vw, 4px) var(--gold); paint-order: stroke fill; text-shadow: 4px 5px 0 #6b0d1f, 0 0 24px rgb(255 220 120 / .5);
	}
	.sub {
		position: absolute; left: 50%; bottom: -16px; transform: translateX(-50%); margin: 0; white-space: nowrap; padding: 4px 20px;
		font-size: clamp(.75rem, 1.7vw, 1.15rem); font-weight: 800; letter-spacing: .04em; background: #2a1005; color: #fff; border: 2px solid var(--gold); border-radius: 999px;
	}
	@keyframes glow { 0%, 100% { box-shadow: 0 0 0 3px #7a4a00, 0 14px 30px rgb(0 0 0 / .45), inset 0 0 40px rgb(0 0 0 / .25), 0 0 18px rgb(247 185 40 / .3); } 50% { box-shadow: 0 0 0 3px #7a4a00, 0 14px 30px rgb(0 0 0 / .45), inset 0 0 40px rgb(0 0 0 / .25), 0 0 44px rgb(247 185 40 / .75); } }

	.grid { display: grid; gap: 22px; align-items: start; margin-top: 44px; }
	@media (min-width: 1000px) { .grid { grid-template-columns: 360px 1fr; } .grid > :global(aside) { position: sticky; top: 24px; } }

	.awards {
		width: min(860px, 100%); margin: 28px auto 0; text-align: center; padding: 10px 18px; border-radius: 999px; font-weight: 800; color: #3a1d00; letter-spacing: .03em;
		font-size: clamp(.7rem, 1.9vw, 1.25rem); background: linear-gradient(180deg, #ffe27a, var(--gold) 55%, #e39a10); border: 2px solid #fff3b0; box-shadow: 0 5px 0 var(--gold-d), 0 10px 24px rgb(0 0 0 / .4);
	}
	.awards i { color: #e63950; font-style: normal; margin: 0 .3em; }
	@media (prefers-reduced-motion: reduce) { .sign, .bigstar, .sign::before, .sign::after { animation: none; } }
	@media (max-width: 520px) { .bigstar { display: none; } }
</style>
