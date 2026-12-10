<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	/**
	 * A recipe's tags, each in its own colour. Not `Pill` — a pill's hues mean
	 * state, a tag is an identity, so it takes a `--series-*` colour instead.
	 * Overflow collapses into a `+n` chip rather than growing a second line.
	 */
	interface Tag {
		id: string;
		name: string;
		series: string;
	}

	let {
		tags,
		/** How many to draw before the rest collapse. */
		limit = 3
	}: { tags: Tag[]; limit?: number } = $props();

	let expanded = $state(false);
	const shown = $derived(expanded ? tags : tags.slice(0, limit));
	const hidden = $derived(Math.max(0, tags.length - shown.length));
</script>

{#if tags.length}
	<div class="chips">
		{#each shown as tag (tag.id)}
			<span class="chip" style:--ink="var(--{tag.series})">{tag.name}</span>
		{/each}
		{#if hidden > 0}
			<button
				class="chip more"
				type="button"
				onclick={(event) => {
					// The card is a link; showing the rest is not navigating to it.
					event.preventDefault();
					event.stopPropagation();
					expanded = true;
				}}
			>
				+{hidden}
			</button>
		{/if}
	</div>
{/if}

<style>
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	/* 48% ink mix, not the usual 68% — over a card already washed in the
	   shelf's colour, greens/teals fell under AA contrast at the higher value. */
	.chip {
		display: inline-flex;
		align-items: center;
		padding: var(--space-1) var(--space-4);
		border: 1px solid color-mix(in srgb, var(--ink) 40%, transparent);
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--ink) 15%, transparent);
		color: color-mix(in srgb, var(--ink) 48%, var(--fg1));
		font-size: var(--text-xs);
		white-space: nowrap;
	}
	.more {
		min-height: auto;
		--ink: var(--fg3);
		border-style: dashed;
		background: none;
		cursor: pointer;
	}
	.more:hover {
		color: var(--fg1);
	}
</style>
