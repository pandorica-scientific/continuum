<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	/**
	 * A row of figures where some can be corrected in place. Not a
	 * `SummaryBand`: some figures here are stored on the record (not computed)
	 * and editable where they're wrong. Shares `MetricTile`'s geometry so a
	 * screen carrying both kinds reads as one row.
	 */
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import Icon from './Icon.svelte';

	export interface Figure {
		label: string;
		value: string;
		note?: string;
		/** A token. Only where the figure is a state, never for decoration. */
		color?: string;
		/** A hue name whose wash grounds the tile — `green`, `red`, `teal`. */
		wash?: string;
		/** Present on the figures the record actually stores. */
		edit?: { field: string; amount: string; valuedOn?: string | null };
	}

	let {
		figures,
		recordId,
		action,
		recordField = 'propertyId',
		onsaved
	}: {
		figures: Figure[];
		/** Posted as a hidden field so the action knows which record to write. */
		recordId: string;
		action: string;
		recordField?: string;
		onsaved?: SubmitFunction;
	} = $props();

	let editing = $state<string | null>(null);

	const saved: SubmitFunction = (input) => {
		const inner = onsaved?.(input);
		return async (result) => {
			editing = null;
			if (typeof inner === 'function') await inner(result);
			else await result.update();
		};
	};
</script>

<div class="figures">
	{#each figures as figure (figure.label)}
		<div
			class="figure"
			style:--wash={figure.wash ? `var(--${figure.wash}-wash)` : 'var(--surface)'}
		>
			<span class="f-label">
				{figure.label}
				{#if figure.edit}
					<!-- Only on stored figures — a pencil on computed ones would offer
					     an edit the next recompute discards. -->
					<button
						type="button"
						class="pencil"
						aria-label="Edit {figure.label}"
						onclick={() => (editing = editing === figure.label ? null : figure.label)}
					>
						<Icon name="pencil" size={12} />
					</button>
				{/if}
			</span>
			{#if figure.edit && editing === figure.label}
				<form method="POST" {action} use:enhance={saved} class="f-form">
					<input type="hidden" name={recordField} value={recordId} />
					<input type="hidden" name="field" value={figure.edit.field} />
					<input name="amount" inputmode="decimal" value={figure.edit.amount} />
					{#if figure.edit.valuedOn !== undefined}
						<input name="valuedOn" type="date" value={figure.edit.valuedOn ?? ''} />
					{/if}
					<div class="f-actions">
						<button type="submit" class="btn btn-primary">Save</button>
						<button type="button" class="btn" onclick={() => (editing = null)}>Cancel</button>
					</div>
				</form>
			{:else}
				<span class="display f-value" style:color={figure.color}>{figure.value}</span>
			{/if}
			{#if figure.note}<span class="f-note">{figure.note}</span>{/if}
		</div>
	{/each}
</div>

<style>
	.figures {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
		gap: var(--space-6);
	}
	.figure {
		background: var(--wash);
		border: 1px solid var(--bd);
		border-radius: var(--radius-card);
		padding: var(--space-6) var(--space-7);
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	.f-label {
		font-size: var(--text-sm);
		color: var(--fg3);
	}
	.f-value {
		font-size: var(--text-2xl);
		white-space: nowrap;
	}
	.f-note {
		font-size: var(--text-xs);
		color: var(--fg3);
	}
	.pencil {
		/* A 24px target around a 12px glyph, its negative margin keeping the label
		   line the height MetricTile's is, so the grid of figures stays level. */
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		margin: calc(-1 * var(--space-3)) 0 calc(-1 * var(--space-3)) var(--space-1);
		padding: 0;
		border: 0;
		border-radius: var(--radius-sm);
		background: none;
		color: var(--fg3);
		vertical-align: middle;
		cursor: pointer;
	}
	.pencil:hover {
		background: var(--surface-2);
		color: var(--fg1);
	}
	.f-form {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		padding: var(--space-2) 0;
	}
	.f-actions {
		display: flex;
		gap: var(--space-3);
	}
</style>
