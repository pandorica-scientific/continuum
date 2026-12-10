<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	/**
	 * The type filter above the bottle grid. Chips are derived from the rows
	 * that exist (see `types.ts`), so a chip never leads to an empty screen.
	 */
	import { splitChips, type TypeChip } from '#lib/life/collections/types.ts';
	import type { EnumValue } from '#lib/enums.ts';

	let {
		chips,
		selected,
		onselect
	}: {
		chips: TypeChip[];
		selected: EnumValue<'bottle.type'> | null;
		onselect: (type: EnumValue<'bottle.type'> | null) => void;
	} = $props();

	let expanded = $state(false);

	const split = $derived(splitChips(chips));
	// A hidden chip that is currently filtering on would otherwise vanish along
	// with the way to turn it off.
	const showAll = $derived(expanded || split.hidden.some((chip) => chip.type === selected));
	const visible = $derived(showAll ? chips : split.shown);
</script>

{#if chips.length}
	<div class="chips" role="group" aria-label="Filter by type">
		{#each visible as chip (chip.type)}
			<button
				class="filter-chip"
				class:on={selected === chip.type}
				style:--chip-hue="var(--rose)"
				type="button"
				aria-pressed={selected === chip.type}
				onclick={() => onselect(selected === chip.type ? null : chip.type)}
			>
				{chip.label} <span class="chip-count">{chip.count}</span>
			</button>
		{/each}

		{#if split.hidden.length && !showAll}
			<button class="filter-chip more" type="button" onclick={() => (expanded = true)}>
				+{split.hidden.length}
			</button>
		{/if}
	</div>
{/if}

<style>
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
	}
	.more {
		border-style: dashed;
		color: var(--fg3);
	}
</style>
