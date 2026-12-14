<script lang="ts">
	// Vincite della partita: avviso quando un numero estratto fa vincere qualcuno e
	// pannello con i premi assegnati. Compare solo se sono state caricate le cartelle.
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { intro } from '#lib/intro.svelte.ts';
	import { game } from '#lib/game.svelte.ts';
	import { partita } from '#lib/partita.svelte.ts';
	import { PREMI, type Premio, type Vincita } from '#lib/cartelle/vincite.ts';
	import { intervalli } from '#lib/cartelle/gioco.ts';
	import CartellaVista from './CartellaVista.svelte';

	const NOMI: Record<string, string> = { ambo: 'Ambo', terno: 'Terno', quaterna: 'Quaterna', cinquina: 'Cinquina', tombola: 'Tombola' };
	const MAX_CARTELLE_MOSTRATE = 6;

	// il pannello mostra solo i premi già annunciati: quelli appena usciti restano nascosti fino a ESTRAI
	const stato = $derived(partita.statoVisto);
	const estratti = $derived(new Set(game.drawn));
	const prossimo = $derived(stato ? PREMI.find((p) => stato.assegnati[p] < partita.limiti[p]) : undefined);
	const inPalio = $derived(PREMI.filter((p) => partita.limiti[p] > 0));
	const quanteInGioco = $derived(partita.scelta?.cartelle.length ?? 0);

	// Nuova partita (o dati salvati vecchi): non si può aver annunciato più estrazioni di quelle fatte.
	$effect(() => {
		if (game.drawn.length < partita.visto) untrack(() => { partita.visto = game.drawn.length; partita.save(); });
	});
	// Partita finita (tutti i numeri usciti): non c'è un'estrazione dopo, si annuncia subito.
	$effect(() => {
		if (game.done && partita.inAttesa.length) untrack(() => (partita.mostra = true));
	});

	// L'avviso compare solo quando lo apre il tasto ESTRAI (o «Controlla ora» nel pannello)
	const vinte = $derived(partita.mostra ? partita.inAttesa : []);
	const gruppi = $derived(
		PREMI.map((p) => ({ premio: p as Premio, vincite: vinte.filter((v) => v.premio === p) })).filter((g) => g.vincite.length)
	);
	const titolo = $derived(gruppi.map((g) => NOMI[g.premio].toUpperCase()).join(' e ') + '!');
	const numeri = $derived([...new Set(vinte.map((v) => v.numero))]);
	// cartelle da disegnare (le altre solo per nome, se sono tante)
	const mostrate = $derived(new Set(vinte.slice(0, MAX_CARTELLE_MOSTRATE)));

	let aperto = $state(false);

	function focus(el: HTMLElement) {
		el.focus();
	}
	function chiudi() {
		partita.chiudiAvviso();
	}
	function controlla() {
		if (partita.inAttesa.length) partita.mostra = true;
		else nessuna = true;
	}
	let nessuna = $state(false);
	$effect(() => {
		game.drawn.length;
		nessuna = false;
	});
	const cartellaDi = (v: Vincita) => partita.file?.cartelle.find((x) => x.cartella === v.cartella);
	const descrivi = (v: Vincita) => `cartella ${v.cartella} · serie ${v.serie}${v.riga !== null ? ` · riga ${v.riga + 1}` : ''}`;
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') { if (partita.mostra) chiudi(); aperto = false; } }} />

