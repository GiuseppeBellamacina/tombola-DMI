<script lang="ts">
	import { onMount } from 'svelte';
	let host: HTMLDivElement;
	onMount(() => {
		let stop = () => {};
		let vivo = true;
		import('#lib/paesaggio.ts').then(({ avvia }) => {
			if (vivo) stop = avvia(host, matchMedia('(prefers-reduced-motion: reduce)').matches);
		});
		return () => { vivo = false; stop(); };
	});
</script>

<div class="paesaggio" bind:this={host} aria-hidden="true"></div>

<style>
	.paesaggio { position: fixed; inset: 0; z-index: 0; pointer-events: none; background: #0b1d4a; }
	.paesaggio :global(canvas) { display: block; width: 100%; height: 100%; }
</style>
