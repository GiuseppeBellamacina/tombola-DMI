<script lang="ts">
	import type { Cartella } from '#lib/cartelle/generatore.ts';

	// Colori delle cartelle stampate (cartelle/stile.py): la vista sul sito li riprende.
	const COLORI = ['#e63946', '#f4a100', '#2a9d8f', '#3a7bd5', '#8e44ad', '#ec6fa5'];

	let { cartella, estratti = new Set<number>(), vincenti = [], piccola = false }: {
		cartella: Cartella;
		estratti?: Set<number>;
		vincenti?: number[]; // numeri da evidenziare (quelli che fanno il premio)
		piccola?: boolean;
	} = $props();
	const evidenzia = $derived(new Set(vincenti));

	const colore = $derived(COLORI[(cartella.cartella - 1) % COLORI.length]);
	const fatti = $derived(cartella.righe.flat().filter((n) => n && estratti.has(n)).length);
</script>

<div class="card" class:piccola style="--k:{colore}" aria-label="Cartella {cartella.cartella}, serie {cartella.serie}">
	<div class="head">
		<span>CARTELLA {cartella.cartella}</span>
		<span class="fatti">{fatti}/15</span>
		<span>SERIE {cartella.serie}</span>
	</div>
	<div class="grid">
		{#each cartella.righe as r}
			{#each r as n}
				<div class="cell" class:vuota={!n} class:preso={n && estratti.has(n)} class:vince={n && evidenzia.has(n)}>{n || ''}</div>
			{/each}
		{/each}
	</div>
</div>

<style>
	.card { --k: #e63946; width: 100%; max-width: 520px; border-radius: 14px; padding: 6px; background: linear-gradient(180deg, #ffc72c, #b07a00); box-shadow: 0 6px 16px rgb(0 0 0 / .35); }
	.head { display: flex; justify-content: space-between; gap: 8px; padding: 6px 10px; border-radius: 10px 10px 0 0; font-weight: 800; font-size: .85rem; letter-spacing: .03em; background: color-mix(in srgb, var(--k), #000 25%); }
	.fatti { opacity: .85; }
	.grid { display: grid; grid-template-columns: repeat(9, 1fr); gap: 4px; padding: 6px; border-radius: 0 0 10px 10px; background: color-mix(in srgb, var(--k), #000 12%); }
	.cell {
		aspect-ratio: 4 / 3; display: grid; place-items: center; border-radius: 6px; font-weight: 800; font-size: clamp(.8rem, 2.4vw, 1.2rem);
		color: color-mix(in srgb, var(--k), #000 30%); background: linear-gradient(180deg, #fff, color-mix(in srgb, var(--k), #fff 80%)); border: 1.5px solid color-mix(in srgb, var(--k), #000 10%);
	}
	.cell.vuota { background: color-mix(in srgb, var(--k), #fff 45%); border-color: transparent; opacity: .55; }
	.cell.preso { color: #3a1d00; background: radial-gradient(circle at 40% 35%, #fff3b0, var(--gold) 70%, #e39a10); border-color: #fff; box-shadow: 0 0 0 2px var(--gold), 0 0 10px rgb(247 185 40 / .8); }
	.cell.vince { outline: 3px solid #fff; outline-offset: 1px; box-shadow: 0 0 0 2px var(--gold), 0 0 16px 3px #fff; }
	.piccola .cell { font-size: clamp(.7rem, 1.6vw, .95rem); }
	.piccola .head { font-size: .75rem; padding: 4px 8px; }
</style>
