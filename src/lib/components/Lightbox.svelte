<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import Icon from './Icon.svelte';
	// Full-size image viewer: X, Escape, or a click outside the image closes it.
	import { overlayFocus } from '#lib/actions/overlay.ts';
	let { image, alt, onclose }: { image: string; alt: string; onclose: () => void } = $props();
</script>

<div
	class="backdrop"
	role="dialog"
	aria-modal="true"
	aria-label={alt}
	tabindex="-1"
	use:overlayFocus={{ onclose }}
	onkeydown={() => {}}
	onclick={(e) => {
		if (e.target === e.currentTarget) onclose();
	}}
>
	<img src="/files/{image}" {alt} />
	<button type="button" class="close icon-btn" onclick={onclose} aria-label="Close">
		<Icon name="close" size={18} />
	</button>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		background: rgb(0 0 0 / 0.82);
		display: grid;
		place-items: center;
		padding: 28px;
		z-index: 70;
	}
	img {
		max-width: 100%;
		max-height: calc(100vh - 56px);
		object-fit: contain;
		border-radius: var(--radius-md);
	}
	.close {
		position: fixed;
		top: 14px;
		right: 16px;
		/* Opaque: it floats over a photograph whose brightness is unknown. */
		background: var(--bg);
		color: var(--fg1);
	}
	.close:hover {
		background: var(--bg2);
	}
</style>
