<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	//
	// A 36px button showing the chosen emoji, and behind it a fixed grid of
	// filing emoji plus a two-character field for anything else.
	//
	// A popover rather than an always-open grid: an inline 24-cell grid under
	// every add/rename row turned a one-line control into a tall block.
	//
	// No external or OS picker — ships self-hosted, must not depend on a CDN,
	// and a Linux box may not have an OS picker reachable.
	//
	// The default set is what a household files PAPER under. A caller whose
	// subject is something else passes its own twenty-four through `choices`.
	const FILING = [
		'🗂️',
		'🏠',
		'🚗',
		'🏦',
		'🩺',
		'🪪',
		'🔧',
		'💼',
		'📄',
		'🧾',
		'📬',
		'🐕',
		'🎓',
		'✈️',
		'⚡',
		'💧',
		'🔥',
		'🌱',
		'👶',
		'🛡️',
		'📷',
		'🎟️',
		'🧰',
		'⚖️'
	];

	let {
		value = $bindable('🗂️'),
		name,
		choices = FILING,
		dashed = false,
		inline = false
	}: {
		value?: string;
		name?: string;
		/** Twenty-four of them, or the grid stops being one tidy block. */
		choices?: readonly string[];
		/** The add row's empty state: a dashed square that reads as "pick one". */
		dashed?: boolean;
		/**
		 * Grid always shown, no trigger. For a dialog, which has the room and
		 * whose own overflow would clip a popover.
		 */
		inline?: boolean;
	} = $props();

	let open = $state(false);
	const showGrid = $derived(inline || open);
</script>

{#if name}<input type="hidden" {name} {value} />{/if}

<div class="picker" class:inline>
	{#if !inline}
		<button
			type="button"
			class="trigger"
			class:dashed
			aria-label="Choose an emoji"
			aria-expanded={open}
			onclick={() => (open = !open)}
		>
			{value}
		</button>
	{/if}

	{#if showGrid}
		<div class="pop" class:inline>
			<div class="grid">
				{#each choices as choice (choice)}
					<button
						type="button"
						class="cell"
						class:active={value === choice}
						aria-label={choice}
						onclick={() => {
							value = choice;
							open = false;
						}}
					>
						{choice}
					</button>
				{/each}
			</div>
			<div class="own">
				<input
					maxlength="2"
					bind:value
					aria-label="Or paste any character"
					placeholder="or paste any"
				/>
				<button
					type="button"
					class="btn btn-sm"
					onclick={() => {
						value = '🗂️';
						open = false;
					}}
				>
					Clear
				</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.picker {
		position: relative;
		flex: none;
	}
	.trigger {
		width: 36px;
		height: var(--control-h);
		border: 1px solid var(--bd);
		border-radius: var(--radius-md);
		background: var(--card);
		font-size: var(--text-xl);
		line-height: 1;
		cursor: pointer;
	}
	.trigger.dashed {
		border-style: dashed;
		border-color: var(--bd2);
	}
	.trigger:hover {
		background: var(--card2);
	}
	.pop {
		position: absolute;
		left: 0;
		top: 40px;
		z-index: 5;
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		padding: var(--space-5);
		border: 1px solid var(--bd2);
		border-radius: var(--radius-lg);
		background: var(--bg2);
	}
	.pop.inline {
		position: static;
		padding: 0;
		border: 0;
		background: transparent;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(6, 36px);
		gap: var(--space-3);
	}
	.cell {
		width: 36px;
		height: var(--control-h);
		border: 1px solid var(--bd);
		border-radius: var(--radius-md);
		background: var(--card);
		font-size: var(--text-xl);
		line-height: 1;
		cursor: pointer;
	}
	.cell:hover {
		background: var(--card2);
	}
	.cell.active {
		background: var(--card3);
		border-color: var(--bd2);
	}
	.own {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.own input {
		width: 120px;
		height: var(--control-h);
		border: 1px solid var(--bd2);
		border-radius: var(--radius-md);
		background: var(--card);
		color: var(--fg1);
		padding: 0 var(--space-5);
		font-size: var(--text-md);
	}
</style>
