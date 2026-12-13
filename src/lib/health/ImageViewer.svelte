<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	//
	// A radiograph viewer, as far as a browser goes without DICOM: zoom and pan,
	// brightness and contrast, and invert — the three things anyone squinting at
	// a film on a screen reaches for. Arrow keys step through the study.
	//
	// The backdrop is a fixed scrim over whatever the theme is, like `Lightbox`:
	// a film is read on black whichever theme the household chose.
	import { overlayFocus } from '#lib/actions/overlay.ts';
	import Icon from '#lib/components/Icon.svelte';

	interface ViewImage {
		id: string;
		viewName: string;
		storedName: string;
		originalName: string;
		caption: string;
		width: number | null;
		height: number | null;
	}

	let {
		images,
		start = 0,
		title,
		onclose
	}: { images: ViewImage[]; start?: number; title: string; onclose: () => void } = $props();

	// svelte-ignore state_referenced_locally
	let at = $state(start);
	let zoom = $state(1);
	let panX = $state(0);
	let panY = $state(0);
	let brightness = $state(100);
	let contrast = $state(100);
	let invert = $state(false);
	let dragging: { x: number; y: number; panX: number; panY: number } | null = null;

	const image = $derived(images[at]);

	function reset() {
		zoom = 1;
		panX = 0;
		panY = 0;
		brightness = 100;
		contrast = 100;
		invert = false;
	}

	function go(step: number) {
		if (images.length < 2) return;
		at = (at + step + images.length) % images.length;
		zoom = 1;
		panX = 0;
		panY = 0;
	}

	function wheel(event: WheelEvent) {
		event.preventDefault();
		const next = Math.min(8, Math.max(1, zoom * (event.deltaY < 0 ? 1.15 : 1 / 1.15)));
		if (next === 1) {
			panX = 0;
			panY = 0;
		}
		zoom = next;
	}

	function down(event: PointerEvent) {
		if (zoom === 1) return;
		dragging = { x: event.clientX, y: event.clientY, panX, panY };
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}
	function move(event: PointerEvent) {
		if (!dragging) return;
		panX = dragging.panX + (event.clientX - dragging.x) / zoom;
		panY = dragging.panY + (event.clientY - dragging.y) / zoom;
	}
	function up() {
		dragging = null;
	}

	function key(event: KeyboardEvent) {
		if (event.target instanceof HTMLInputElement) return;
		if (event.key === 'ArrowRight') go(1);
		else if (event.key === 'ArrowLeft') go(-1);
		else if (event.key === '+' || event.key === '=') zoom = Math.min(8, zoom * 1.25);
		else if (event.key === '-') zoom = Math.max(1, zoom / 1.25);
		else if (event.key === 'i') invert = !invert;
		else return;
		event.preventDefault();
	}
</script>

<div
	class="viewer"
	role="dialog"
	aria-modal="true"
	aria-label={title}
	tabindex="-1"
	use:overlayFocus={{ onclose }}
	onkeydown={key}
