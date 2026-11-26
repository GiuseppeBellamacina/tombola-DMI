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

<style>
	.frame { position: fixed; inset: 0; pointer-events: none; z-index: 5; border: 2px solid rgb(247 185 40 / 0.55); margin: 10px; border-radius: 22px; }
	.strip { position: absolute; display: flex; justify-content: space-between; align-items: center; }
	.top, .bottom { left: 18px; right: 18px; height: 14px; flex-direction: row; }
	.left, .right { top: 18px; bottom: 18px; width: 14px; flex-direction: column; }
	.top { top: -8px; } .bottom { bottom: -8px; } .left { left: -8px; } .right { right: -8px; }
</style>
