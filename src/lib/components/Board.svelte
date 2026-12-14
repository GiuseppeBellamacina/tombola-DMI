<script lang="ts">
	import { game } from '#lib/game.svelte.ts';
	import { OFF } from '#lib/memes.ts';
	const rows = Array.from({ length: 9 }, (_, r) => ({ r: r + 1, nums: Array.from({ length: 10 }, (_, i) => r * 10 + i + 1) }));
</script>

<div class="board" role="table" aria-label="Tabellone">
	{#each rows as { r, nums }}
		<div class="row" style="--c:var(--c{r});--t:var(--t{r})" role="row">
			<div class="label">{nums[0]}–{nums[9]}</div>
			<div class="track">
				{#each nums as n}
					<div class="ball" data-n={n} class:hit={game.drawn.includes(n)} class:now={game.current === n} class:off={OFF.has(n)} role="cell" aria-label="{n}{game.drawn.includes(n) ? ' estratto' : ''}">
						<span>{OFF.has(n) ? "🎱" : n}</span>
					</div>
				{/each}
			</div>
		</div>
	{/each}
</div>

<style>
	.board { display: grid; gap: clamp(5px, 1vw, 10px); }
	.row { display: flex; align-items: center; background: linear-gradient(180deg, rgb(34 78 140 / .78), rgb(9 28 68 / .82)); border-radius: 999px; padding: 4px; box-shadow: 0 4px 0 rgb(0 0 0 / 0.3), inset 0 0 0 2px color-mix(in srgb, var(--c) 75%, transparent), 0 0 16px color-mix(in srgb, var(--c) 18%, transparent); backdrop-filter: blur(3px); }
	.label {
		flex: 0 0 clamp(54px, 9vw, 108px); text-align: center; color: #fff; font-weight: 800; font-size: clamp(.7rem, 1.4vw, 1.25rem);
		padding: clamp(4px, 1vw, 12px) 0; border-radius: 999px; background: linear-gradient(180deg, color-mix(in srgb, var(--c), #fff 25%), var(--c)); box-shadow: inset 0 -3px 0 rgb(0 0 0 / .15);
	}
	.track { flex: 1; display: grid; grid-template-columns: repeat(10, 1fr); justify-items: center; }
	/* non estratto: pallina piena del colore della riga, senza numero */
	.ball {
		position: relative; width: clamp(24px, 4.3vw, 52px); aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center;
		font-weight: 800; font-size: clamp(.7rem, 1.7vw, 1.5rem); color: transparent;
		background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--c), #fff 40%), var(--c) 65%); border: clamp(2px, .35vw, 4px) solid var(--c);
		box-shadow: 0 2px 0 rgb(0 0 0 / .22); transition: transform .3s;
	}
	/* estratto: pallina bianca col numero e alone, si distingue subito */
	.ball.hit {
		color: var(--c); background: radial-gradient(circle at 35% 30%, #fff, var(--t)); border-color: var(--c);
		box-shadow: 0 0 0 2px #fff, 0 0 14px var(--c); animation: pop .6s cubic-bezier(.3, 1.6, .5, 1);
	}
	.ball.off { opacity: .45; font-size: clamp(.6rem, 1.3vw, 1.1rem); }
	.ball.now::after { content: ""; position: absolute; inset: -4px; border-radius: 50%; border: 4px solid var(--c); animation: ping 1.4s ease-out infinite; }
	@keyframes ping { 0% { transform: scale(.95); opacity: 1; } 100% { transform: scale(1.9); opacity: 0; } }
	/* ultimo estratto: pallina d'oro, ingrandita, con alone */
	/* la riga col numero appena uscito sta sopra le altre: l'alone non finisce sotto la riga vicina */
	.row:has(.ball.now) { position: relative; z-index: 5; }
	.ball.now.hit { color: var(--ink); background: radial-gradient(circle at 35% 30%, #fff, #ffe9a6 55%, var(--gold)); border-color: #fff; }
	.ball.now { animation: pop .6s cubic-bezier(.3, 1.6, .5, 1), pulse 1.1s ease-in-out .6s infinite; z-index: 1; }
	@keyframes pop { 0% { transform: scale(.4); } 100% { transform: scale(1); } }
	@keyframes pulse { 0%, 100% { transform: scale(1); box-shadow: 0 0 0 3px var(--c), 0 0 16px 2px var(--c); } 50% { transform: scale(1.3); box-shadow: 0 0 0 4px var(--c), 0 0 30px 10px color-mix(in srgb, var(--c) 85%, transparent); } }
	@media (prefers-reduced-motion: reduce) { .ball, .ball.hit, .ball.now { animation: none; } .ball.now::after { display: none; } }
</style>
