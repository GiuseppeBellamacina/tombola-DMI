<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import Decor from '#lib/components/Decor.svelte';
	import { strip } from '#lib/lights.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>Tombola DMI</title>
	<meta name="description" content="Tombola DMI: estrai i numeri, ridi con i meme." />
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="frame" aria-hidden="true">
	<div class="strip top" {@attach strip('frame', 'top', 32)}></div>
	<div class="strip right" {@attach strip('frame', 'right', 32)}></div>
	<div class="strip bottom" {@attach strip('frame', 'bottom', 32)}></div>
	<div class="strip left" {@attach strip('frame', 'left', 32)}></div>
</div>
<Decor />

{@render children()}
<Decor front />

<style>
	.frame { position: fixed; inset: 0; pointer-events: none; z-index: 5; border: 2px solid rgb(247 185 40 / 0.55); margin: 10px; border-radius: 22px; }
	.frame::after { content: ''; position: absolute; inset: 12px; border: 1px solid rgb(247 185 40 / 0.35); border-radius: 16px; }
	.strip { position: absolute; display: flex; justify-content: space-between; align-items: center; }
	.top, .bottom { left: 22px; right: 22px; height: 18px; flex-direction: row; }
	.left, .right { top: 22px; bottom: 22px; width: 18px; flex-direction: column; }
	.top { top: -10px; } .bottom { bottom: -10px; } .left { left: -10px; } .right { right: -10px; }
</style>
