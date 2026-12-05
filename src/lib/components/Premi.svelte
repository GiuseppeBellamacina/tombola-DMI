<script lang="ts">
	// Vincite della partita: avviso quando un numero estratto fa vincere qualcuno e
	// pannello con i premi assegnati. Compare solo se sono state caricate le cartelle.
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { game } from '#lib/game.svelte.ts';
	import { partita } from '#lib/partita.svelte.ts';
	import { PREMI, calcolaVincite } from '#lib/cartelle/vincite.ts';
	import CartellaVista from './CartellaVista.svelte';

	const NOMI: Record<string, string> = { ambo: 'Ambo', terno: 'Terno', quaterna: 'Quaterna', cinquina: 'Cinquina', tombola: 'Tombola' };
	const MAX_CARTELLE_MOSTRATE = 4;

	const stato = $derived(partita.file ? calcolaVincite(partita.file.cartelle, game.drawn, partita.limiti) : null);
	const estratti = $derived(new Set(game.drawn));
	const prossimo = $derived(stato ? PREMI.find((p) => stato.assegnati[p] < partita.limiti[p]) : undefined);
	const inPalio = $derived(PREMI.filter((p) => partita.limiti[p] > 0));

	// l'avviso compare solo per i numeri estratti adesso, non per la partita ricaricata
	let precedente: number | undefined;
	let avviso = $state<number | null>(null); // estrazione (1 = prima) di cui mostrare le vincite
	$effect(() => {
		const n = game.drawn.length;
		untrack(() => {
			if (precedente !== undefined && n === precedente + 1) avviso = n;
			else if (n < (precedente ?? 0)) avviso = null; // nuova partita
			precedente = n;
		});
	});
	const vinte = $derived(stato && avviso ? stato.vincite.filter((v) => v.estrazione === avviso) : []);
	const titolo = $derived([...new Set(vinte.map((v) => NOMI[v.premio].toUpperCase()))].join(' e ') + '!');

	let aperto = $state(false);

	function focus(el: HTMLElement) {
		el.focus();
	}
	function chiudi() {
		avviso = null;
	}
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') { chiudi(); aperto = false; } }} />

