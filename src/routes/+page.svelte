<script lang="ts">
	import { onMount } from 'svelte';
	import { game } from '#lib/game.svelte.ts';
	import Board from '#lib/components/Board.svelte';
	import Draw from '#lib/components/Draw.svelte';

	onMount(() => game.load());
</script>

<main>
	<header class="sign">
		<h1>TOMBOLA DMI</h1>
		<p class="sub">★ BUONA FORTUNA A TUTTI ★</p>
	</header>

	<div class="grid">
		<Draw />
		<Board />
	</div>

	<footer class="awards">AMBO <i>★</i> TERNA <i>★</i> QUATERNA <i>★</i> CINQUINA <i>★</i> TOMBOLA</footer>
</main>

<style>
	main { position: relative; z-index: 1; max-width: 1500px; margin: 0 auto; padding: 34px clamp(18px, 3vw, 44px) 40px; }
	.sign {
		position: relative; width: min(760px, 100%); margin: 0 auto 26px; text-align: center; padding: 22px 20px 34px; border-radius: 28px;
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

	.grid { display: grid; gap: 22px; align-items: start; margin-top: 34px; }
	@media (min-width: 1000px) { .grid { grid-template-columns: 360px 1fr; } .grid > :global(aside) { position: sticky; top: 24px; } }

	.awards {
		width: min(860px, 100%); margin: 28px auto 0; text-align: center; padding: 10px 18px; border-radius: 999px; font-weight: 800; color: #3a1d00; letter-spacing: .03em;
		font-size: clamp(.7rem, 1.9vw, 1.25rem); background: linear-gradient(180deg, #ffe27a, var(--gold) 55%, #e39a10); border: 2px solid #fff3b0; box-shadow: 0 5px 0 var(--gold-d), 0 10px 24px rgb(0 0 0 / .4);
	}
	.awards i { color: #e63950; font-style: normal; margin: 0 .3em; }
	@media (prefers-reduced-motion: reduce) { .sign { animation: none; } }
</style>
