<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import Icon from './Icon.svelte';
	import type { Snippet } from 'svelte';
	import { overlayFocus } from '#lib/actions/overlay.ts';

	let {
		title,
		onclose,
		children,
		titleAside
	}: {
		title: string;
		onclose: () => void;
		children: Snippet;
		/** Optional control beside the title — an ⓘ, a badge. Nothing by default,
		 *  so every existing dialog renders exactly as it did. */
		titleAside?: Snippet;
	} = $props();
</script>

<div
	class="backdrop"
	role="presentation"
	onclick={(e) => {
		if (e.target === e.currentTarget) onclose();
	}}
>
	<div
		class="modal"
		role="dialog"
		aria-modal="true"
		aria-label={title}
		tabindex="-1"
		use:overlayFocus={{ onclose }}
	>
		<div class="head">
			<span class="title">{title}</span>
			{#if titleAside}{@render titleAside()}{/if}
			<button type="button" class="close icon-btn sm bare" onclick={onclose} aria-label="Close">
				<Icon name="close" size={16} />
			</button>
		</div>
		{@render children()}
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		background: rgb(0 0 0 / 0.55);
		display: grid;
		place-items: center;
		padding: var(--space-10);
		z-index: 60;
		overflow-y: auto;
		/* Contain scroll so it doesn't bleed to the page behind. */
		overscroll-behavior: contain;
	}
	.modal {
		/* --card is translucent by design; a dialog needs an opaque ground */
		background: linear-gradient(var(--card), var(--card)), var(--bg);
		border: 1px solid var(--bd2);
		border-radius: 14px;
		padding: var(--space-9) var(--space-10);
		width: min(860px, 100%);
		max-height: calc(100vh - 40px);
		overflow-y: auto;
		/* Contain scroll so it doesn't bleed to the page behind. */
		overscroll-behavior: contain;
		display: flex;
		flex-direction: column;
		gap: var(--space-7);
	}
	.head {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	/* Pushes the close button to the far edge whether or not a titleAside is
	   rendered, so the two cases do not lay out differently. */
	.head :global(> :last-child) {
		margin-left: auto;
	}
	.title {
		font-size: var(--text-xl);
		font-weight: 600;
	}
	.close {
		flex: none;
	}
</style>