{#if vinte.length}
	<div class="overlay" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) chiudi(); }}>
		<div class="popup" role="alertdialog" aria-modal="true" aria-labelledby="vinto-t">
			<h2 id="vinto-t">{titolo}</h2>
			<p class="numero">col numero <b>{vinte[0].numero}</b></p>
			<div class="vincitori">
				{#each vinte.slice(0, MAX_CARTELLE_MOSTRATE) as v}
					{@const c = partita.file?.cartelle.find((x) => x.cartella === v.cartella)}
					<div class="vincitore">
						<p><b>{NOMI[v.premio]}</b>{v.exAequo ? ' ex aequo' : ''}: cartella <b>{v.cartella}</b> · serie {v.serie}{v.riga !== null ? ` · riga ${v.riga + 1}` : ''}</p>
						{#if c}<CartellaVista cartella={c} {estratti} riga={v.riga} piccola />{/if}
					</div>
				{/each}
			</div>
			{#if vinte.length > MAX_CARTELLE_MOSTRATE}
				<p>e anche: {vinte.slice(MAX_CARTELLE_MOSTRATE).map((v) => `${NOMI[v.premio]} cartella ${v.cartella}`).join(', ')}</p>
			{/if}
			<button class="ok" onclick={chiudi} {@attach focus}>Avanti</button>
		</div>
	</div>
{/if}

{#if stato}
	<div class="dock">
		{#if aperto}
			<div class="pannello" id="premi-pannello">
				<div class="chips">
					{#each inPalio as p}
						<span class="chip" class:done={stato.assegnati[p] >= partita.limiti[p]}>{NOMI[p]} {stato.assegnati[p]}/{partita.limiti[p]}</span>
					{/each}
				</div>
				{#if stato.vincite.length}
					<ol>
						{#each stato.vincite as v}
							<li><b>{NOMI[v.premio]}</b>{v.exAequo ? ' (ex aequo)' : ''}: cartella {v.cartella}{v.riga !== null ? `, riga ${v.riga + 1}` : ''} <small>— {v.estrazione}º numero ({v.numero})</small></li>
						{/each}
					</ol>
				{:else}
					<p>Ancora nessuna vincita.</p>
				{/if}
				<a href={resolve('/cartelle')}>Cartelle e premi in palio →</a>
			</div>
		{/if}
		<button class="toggle" onclick={() => (aperto = !aperto)} aria-expanded={aperto} aria-controls="premi-pannello">
			🏆 {prossimo ? `Prossimo: ${NOMI[prossimo]}` : inPalio.length ? 'Premi assegnati' : 'Premi'}
		</button>
	</div>
{/if}

<style>
	.overlay { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; padding: 20px; background: rgb(10 3 35 / .6); backdrop-filter: blur(3px); animation: fade .3s ease-out .5s both; }
	.popup {
		width: min(640px, 100%); max-height: calc(100dvh - 40px); overflow: auto; text-align: center; padding: 22px clamp(16px, 4vw, 30px) 24px; border-radius: 26px;
		background: linear-gradient(180deg, rgb(255 255 255 / .25), rgb(255 255 255 / 0) 40%), linear-gradient(180deg, #f2566a, #c61d37 55%, #9c0f27);
		border: 6px solid var(--gold); box-shadow: 0 0 0 3px #7a4a00, 0 20px 50px rgb(0 0 0 / .55), 0 0 60px rgb(247 185 40 / .5);
		animation: pop .6s cubic-bezier(.2, 1.6, .4, 1) .5s both;
	}
	h2 {
		margin: 0; font-family: var(--display); font-weight: 400; font-size: clamp(2.2rem, 8vw, 3.6rem); line-height: 1.1; color: #fff;
		-webkit-text-stroke: 4px var(--gold); paint-order: stroke fill; text-shadow: 3px 3px 0 #6b0d1f, 0 0 24px rgb(255 220 120 / .6);
	}
	.numero { margin: 4px 0 14px; font-size: 1.1rem; }
	.numero b { display: inline-grid; place-items: center; min-width: 44px; aspect-ratio: 1; margin-left: 4px; border-radius: 50%; color: var(--ink); background: radial-gradient(circle at 35% 30%, #fff, #ffe9a6 60%, var(--gold)); box-shadow: 0 0 0 3px #fff; }
	.vincitori { display: grid; gap: 14px; justify-items: center; }
	.vincitore { display: grid; gap: 6px; justify-items: center; width: 100%; }
	.vincitore p { margin: 0; }
	.ok {
		margin-top: 18px; font-family: var(--display); font-size: 1.3rem; color: #3a1d00; border: 0; border-radius: 999px; padding: 10px 40px;
		background: linear-gradient(180deg, #ffe27a, var(--gold) 55%, #e39a10); box-shadow: 0 5px 0 var(--gold-d);
	}
	@keyframes fade { from { opacity: 0; } }
	@keyframes pop { from { transform: scale(.4); opacity: 0; } }

	.dock { position: fixed; z-index: 30; right: 30px; bottom: 28px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; max-width: calc(100vw - 60px); }
	.toggle { padding: 8px 18px; border-radius: 999px; border: 2px solid var(--gold); color: #fff; font-weight: 800; background: rgb(10 3 35 / .8); box-shadow: 0 6px 18px rgb(0 0 0 / .4); }
	.toggle:hover { background: rgb(40 15 90 / .9); }
	.pannello { width: min(380px, calc(100vw - 60px)); max-height: 60dvh; overflow: auto; padding: 14px 16px; border-radius: 18px; background: rgb(10 3 35 / .9); border: 2px solid rgb(247 185 40 / .6); box-shadow: 0 10px 30px rgb(0 0 0 / .5); }
	.pannello p { margin: 0 0 8px; }
	.pannello ol { margin: 0 0 10px; padding-left: 20px; display: grid; gap: 3px; font-weight: 500; font-size: .92rem; }
	.pannello small { opacity: .75; }
	.pannello a { color: #ffd84a; }
	.chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
	.chip { padding: 2px 10px; border-radius: 999px; border: 2px solid rgb(247 185 40 / .5); font-weight: 800; font-size: .85rem; }
	.chip.done { background: var(--gold); color: #3a1d00; }
	@media (prefers-reduced-motion: reduce) { .overlay, .popup { animation: none; } }
</style>
