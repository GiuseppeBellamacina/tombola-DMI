<script lang="ts">
	// Solo sviluppo: il blocco {#if import.meta.env.DEV} in +page.svelte lo esclude dalla build di produzione.
	import { game } from '#lib/game.svelte.ts';
	import { memeFor } from '#lib/memes.ts';

	let open = $state(false);
	let auto = $state(false);
	const n = $derived(game.preview ?? 1);
	const info = $derived(memeFor(n));

	function go(to: number) {
		game.preview = ((((to - 1) % 90) + 90) % 90) + 1;
	}
	function toggle() {
		open = !open;
		game.preview = open ? 1 : null;
		if (!open) auto = false;
	}
	$effect(() => {
		if (!auto) return;
		const id = setInterval(() => go(n + 1), 4000);
		return () => clearInterval(id);
	});
	function onkey(e: KeyboardEvent) {
		if (!open || (e.target as HTMLElement).tagName === 'INPUT') return;
		if (e.key === 'ArrowRight') go(n + 1);
		else if (e.key === 'ArrowLeft') go(n - 1);
		else if (e.key === 'Escape') toggle();
	}
</script>

<svelte:window onkeydown={onkey} />

{#if !open}
	<button class="dbg-open" onclick={toggle}>DEBUG</button>
{:else}
	<div class="dbg">
		<button onclick={() => go(n - 1)} aria-label="Precedente">◀</button>
		<input type="number" min="1" max="90" value={n} onchange={(e) => go(+e.currentTarget.value || 1)} />
		<button onclick={() => go(n + 1)} aria-label="Successivo">▶</button>
		<label><input type="checkbox" bind:checked={auto} /> auto 4s</label>
		<span class="meta">{n}/90 · {info.src ? (info.video ? 'mp4' : 'img') : 'NESSUN FILE'} · “{info.query}”</span>
		<button onclick={toggle}>✕</button>
	</div>
{/if}

<style>
	.dbg-open { position: fixed; left: 24px; bottom: 24px; z-index: 50; padding: 6px 12px; border-radius: 8px; border: 2px dashed #ff0; background: #000c; color: #ff0; font: 700 12px monospace; }
	.dbg { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 50; display: flex; gap: 10px; align-items: center; padding: 8px 12px; border-radius: 10px; border: 2px dashed #ff0; background: #000d; color: #ff0; font: 600 13px monospace; max-width: calc(100vw - 32px); }
	.dbg button { background: #222; color: #ff0; border: 1px solid #ff0; border-radius: 6px; padding: 4px 10px; }
	.dbg input[type='number'] { width: 56px; background: #111; color: #ff0; border: 1px solid #ff0; border-radius: 6px; padding: 4px; }
	.meta { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
