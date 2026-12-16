<script lang="ts">
	import { game } from '#lib/game.svelte.ts';
	import { memeFor } from '#lib/memes.ts';
	import Confetti from './Confetti.svelte';
	import { celebrate } from '#lib/lights.ts';
	import { onMount } from 'svelte';
	import { battute } from '#lib/battute.ts';
	import { partita } from '#lib/partita.svelte.ts';
	import { intro } from '#lib/intro.svelte.ts';

	let confetti: Confetti;
	let spinning = $state(false);
	let shown = $state<number | null>(null); // numero mostrato nella palla grande (anche durante il rullo)
	let confirmReset = $state(false);

	// prima dell'inizio nel riquadro girano le battute, in ordine casuale (il rimescolamento parte dopo il caricamento)
	let ordine = $state(battute.map((_, i) => i));
	let k = $state(0);
	// ogni lettera e' una lampadina: parole intere (non si spezzano) e lettere numerate per sfasare i colori
	const COL_LUCI = ['#ffd84a', '#ff7a8a', '#6ff0cf', '#7cc8ff'];
	function parole(t: string) {
		let i = 0;
		return t.split(' ').map((p) => ({ lettere: [...p].map((c) => ({ c, i: i++ })) }));
	}
	const natale = ['🎄', '🎅', '⭐', '🎁', '⛄', '🦌', '🔔', '🍪', '🧦', '❄️', '🤶', '🕯️'];
	onMount(() => {
		ordine = battute.map((_, i) => i).sort(() => Math.random() - 0.5);
		const t = setInterval(() => (k = (k + 1) % ordine.length), 6500);
		return () => clearInterval(t);
	});

	const cur = $derived(game.preview ?? game.current);
	const meme = $derived(cur && !spinning ? memeFor(cur) : null);
	const big = $derived(spinning ? shown : cur);

	function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

	let waiting = $state(false); // avviso di vincita aperto: si estrae dopo «Avanti»

	let onAmbo = () => {};
	let ambo = $state(false); // scritta a tutto schermo prima del secondo numero

	async function extract() {
		if (spinning || waiting || game.done) return;
		waiting = true;
		if (game.drawn.length === 1) {
			ambo = true;
			await new Promise<void>((r) => { const t = setTimeout(r, 3500); onAmbo = () => { clearTimeout(t); r(); }; });
			ambo = false;
		}
		await partita.avvisa(); // eventuali vincite dell'ultimo numero, annunciate solo ora
		waiting = false;
		spinning = true;
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		// rullo cosmetico che rallenta; il numero vero esce solo alla fine, quindi il tabellone non spoilera.
		for (let i = 0, d = 35; !reduced && i < 12; i++, d *= 1.15) {
			shown = game.remaining[Math.floor(Math.random() * game.remaining.length)];
			await sleep(d);
		}
		const n = game.draw();
		spinning = false;
		// i coriandoli partono dalla casella del numero nel tabellone
		const r = document.querySelector(`[data-n="${n}"]`)?.getBoundingClientRect();
		r ? confetti.burst((r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight) : confetti.burst();
		celebrate();
	}

	function onkey(e: KeyboardEvent) {
		if (intro.aperto && (e.key === ' ' || e.key === 'Enter') && e.target === document.body) { e.preventDefault(); extract(); }
	}
</script>

<svelte:window onkeydown={onkey} />
<Confetti bind:this={confetti} />

{#if ambo}
	<button class="ambo" onclick={() => onAmbo()}>Chi ha detto ambo<br />esca fuori</button>
{/if}

<aside class="panel">
	<div class="ballwrap">
		<div class="bigball" class:spin={spinning} class:empty={big === null}>
			{#key spinning ? 0 : (cur ?? 'e' + k)}<span class="num" class:land={!spinning}>{big ?? natale[k % natale.length]}</span>{/key}
		</div>
	</div>

	<div class="memecard" class:blank={meme && !meme.src}>
		<div class="media">
			{#if meme}
				{#key cur}
					<div class="fill">
						{#if meme.src && meme.video}
							<video class="bg" src={meme.src} autoplay muted loop playsinline aria-hidden="true"></video>
								<video src={meme.src} autoplay muted loop playsinline></video>
						{:else if meme.src}
							<img class="bg" src={meme.src} alt="" aria-hidden="true" />
								<img src={meme.src} alt={meme.caption} />
						{:else}
							<div class="soon">🎱</div>
						{/if}
					</div>
				{/key}
			{:else}
				{#if !game.done && !spinning}
					{#key k}<p class="joke" aria-label={battute[ordine[k]]}>{#each parole(battute[ordine[k]]) as p}<span class="w" aria-hidden="true">{#each p.lettere as l}<span class="l" style="--i:{l.i};--cl:{COL_LUCI[l.i % COL_LUCI.length]}">{l.c}</span>{/each}</span>{' '}{/each}</p>{/key}
					<p class="start">Premi ESTRAI per iniziare</p>
				{:else}
					<p class="hint">{game.done ? 'TOMBOLA! Sono usciti tutti i numeri.' : 'Estrazione in corso…'}</p>
				{/if}
			{/if}
		</div>
		<p class="cap">{meme?.caption ?? ''}</p>
	</div>

	<button class="go" onclick={extract} disabled={spinning || waiting || game.done}>{game.done ? 'FINITA' : spinning ? '…' : 'ESTRAI'}</button>

	<div class="prev" aria-label="Ultimi tre numeri estratti">
		<small>Prima:</small>
		{#each [0, 1, 2] as i}
			<span class="mini" style="--o:{1 - i * 0.25}" class:none={game.previous[i] === undefined}>{game.previous[i] ?? '–'}</span>
		{/each}
	</div>

	<div class="foot">
		<span>{game.drawn.length}/{game.total} estratti</span>
		{#if confirmReset}
			<button class="link" onclick={() => { game.reset(); confirmReset = false; }}>Sicuro? Azzera</button>
			<button class="link" onclick={() => (confirmReset = false)}>Annulla</button>
		{:else}
			<button class="link" onclick={() => (confirmReset = true)} disabled={!game.drawn.length || spinning}>Nuova partita</button>
		{/if}
	</div>
</aside>

<style>
	.ambo {
		position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; padding: 4vw; border: 0; cursor: pointer; text-align: center;
		background: rgb(10 4 20 / .92); font-family: var(--display); font-size: clamp(3rem, 13vw, 13rem); line-height: 1.05; text-wrap: balance; color: #fff;
		-webkit-text-stroke: clamp(3px, .6vw, 10px) var(--gold); paint-order: stroke fill; text-shadow: 0 0 40px rgb(247 185 40 / .8), 6px 8px 0 #7a0f22;
		animation: boom .6s cubic-bezier(.2, 1.6, .4, 1);
	}
	@keyframes boom { from { transform: scale(.2) rotate(-8deg); opacity: 0; } to { transform: none; opacity: 1; } }
	.panel { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 18px; border-radius: 26px; background: linear-gradient(180deg, rgb(26 70 126 / .78), rgb(6 20 52 / .84)); border: 2px solid rgb(247 185 40 / .55); box-shadow: 0 10px 30px rgb(0 0 0 / .4), inset 0 0 30px rgb(120 200 255 / .08); backdrop-filter: blur(6px); }
	.ballwrap { perspective: 600px; }
	.bigball {
		width: clamp(130px, 22vw, 190px); aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center;
		background: radial-gradient(circle at 35% 28%, #fff 0, #ffe9a6 30%, var(--gold) 70%, var(--gold-d) 100%);
		box-shadow: 0 0 0 6px #fff, 0 0 0 10px var(--gold), 0 0 40px rgb(247 185 40 / .6), inset 0 -10px 20px rgb(0 0 0 / .2);
		color: var(--ink);
	}
	
	.bigball.spin { animation: shake .18s linear infinite; }
	.num { font-family: var(--display); font-size: clamp(3.4rem, 9vw, 5.6rem); line-height: 1; }
	.num.land { animation: land .7s cubic-bezier(.2, 1.7, .4, 1); }
	@keyframes land { 0% { transform: scale(.2) rotate(-25deg); opacity: 0; } 100% { transform: none; opacity: 1; } }
	@keyframes shake { 0%, 100% { transform: translate(0) rotate(0); } 25% { transform: translate(-4px, 3px) rotate(-3deg); } 75% { transform: translate(4px, -3px) rotate(3deg); } }

	/* dimensioni fisse: il riquadro non cambia forma qualunque sia il meme */
	.memecard { width: 100%; border-radius: 18px; background: rgb(5 16 42 / .55); padding: 10px; text-align: center; }
	.memecard.blank { visibility: hidden; } /* senza meme: riquadro nascosto ma stesso ingombro */
	.media { position: relative; aspect-ratio: 1 / 1; border-radius: 12px; overflow: hidden; background: #050d26; display: grid; place-items: center; }
	.fill { position: absolute; inset: 0; display: grid; place-items: center; animation: fadein .45s ease-out; }
	@keyframes fadein { from { opacity: 0; transform: scale(.94); } to { opacity: 1; transform: none; } }
	.fill :is(img, video) { position: relative; width: 100%; height: 100%; object-fit: contain; display: block; }
	.fill .bg { position: absolute; inset: 0; object-fit: cover; filter: blur(18px) brightness(.7); transform: scale(1.2); }
	.soon { font-size: 4rem; }
	.cap { margin: 12px 4px 2px; min-height: 2.6em; display: grid; place-items: center; font-weight: 800; font-size: clamp(1.2rem, 1.5vw, 1.55rem); line-height: 1.2; text-wrap: balance; }
	.w { display: inline-block; white-space: nowrap; }
	/* luci di Natale: ogni lettera cambia colore e si accende a turno */
	.l { color: #fff; animation: luce 5s ease-in-out infinite; animation-delay: calc(var(--i) * -1.1s); }
	@keyframes luce {
		0%, 62%, 100% { color: #fff; text-shadow: none; }
		78% { color: var(--cl); text-shadow: 0 0 5px var(--cl); }
	}
	.joke { margin: 0; padding: 0 22px; font-family: var(--display); font-weight: 400; font-size: clamp(1.15rem, 1.5vw, 1.5rem); line-height: 1.3; text-align: center; text-wrap: balance; animation: fadein .6s ease-out; }
	.start { position: absolute; left: 0; right: 0; bottom: 12px; margin: 0; text-align: center; font-size: .9rem; opacity: .75; }
	.hint { margin: 0; padding: 0 16px; opacity: .85; font-weight: 600; }

	.go {
		font-family: var(--display); font-size: 1.7rem; letter-spacing: .04em; color: #3a1d00; border: 0; border-radius: 999px; padding: 12px 52px;
		background: linear-gradient(180deg, #ffe27a, var(--gold) 55%, #e39a10); box-shadow: 0 6px 0 var(--gold-d), 0 10px 24px rgb(0 0 0 / .4);
		transition: transform .12s, box-shadow .12s, filter .15s;
	}
	.go:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.08); }
	.go:active:not(:disabled) { transform: translateY(5px); box-shadow: 0 1px 0 var(--gold-d); }
	.go:disabled { filter: grayscale(.6) brightness(.8); cursor: default; }

	.prev { display: flex; align-items: center; gap: 10px; }
	.prev small { font-weight: 800; font-size: 1.05rem; opacity: .95; }
	.mini { width: 56px; aspect-ratio: 1; display: grid; place-items: center; border-radius: 50%; font-weight: 800; font-size: 1.5rem; color: var(--ink); background: radial-gradient(circle at 35% 30%, #fff, #ffe9a6 60%, var(--gold)); box-shadow: 0 0 0 3px #fff; opacity: calc(.45 + var(--o) * .55); }
	.mini.none { background: rgb(255 255 255 / .12); color: #fff; box-shadow: 0 0 0 2px rgb(255 255 255 / .3); }

	.foot { display: flex; gap: 14px; align-items: center; font-size: 1.05rem; opacity: 1; flex-wrap: wrap; justify-content: center; }
	.link { background: none; border: 0; color: #ffd84a; text-decoration: underline; padding: 4px; }
	.link:disabled { opacity: .4; cursor: default; }
	@media (prefers-reduced-motion: reduce) { .bigball.spin, .num.land, .fill, .l { animation: none; } .l { color: #fff; } }
</style>
