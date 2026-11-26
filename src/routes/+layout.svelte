<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>Tombola DMI</title>
	<meta name="description" content="Tombola DMI: estrai i numeri, ridi con i meme." />
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="frame" aria-hidden="true">
	<i class="bulbs top"></i><i class="bulbs bottom"></i><i class="bulbs left"></i><i class="bulbs right"></i>
</div>
<div class="sparkles" aria-hidden="true">
	{#each Array(26) as _, i}
		<span style="--x:{(i * 37) % 100}%;--y:{(i * 53 + 11) % 100}%;--d:{(i % 7) * 0.5}s;--s:{8 + (i % 4) * 5}px"></span>
	{/each}
</div>

{@render children()}

<style>
	.frame { position: fixed; inset: 0; pointer-events: none; z-index: 5; border: 2px solid rgb(247 185 40 / 0.55); margin: 10px; border-radius: 22px; }
	.bulbs {
		position: absolute; --o: 0s;
		background-repeat: repeat-x;
		animation: twinkle 1.6s steps(1) infinite;
	}
	.top, .bottom { left: 8px; right: 8px; height: 18px; background-size: 96px 18px;
		background-image:
			radial-gradient(circle at 12px 9px, #ffd84a 5px, transparent 6px),
			radial-gradient(circle at 44px 9px, #ff4f6a 5px, transparent 6px),
			radial-gradient(circle at 76px 9px, #fff 5px, transparent 6px); }
	.top { top: -9px; } .bottom { bottom: -9px; animation-delay: .8s; }
	.left, .right { top: 8px; bottom: 8px; width: 18px; background-repeat: repeat-y; background-size: 18px 96px;
		background-image:
			radial-gradient(circle at 9px 12px, #ffd84a 5px, transparent 6px),
			radial-gradient(circle at 9px 44px, #ff4f6a 5px, transparent 6px),
			radial-gradient(circle at 9px 76px, #fff 5px, transparent 6px); }
	.left { left: -9px; animation-delay: .4s; } .right { right: -9px; animation-delay: 1.2s; }
	@keyframes twinkle { 0%, 100% { filter: brightness(1.25) drop-shadow(0 0 4px #ffd84a); } 50% { filter: brightness(.6); } }

	.sparkles { position: fixed; inset: 0; pointer-events: none; z-index: 0; }
	.sparkles span {
		position: absolute; left: var(--x); top: var(--y); width: var(--s); height: var(--s);
		background: #fff; opacity: .0;
		clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%);
		animation: spark 3.6s ease-in-out var(--d) infinite;
	}
	@keyframes spark { 0%, 100% { opacity: 0; transform: scale(.3) rotate(0); } 50% { opacity: .85; transform: scale(1) rotate(45deg); } }

	@media (prefers-reduced-motion: reduce) {
		.bulbs, .sparkles span { animation: none; }
		.sparkles span { opacity: .4; }
	}
</style>
