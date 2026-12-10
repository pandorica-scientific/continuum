<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import Icon from './Icon.svelte';
	// An uploaded file, shown over the screen that linked to it. X, Escape or a
	// click on the backdrop closes it and returns focus to the link.
	import { overlayFocus } from '#lib/actions/overlay.ts';
	import type { FileKind } from '#lib/ui/file-viewer.ts';

	// Source resolved by the caller: `/files/<name>` carries its extension, a
	// document's file is addressed by id and states its extension separately.
	let {
		src,
		kind,
		download = '',
		title,
		onclose
	}: {
		src: string;
		kind: FileKind;
		download?: string;
		title: string;
		onclose: () => void;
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
		class="panel"
		role="dialog"
		aria-modal="true"
		aria-label={title}
		tabindex="-1"
		use:overlayFocus={{ onclose }}
	>
		<div class="head">
			<span class="title">{title}</span>
			<a class="act" href={src} {download}>Download</a>
			<a class="act" href={src} target="_blank" rel="noopener">Open in tab</a>
			<button type="button" class="close icon-btn sm bare" onclick={onclose} aria-label="Close">
				<Icon name="close" size={16} />
			</button>
		</div>
		<div class="body" class:image={kind === 'image'}>
			{#if kind === 'image'}
				<img {src} alt={title} />
			{:else}
				<iframe {src} {title}></iframe>
			{/if}
		</div>
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		background: rgb(0 0 0 / 0.72);
		display: grid;
		place-items: center;
		padding: var(--space-10);
		z-index: 70;
	}
	.panel {
		/* --card is translucent by design; an overlay needs an opaque ground */
		background: linear-gradient(var(--card), var(--card)), var(--bg);
		border: 1px solid var(--bd2);
		border-radius: 14px;
		width: min(1100px, 100%);
		height: min(920px, calc(100vh - 40px));
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	.head {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		padding: var(--space-6) var(--space-7) var(--space-6) var(--space-9);
		border-bottom: 1px solid var(--bd2);
	}
	.title {
		font-size: var(--text-lg);
		font-weight: 600;
		/* A long document name must not push the controls off the edge. */
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.act {
		flex: none;
		font-size: var(--text-sm);
		color: var(--fg3);
		text-decoration: none;
		border: 1px solid var(--bd2);
		border-radius: var(--radius-md);
		padding: var(--space-2) var(--space-5);
	}
	.act:hover {
		color: var(--fg1);
		border-color: var(--fg3);
	}
	.close {
		flex: none;
	}
	.body {
		flex: 1;
		min-height: 0;
	}
	/* A PDF fills the panel; an image is centred on it, because a receipt
	   stretched to 1100px is a blurry receipt. */
	.body.image {
		display: grid;
		place-items: center;
		padding: var(--space-8);
		overflow: auto;
	}
	iframe {
		width: 100%;
		height: 100%;
		border: 0;
		display: block;
	}
	img {
		max-width: 100%;
		max-height: 100%;
		object-fit: contain;
		border-radius: var(--radius-md);
	}
	@media (max-width: 640px) {
		.backdrop {
			padding: 0;
		}
		.panel {
			width: 100%;
			height: 100%;
			border: 0;
			border-radius: 0;
		}
		.head {
			padding: var(--space-5) var(--space-5) var(--space-5) var(--space-7);
			gap: var(--space-3);
		}
	}
</style>
