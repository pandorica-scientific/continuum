<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import Sankey from './Sankey.svelte';
	import Delta from './Delta.svelte';
	import { KEPT_KEY, ROUNDING } from './flow-graph';
	import { formatMinor, displayCurrency, fromMajor } from '#lib/money.ts';
	import { signTone } from './tone';
	import type { FlowData } from '#lib/server/cashflow/index.ts';

	let { flow, currency }: { flow: FlowData; currency: string } = $props();

	const fmt = (v: number) => formatMinor(fromMajor(v, currency), currency);
	const unit = $derived(displayCurrency(currency));
	// "Kept" can go negative (a shortfall), unlike In/Out/Saved, so its tone
	// must come from the sign rather than being fixed.
	const keptTone = $derived(signTone(flow.totals.kept));

	/** Which direction is good news, per total — spending up is the one exception. */
	const GOOD_WHEN_UP: Record<keyof FlowData['totals'], boolean> = {
		in: true,
		out: false,
		saved: true,
		kept: true
	};

	const stageByKey = $derived(new Map(flow.input.stages.map((stage) => [stage.key, stage])));

	/** What a breakdown-strip head is compared against; null with no previous window. */
	function versus(key: string) {
		const previous = flow.previous;
		if (!previous) return null;
		const stage = stageByKey.get(key);
		if (stage)
			return {
				current: stage.amount,
				previous: previous.byGroupKey[key] ?? 0,
				goodWhenUp: stage.role === 'savings',
				against: previous.caption
			};

		// Not a stage: this is the closing row (cash kept / shortfall). Use the
		// same ROUNDING dust threshold as the loader used to label it, so this
		// comparison agrees with what the strip already called a surplus.
		const shortfall = flow.totals.kept < -ROUNDING;
		const sign = shortfall ? -1 : 1;
		return {
			current: sign * flow.totals.kept,
			previous: sign * (previous.byGroupKey[KEPT_KEY] ?? 0),
			goodWhenUp: !shortfall,
			against: previous.caption
		};
	}
</script>

{#snippet total(
	name: string,
	key: keyof FlowData['totals'],
	color: string | undefined,
	wash: string | undefined
)}
	<!-- Out has no wash hue: money leaving isn't bad news, it's what money is for. -->
	<div class="total" style:--wash={wash ?? 'var(--surface)'}>
		<span class="t-name">{name}</span>
		<span class="t-line">
			<span class="display t-value" style:color>
				{fmt(flow.totals[key])}<span class="t-unit">{unit}</span>
			</span>
			{#if flow.previous}
				<Delta
					current={flow.totals[key]}
					previous={flow.previous.totals[key]}
					goodWhenUp={GOOD_WHEN_UP[key]}
					against={flow.previous.caption}
				/>
			{/if}
		</span>
	</div>
{/snippet}

<div class="card flow-card">
	<div class="head">
		<div class="totals">
			{@render total('In', 'in', 'var(--green)', 'var(--green-wash)')}
			{@render total('Out', 'out', undefined, undefined)}
			{@render total('Saved', 'saved', 'var(--teal)', 'var(--teal-wash)')}
			{@render total('Kept', 'kept', `var(${keptTone})`, `var(${keptTone}-wash)`)}
		</div>
		{#if flow.previous}
			<span class="against">against {flow.previous.caption}</span>
		{/if}
	</div>

	{#if flow.totals.in > 0}
		<Sankey
			flow={{ ...flow.input, kept: flow.totals.kept, breakdown: flow.breakdown }}
			{currency}
		/>
	{:else}
		<p class="empty">The waterfall appears once income lands in the selected period.</p>
	{/if}

	<div class="breakdown">
		{#each flow.breakdown as g (g.key)}
			{@const change = versus(g.key)}
			<div class="b-group">
				<div class="b-head">
					<span class="b-dot" style:background="var({g.colorVar})"></span>
					<span class="b-label">{g.label}</span>
					{#if change}<Delta {...change} />{/if}
					<span class="mono b-pct">{g.pct}%</span>
				</div>
				{#each g.leaves as leaf (leaf.key)}
					{#if !(g.leaves.length === 1 && leaf.name === g.label)}
						<div class="b-leaf">
							<span>{leaf.name}</span>
							<span class="mono">{fmt(leaf.value)}</span>
						</div>
					{/if}
				{/each}
			</div>
		{/each}
	</div>
</div>

<style>
	.flow-card {
		padding: var(--space-9) var(--space-10) var(--space-10);
		display: flex;
		flex-direction: column;
		gap: var(--space-7);
	}
	.head {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}
	.totals {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: var(--space-6);
	}
	.total {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		padding: var(--space-6) var(--space-7);
		border: 1px solid var(--bd);
		border-radius: var(--radius-card);
		background: var(--wash);
		min-width: 0;
	}
	.t-name {
		font-size: var(--text-sm);
		color: var(--fg3);
	}
	.t-line {
		display: flex;
		align-items: baseline;
		gap: var(--space-3);
		flex-wrap: wrap;
	}
	.t-value {
		font-size: var(--text-2xl);
		white-space: nowrap;
	}
	.t-unit {
		font-size: var(--text-sm);
		color: var(--fg3);
		margin-left: var(--space-2);
	}
	.against {
		font-size: var(--text-xs);
		color: var(--fg3);
	}
	.empty {
		margin: 0;
		padding: 40px 0;
		text-align: center;
		font-size: var(--text-md);
		color: var(--fg3);
	}
	.breakdown {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(174px, 1fr));
		gap: var(--space-8) var(--space-10);
		border-top: 1px solid var(--bd);
		padding-top: var(--space-7);
		margin-top: var(--space-2);
	}
	.b-group {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}
	.b-head {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.b-dot {
		width: 9px;
		height: 9px;
		border-radius: 3px;
		flex: 0 0 auto;
	}
	.b-label {
		font-size: var(--text-sm);
		font-weight: 500;
		color: var(--fg1);
	}
	.b-pct {
		font-size: var(--text-xs);
		color: var(--fg3);
		margin-left: auto;
	}
	.b-leaf {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--space-6);
		font-size: var(--text-sm);
		color: var(--fg3);
	}
</style>
