<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import Decor from '#lib/components/Decor.svelte';
	import { strip } from '#lib/lights.ts';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { intro } from '#lib/intro.svelte.ts';
	import { game } from '#lib/game.svelte.ts';
	import { partita } from '#lib/partita.svelte.ts';
	import type { LayoutProps } from './$types';

	onMount(() => {
		game.load();
		partita.load();
	});

	const tabs = [
		{ href: resolve('/'), label: 'Estrazione', id: '/' },
		{ href: resolve('/cartelle'), label: 'Cartelle', id: '/cartelle' }
	];

	let { children }: LayoutProps = $props();
	// nella home, prima di INIZIA, cornice e schede restano nascoste
	const nascosto = $derived(page.route.id === '/' && !intro.aperto);
</script>

<svelte:head>
	<title>Tombola di Matematica</title>
	<meta name="description" content="Tombola di Matematica: estrai i numeri, ridi con i meme." />
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="frame" class:nascosto aria-hidden="true">
	<div class="strip top" {@attach strip('frame', 'top', 32)}></div>
	<div class="strip right" {@attach strip('frame', 'right', 32)}></div>
	<div class="strip bottom" {@attach strip('frame', 'bottom', 32)}></div>
	<div class="strip left" {@attach strip('frame', 'left', 32)}></div>
</div>
{#if page.route.id !== '/'}<Decor />{/if}

<nav class="tabs" class:nascosto inert={nascosto} aria-label="Sezioni">
	{#each tabs as t}
		<a href={t.href} aria-current={page.route.id === t.id ? 'page' : undefined}>{t.label}</a>
	{/each}
</nav>

{@render children()}

<style>
	.frame { position: fixed; inset: 0; pointer-events: none; z-index: 5; border: 2px solid rgb(247 185 40 / 0.55); margin: 10px; border-radius: 22px; }
	.frame::after { content: ''; position: absolute; inset: 12px; border: 1px solid rgb(247 185 40 / 0.35); border-radius: 16px; }
	.strip { position: absolute; display: flex; justify-content: space-between; align-items: center; }
	.top, .bottom { left: 22px; right: 22px; height: 18px; flex-direction: row; }
	.left, .right { top: 22px; bottom: 22px; width: 18px; flex-direction: column; }
	.tabs { position: fixed; z-index: 20; top: 24px; right: 30px; display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: rgb(10 3 35 / .7); border: 2px solid rgb(247 185 40 / .6); box-shadow: 0 6px 18px rgb(0 0 0 / .35); backdrop-filter: blur(4px); }
	.tabs a { padding: 7px 18px; border-radius: 999px; color: #fff; background: rgb(255 255 255 / .1); text-decoration: none; font-weight: 800; font-size: 1rem; }
	.tabs a:hover { background: rgb(255 255 255 / .25); }
	.tabs a[aria-current='page'] { background: linear-gradient(180deg, #ffe27a, var(--gold) 55%, #e39a10); color: #3a1d00; }
	@media (max-width: 700px) { .tabs { top: 18px; right: 50%; translate: 50% 0; } }
	.frame, .tabs { transition: opacity .9s ease, visibility .9s; }
	.nascosto { opacity: 0; visibility: hidden; }
	.top { top: -10px; } .bottom { bottom: -10px; } .left { left: -10px; } .right { right: -10px; }
</style>