>
	<header class="bar">
		<span class="title">
			{title}
			{#if images.length > 1}<span class="mono count">{at + 1} / {images.length}</span>{/if}
		</span>
		<label class="slider">
			<span>Brightness</span>
			<input type="range" min="40" max="220" bind:value={brightness} />
		</label>
		<label class="slider">
			<span>Contrast</span>
			<input type="range" min="40" max="300" bind:value={contrast} />
		</label>
		<button
			type="button"
			class="btn btn-sm"
			class:on={invert}
			aria-pressed={invert}
			onclick={() => (invert = !invert)}
		>
			Invert
		</button>
		<button
			type="button"
			class="icon-btn sm"
			onclick={() => (zoom = Math.min(8, zoom * 1.25))}
			aria-label="Zoom in"
		>
			<Icon name="plus" size={14} />
		</button>
		<button
			type="button"
			class="icon-btn sm"
			onclick={() => {
				zoom = Math.max(1, zoom / 1.25);
				if (zoom === 1) panX = panY = 0;
			}}
			aria-label="Zoom out"
		>
			<Icon name="minus" size={14} />
		</button>
		<button type="button" class="btn btn-sm" onclick={reset}>Reset</button>
		<a class="btn btn-sm" href="/files/{image.storedName}" download={image.originalName}>
			Original
		</a>
		<button type="button" class="icon-btn sm close" onclick={onclose} aria-label="Close">
			<Icon name="close" size={16} />
		</button>
	</header>

	<div
		class="stage"
		class:grab={zoom > 1}
		role="presentation"
		onwheel={wheel}
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={up}
		ondblclick={() => {
			if (zoom > 1) {
				zoom = 1;
				panX = panY = 0;
			} else zoom = 2.5;
		}}
	>
		<img
			src="/files/{image.viewName}"
			alt={image.caption || image.originalName}
			draggable="false"
			style:transform="scale({zoom}) translate({panX}px, {panY}px)"
			style:filter="brightness({brightness}%) contrast({contrast}%) {invert ? 'invert(1)' : ''}"
		/>
		{#if images.length > 1}
			<button type="button" class="nav prev" onclick={() => go(-1)} aria-label="Previous picture">
				<Icon name="chevronLeft" size={22} />
			</button>
			<button type="button" class="nav next" onclick={() => go(1)} aria-label="Next picture">
				<Icon name="chevronRight" size={22} />
			</button>
		{/if}
	</div>

	<footer class="foot">
		<span>{image.caption || image.originalName}</span>
		{#if image.width && image.height}
			<span class="mono">{image.width} × {image.height}</span>
		{/if}
		<span class="mono">{Math.round(zoom * 100)}%</span>
	</footer>
</div>

<style>
	.viewer {
		position: fixed;
		inset: 0;
		z-index: 70;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		background: var(--viewer-scrim);
		color: var(--fg1);
	}
	.bar,
	.foot {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-4) var(--space-6);
		padding: var(--space-4) var(--space-7);
		background: var(--bg);
		border-bottom: 1px solid var(--bd);
		font-size: var(--text-sm);
	}
	.foot {
		border-bottom: none;
		border-top: 1px solid var(--bd);
		color: var(--fg3);
	}
	.title {
		flex: 1 1 200px;
		font-weight: 600;
		font-size: var(--text-md);
	}
	.count {
		margin-left: var(--space-4);
		color: var(--fg3);
		font-weight: 400;
	}
	.slider {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
		color: var(--fg3);
	}
	.slider input {
		width: 110px;
		min-height: auto;
	}
	/* Invert is a toggle: pressed reads as the blue edge, like a chosen chip. */
	.btn.on {
		border-color: var(--blue);
		color: var(--blue);
	}
	.close:hover:not(:disabled) {
		color: var(--red);
	}
	.stage {
		position: relative;
		overflow: hidden;
		display: grid;
		place-items: center;
		touch-action: none;
	}
	.stage.grab {
		cursor: grab;
	}
	/* The picture fills the stage and is fitted inside it. A `max-height: 100%`
	   here resolved against the stage's content-sized grid row, so it never
	   applied, and a tall radiograph ran off the bottom of the stage. */
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: contain;
		user-select: none;
		transition: transform var(--dur) var(--ease);
	}
	/* Larger than `.icon-btn`: a step floating over the film, reached for with
	   the eyes still on the picture. */
	.nav {
		position: absolute;
		top: 50%;
		transform: translateY(-50%);
		display: grid;
		place-items: center;
		width: 44px;
		height: 64px;
		padding: 0;
		border: 1px solid var(--bd2);
		border-radius: var(--radius-lg);
		background: var(--bg);
		color: var(--fg1);
		cursor: pointer;
	}
	.prev {
		left: var(--space-6);
	}
	.next {
		right: var(--space-6);
	}
</style>
