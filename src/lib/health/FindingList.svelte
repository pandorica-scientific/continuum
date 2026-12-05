<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	/**
	 * Patterns across a person's results, as a list: how soon to ask, what the
	 * combination is often seen with, the values it rests on, and the guideline
	 * it comes from. Shared by the Overview and a test's own page.
	 */
	import Pill from '$lib/components/Pill.svelte';
	import { SEVERITY_PILL } from './view';
	import type { ShownFinding } from '$lib/server/health/patterns';

	let { findings }: { findings: ShownFinding[] } = $props();
</script>

<ul class="findings">
	{#each findings as f (f.id)}
		<li>
			<div class="head">
				<Pill hue={SEVERITY_PILL[f.severity].hue}>{SEVERITY_PILL[f.severity].label}</Pill>
				<strong class="title">{f.title}</strong>
				<span class="mono quiet">{f.on}</span>
			</div>
			<p class="says">{f.says}</p>
			{#if f.criticalText}<p class="critical">{f.criticalText}</p>{/if}
			<p class="values">
				{#each f.values as v, i (i)}
					<a href={v.href}>
						{v.name}
						<span class="mono">{v.text}</span>
						<span class="quiet">{v.unit}</span>
						{#if f.kind === 'trend'}<span class="mono quiet">{v.on}</span>{/if}
						{#if v.change}<span class="mono quiet">{v.change}</span>{/if}
					</a>
				{/each}
			</p>
			{#if f.medicines.length}
				<p class="quiet">Taking {f.medicines.join(', ')} at the time.</p>
			{/if}
			{#if f.unless}
				<p class="quiet">Less telling when: {f.unless}</p>
			{/if}
			<details>
				<summary class="quiet">Based on</summary>
				<ul class="sources">
					{#each f.sources as source (source)}<li>{source}</li>{/each}
				</ul>
			</details>
		</li>
	{/each}
</ul>

<style>
	.findings {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.findings > li {
		display: grid;
		gap: var(--space-2);
		padding: var(--space-4) 0;
		border-top: 1px solid var(--bd);
	}
	.findings > li:first-child {
		border-top: none;
		padding-top: 0;
	}
	.head {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-3);
	}
	.title {
		flex: 1 1 200px;
		font-size: var(--text-md);
		font-weight: 500;
	}
	p {
		margin: 0;
		font-size: var(--text-md);
		max-width: 72ch;
	}
	.values {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-5);
	}
	.values a {
		color: inherit;
		text-decoration: none;
		font-size: var(--text-sm);
	}
	.values a:hover {
		color: var(--blue);
	}
	.critical {
		color: color-mix(in srgb, var(--red) 70%, var(--fg));
		font-size: var(--text-sm);
	}
	.quiet {
		color: var(--fg3);
		font-size: var(--text-sm);
	}
	summary {
		cursor: pointer;
	}
	.sources {
		margin: var(--space-2) 0 0;
		padding-left: var(--space-6);
		color: var(--fg3);
		font-size: var(--text-sm);
	}
</style>
