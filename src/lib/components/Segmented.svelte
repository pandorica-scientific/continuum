<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	interface Option {
		value: string;
		label: string;
		/**
		 * A link instead of a button, for a choice that lives in the URL — the
		 * transactions page size. The look is the same; the back button then
		 * steps back through the choices.
		 */
		href?: string;
	}

	let {
		options,
		value = $bindable(),
		onchange,
		size = 'md',
		fill = false,
		label
	}: {
		options: Option[];
		value: string;
		onchange?: (value: string) => void;
		/**
		 * `md` stands at `--control-h`, the height of the search box and the
		 * buttons it shares a control row with. `sm` stands at `--control-h-sm`,
		 * for one inside a panel head or a card, where a full-height control
		 * would be the tallest thing in the head.
		 */
		size?: 'md' | 'sm';
		/** Take the full width, the segments sharing it equally — for a choice
		 *  that is a field of a form rather than a toggle in a control row. */
		fill?: boolean;
		/** What the choice is about, for a screen reader. */
		label?: string;
	} = $props();
</script>

<div class="segmented" class:sm={size === 'sm'} class:fill role="group" aria-label={label}>
	{#each options as option (option.value)}
		{#if option.href}
			<a
				class="seg"
				class:active={value === option.value}
				href={option.href}
				data-sveltekit-reset="false"
				aria-current={value === option.value ? 'true' : undefined}
			>
				{option.label}
			</a>
		{:else}
			<button
				type="button"
				class="seg"
				class:active={value === option.value}
				aria-pressed={value === option.value}
				onclick={() => {
					value = option.value;
					onchange?.(option.value);
				}}
			>
				{option.label}
			</button>
		{/if}
	{/each}
</div>

<style>
	/* The track is the control: it takes the control height, and the segments
	   fill it. Before, the segments set the height through their padding, and
	   the whole control came out 32px beside 36px fields. */
	.segmented {
		display: inline-flex;
		align-items: stretch;
		gap: var(--space-1);
		min-height: var(--control-h);
		border: 1px solid var(--bd2);
		border-radius: var(--radius-ctl);
		padding: var(--space-1);
		background: var(--card);
	}
	.segmented.fill {
		display: flex;
		width: 100%;
	}
	.fill .seg {
		flex: 1 1 0;
	}
	.segmented.sm {
		min-height: var(--control-h-sm);
		padding: var(--space-1);
		border-radius: var(--radius-md);
	}
	.seg {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: 0;
		background: transparent;
		color: var(--fg3);
		border-radius: var(--radius-md);
		padding: 0 var(--space-6);
		font-size: var(--text-sm);
		font-family: inherit;
		font-weight: 500;
		line-height: 1.35;
		cursor: pointer;
		white-space: nowrap;
		transition:
			background-color var(--dur) var(--ease),
			color var(--dur) var(--ease);
	}
	.sm .seg {
		border-radius: var(--radius-sm);
		padding: 0 var(--space-5);
	}
	.seg:hover:not(.active) {
		color: var(--fg1);
		text-decoration: none;
	}
	/* A lifted surface rather than a darker card: the segment that is chosen
	   should read as raised out of the track, which is the one thing that tells
	   a segmented control apart from a row of chips. */
	.seg.active {
		background: var(--surface-3);
		color: var(--fg1);
		font-weight: 600;
	}
	.seg:focus-visible {
		outline: 2px solid var(--blue);
		outline-offset: 2px;
	}
</style>
