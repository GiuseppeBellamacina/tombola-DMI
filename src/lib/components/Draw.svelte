<script lang="ts">
	import { game } from '#lib/game.svelte.ts';
	import { memeFor } from '#lib/memes.ts';
	import Confetti from './Confetti.svelte';
	import { celebrate } from '#lib/lights.ts';

	let confetti: Confetti;
	let spinning = $state(false);
	let shown = $state<number | null>(null); // numero mostrato nella palla grande (anche durante il rullo)
	let confirmReset = $state(false);

	const meme = $derived(game.current && !spinning ? memeFor(game.current) : null);
	const big = $derived(spinning ? shown : game.current);

	function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

	async function extract() {
		if (spinning || game.done) return;
		spinning = true;
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		// rullo cosmetico che rallenta; il numero vero esce solo alla fine, quindi il tabellone non spoilera.
		for (let i = 0, d = 40; !reduced && i < 24; i++, d *= 1.12) {
			shown = game.remaining[Math.floor(Math.random() * game.remaining.length)];
			await sleep(d);
		}
		game.draw();
		spinning = false;
		confetti.burst();
		celebrate();
	}

	function onkey(e: KeyboardEvent) {
		if ((e.key === ' ' || e.key === 'Enter') && e.target === document.body) { e.preventDefault(); extract(); }
	}
</script>

<svelte:window onkeydown={onkey} />
<Confetti bind:this={confetti} />

<aside class="panel">
	<div class="ballwrap">
		<div class="bigball" class:spin={spinning} class:empty={big === null}>
			{#key spinning ? 0 : game.current}<span class="num" class:land={!spinning && big !== null}>{big ?? '?'}</span>{/key}
		</div>
	</div>

	<div class="memecard" class:ready={!!meme}>
		{#if meme}
			{#key game.current}
				<div class="media">
					{#if meme.src && meme.video}
						<video src={meme.src} autoplay muted loop playsinline></video>
					{:else if meme.src}
						<img src={meme.src} alt={meme.caption} />
					{:else}
						<div class="soon">🎱</div>
					{/if}
				</div>
				<p>{meme.caption}</p>
			{/key}
		{:else}
			<p class="hint">{game.done ? 'TOMBOLA! Sono usciti tutti i numeri.' : spinning ? 'Estrazione in corso…' : 'Premi ESTRAI per far partire la tombola'}</p>
		{/if}
	</div>

	<button class="go" onclick={extract} disabled={spinning || game.done}>{game.done ? 'FINITA' : spinning ? '…' : 'ESTRAI'}</button>

	<div class="prev" aria-label="Ultimi tre numeri estratti">
		<small>Prima:</small>
		{#each [0, 1, 2] as i}
			<span class="mini" style="--o:{1 - i * 0.25}" class:none={game.previous[i] === undefined}>{game.previous[i] ?? '–'}</span>
		{/each}
	</div>

	<div class="foot">
		<span>{game.drawn.length}/90 estratti</span>
		{#if confirmReset}
			<button class="link" onclick={() => { game.reset(); confirmReset = false; }}>Sicuro? Azzera</button>
			<button class="link" onclick={() => (confirmReset = false)}>Annulla</button>
		{:else}
			<button class="link" onclick={() => (confirmReset = true)} disabled={!game.drawn.length || spinning}>Nuova partita</button>
		{/if}
	</div>
</aside>

<style>
	.panel { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 18px; border-radius: 26px; background: linear-gradient(180deg, rgb(255 255 255 / .12), rgb(255 255 255 / .05)); border: 2px solid rgb(247 185 40 / .6); box-shadow: 0 10px 30px rgb(0 0 0 / .35); backdrop-filter: blur(4px); }
	.ballwrap { perspective: 600px; }
	.bigball {
		width: clamp(130px, 22vw, 190px); aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center;
		background: radial-gradient(circle at 35% 28%, #fff 0, #ffe9a6 30%, var(--gold) 70%, var(--gold-d) 100%);
		box-shadow: 0 0 0 6px #fff, 0 0 0 10px var(--gold), 0 0 40px rgb(247 185 40 / .6), inset 0 -10px 20px rgb(0 0 0 / .2);
		color: var(--ink);
	}
	.bigball.empty { filter: saturate(.4) brightness(.9); }
	.bigball.spin { animation: shake .18s linear infinite; }
	.num { font-family: var(--display); font-size: clamp(3.4rem, 9vw, 5.6rem); line-height: 1; }
	.num.land { animation: land .7s cubic-bezier(.2, 1.7, .4, 1); }
	@keyframes land { 0% { transform: scale(.2) rotate(-25deg); opacity: 0; } 100% { transform: none; opacity: 1; } }
	@keyframes shake { 0%, 100% { transform: translate(0) rotate(0); } 25% { transform: translate(-4px, 3px) rotate(-3deg); } 75% { transform: translate(4px, -3px) rotate(3deg); } }

	.memecard { width: 100%; min-height: 150px; border-radius: 18px; background: rgb(10 3 35 / .55); padding: 10px; text-align: center; }
	.memecard.ready { animation: slide .5s cubic-bezier(.2, 1.3, .4, 1); }
	@keyframes slide { from { transform: translateY(24px) scale(.9); opacity: 0; } to { transform: none; opacity: 1; } }
	.media { border-radius: 12px; overflow: hidden; background: #000; display: grid; place-items: center; max-height: 280px; }
	.media :is(img, video) { width: 100%; max-height: 280px; object-fit: contain; display: block; }
	.soon { font-size: 4rem; padding: 24px; }
	.memecard p { margin: 10px 4px 2px; font-weight: 800; font-size: 1.05rem; line-height: 1.25; }
	.memecard .hint { opacity: .8; padding: 40px 8px; font-weight: 600; }

	.go {
		font-family: var(--display); font-size: 1.7rem; letter-spacing: .04em; color: #3a1d00; border: 0; border-radius: 999px; padding: 12px 52px;
		background: linear-gradient(180deg, #ffe27a, var(--gold) 55%, #e39a10); box-shadow: 0 6px 0 var(--gold-d), 0 10px 24px rgb(0 0 0 / .4);
		transition: transform .12s, box-shadow .12s, filter .15s;
	}
	.go:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.08); }
	.go:active:not(:disabled) { transform: translateY(5px); box-shadow: 0 1px 0 var(--gold-d); }
	.go:disabled { filter: grayscale(.6) brightness(.8); cursor: default; }

	.prev { display: flex; align-items: center; gap: 10px; }
	.prev small { font-weight: 800; opacity: .85; }
	.mini { width: 46px; aspect-ratio: 1; display: grid; place-items: center; border-radius: 50%; font-weight: 800; font-size: 1.25rem; color: var(--ink); background: radial-gradient(circle at 35% 30%, #fff, #ffe9a6 60%, var(--gold)); box-shadow: 0 0 0 3px #fff; opacity: var(--o); }
	.mini.none { background: rgb(255 255 255 / .12); color: #fff; box-shadow: 0 0 0 2px rgb(255 255 255 / .3); }

	.foot { display: flex; gap: 14px; align-items: center; font-size: .9rem; opacity: .9; flex-wrap: wrap; justify-content: center; }
	.link { background: none; border: 0; color: #ffd84a; text-decoration: underline; padding: 4px; }
	.link:disabled { opacity: .4; cursor: default; }
	@media (prefers-reduced-motion: reduce) { .bigball.spin, .num.land, .memecard.ready { animation: none; } }
</style>