{#if vinte.length}
	<div class="overlay" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) chiudi(); }}>
		<div class="popup" role="alertdialog" aria-modal="true" aria-labelledby="vinto-t">
			<h2 id="vinto-t">{titolo}</h2>
			<p class="numero">{numeri.length > 1 ? 'coi numeri' : 'col numero'} {#each numeri as n}<b>{n}</b>{/each}</p>
			{#each gruppi as g}
				<div class="gruppo">
					<h3>{NOMI[g.premio]}{g.vincite.length > 1 ? ` · ${g.vincite.length} cartelle` : ''}{g.vincite.some((v) => v.exAequo) ? ' ex aequo' : ''}</h3>
					<div class="vincitori">
						{#each g.vincite as v}
							{@const c = mostrate.has(v) ? cartellaDi(v) : undefined}
							{#if c}
								<div class="vincitore">
									<p>{descrivi(v)}{numeri.length > 1 ? ` · col ${v.numero}` : ''}</p>
									<CartellaVista cartella={c} {estratti} vincenti={v.premio === 'tombola' ? [] : v.numeri} piccola />
								</div>
							{/if}
						{/each}
					</div>
					{#if g.vincite.some((v) => !mostrate.has(v))}
						<p class="altre">anche: cartelle {intervalli(g.vincite.filter((v) => !mostrate.has(v)).map((v) => v.cartella))}</p>
					{/if}
				</div>
			{/each}
			<button class="ok" onclick={chiudi} {@attach focus}>Avanti</button>
		</div>
	</div>
{/if}

{#if stato && intro.aperto}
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
				<p class="ingioco">{quanteInGioco} cartelle in gioco · <button class="controlla" onclick={controlla}>Controlla ora</button>{#if nessuna} · nessuna nuova vincita{/if}</p>
				<a href={resolve('/cartelle')}>Cartelle e premi in palio →</a>
			</div>
		{/if}
		<button class="toggle" onclick={() => (aperto = !aperto)} aria-expanded={aperto} aria-controls="premi-pannello">
			🏆 {prossimo ? `Prossimo: ${NOMI[prossimo]}` : inPalio.length ? 'Premi assegnati' : 'Premi'}
		</button>
	</div>
{/if}

<style>
	.overlay { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; padding: 20px; background: rgb(5 16 42 / .6); backdrop-filter: blur(3px); animation: fade .25s ease-out both; }
	.popup {
		width: min(640px, 100%); max-height: calc(100dvh - 40px); overflow: auto; text-align: center; padding: 22px clamp(16px, 4vw, 30px) 24px; border-radius: 26px;
		background: linear-gradient(180deg, rgb(255 255 255 / .25), rgb(255 255 255 / 0) 40%), linear-gradient(180deg, #2a78b0, #17487f 55%, #0b2757);
		border: 6px solid var(--gold); box-shadow: 0 0 0 3px #7a4a00, 0 20px 50px rgb(0 0 0 / .55), 0 0 60px rgb(247 185 40 / .5);
		animation: pop .6s cubic-bezier(.2, 1.6, .4, 1) both;
	}
	h2 {
		margin: 0; font-family: var(--display); font-weight: 400; font-size: clamp(2.2rem, 8vw, 3.6rem); line-height: 1.1; color: #fff;
		-webkit-text-stroke: 4px var(--gold); paint-order: stroke fill; text-shadow: 3px 3px 0 #082350, 0 0 24px rgb(255 220 120 / .6);
	}
	.numero { margin: 4px 0 14px; font-size: 1.1rem; }
	.numero b { margin-right: 4px; display: inline-grid; place-items: center; min-width: 44px; aspect-ratio: 1; margin-left: 4px; border-radius: 50%; color: var(--ink); background: radial-gradient(circle at 35% 30%, #fff, #ffe9a6 60%, var(--gold)); box-shadow: 0 0 0 3px #fff; }
	.gruppo { margin-top: 10px; }
	.gruppo + .gruppo { margin-top: 18px; padding-top: 14px; border-top: 2px dashed rgb(255 255 255 / .35); }
	h3 { margin: 0 0 8px; font-family: var(--display); font-weight: 400; font-size: 1.3rem; color: #ffe27a; letter-spacing: .03em; }
	.altre { margin: 8px 0 0; font-weight: 800; }
	.ingioco { opacity: .8; font-size: .9rem; }
	.controlla { background: none; border: 0; padding: 0; color: #ffd84a; text-decoration: underline; font-weight: 700; }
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
	.toggle { padding: 8px 18px; border-radius: 999px; border: 2px solid var(--gold); color: #fff; font-weight: 800; background: rgb(5 16 42 / .8); box-shadow: 0 6px 18px rgb(0 0 0 / .4); }
	.toggle:hover { background: rgb(40 15 90 / .9); }
	.pannello { width: min(380px, calc(100vw - 60px)); max-height: 60dvh; overflow: auto; padding: 14px 16px; border-radius: 18px; background: rgb(5 16 42 / .9); border: 2px solid rgb(247 185 40 / .6); box-shadow: 0 10px 30px rgb(0 0 0 / .5); }
	.pannello p { margin: 0 0 8px; }
	.pannello ol { margin: 0 0 10px; padding-left: 20px; display: grid; gap: 3px; font-weight: 500; font-size: .92rem; }
	.pannello small { opacity: .75; }
	.pannello a { color: #ffd84a; }
	.chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
	.chip { padding: 2px 10px; border-radius: 999px; border: 2px solid rgb(247 185 40 / .5); font-weight: 800; font-size: .85rem; }
	.chip.done { background: var(--gold); color: #3a1d00; }
	@media (prefers-reduced-motion: reduce) { .overlay, .popup { animation: none; } }
</style>
