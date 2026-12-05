<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	/**
	 * Context from published sources about a person's results, as a list that
	 * reads at a glance: one line per item — how marked, what, the values it
	 * rests on, when — that opens for the text, the medicines and the sources.
	 * The first few show; the rest wait behind a button, so a long list does not
	 * push everything else off the screen. Shared by the Overview and a test's
	 * own page.
	 */
	import Pill from '$lib/components/Pill.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { SEVERITY_PILL } from './view';
	import type { ShownFinding, ShownValue } from '$lib/server/health/patterns';

	let { findings, limit = 4 }: { findings: ShownFinding[]; limit?: number } = $props();

	let all = $state(false);
	const shown = $derived(all ? findings : findings.slice(0, limit));
	const hidden = $derived(findings.length - shown.length);

	/** The values in one line: "TSH 4.60 +119 %", the first three. */
	function brief(f: ShownFinding): string {
		const one = (v: ShownValue) =>
			[v.name, v.text, v.change ? v.change.split(' since ')[0] : null].filter(Boolean).join(' ');
		const values = f.values.slice(0, 3).map(one).join(' · ');
		return f.values.length > 3 ? `${values} · +${f.values.length - 3}` : values;
	}
</script>

<ul class="findings">
	{#each shown as f (f.id)}
		<li>
			<details>
				<summary>
					<Pill hue={SEVERITY_PILL[f.severity].hue}>{SEVERITY_PILL[f.severity].label}</Pill>
					<span class="what">
						<strong class="title">{f.title}</strong>
						<span class="brief mono">{brief(f)}</span>
					</span>
					<span class="mono quiet date">{f.on}</span>
					<span class="chevron" aria-hidden="true"><Icon name="chevronDown" size={14} /></span>
				</summary>
				<div class="body">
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
					<details class="sources">
						<summary class="quiet">Based on</summary>
						<ul>
							{#each f.sources as source (source)}<li>{source}</li>{/each}
						</ul>
					</details>
				</div>
			</details>
		</li>
	{/each}
</ul>
{#if hidden > 0 || (all && findings.length > limit)}
	<button class="more" type="button" onclick={() => (all = !all)}>
		{all ? 'Show fewer' : `Show ${hidden} more`}
	</button>
{/if}

<style>
	.findings {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.findings > li {
		border-top: 1px solid var(--bd);
	}
	.findings > li:first-child {
		border-top: none;
	}
	summary {
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.findings > li > details > summary {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-3) 0;
	}
	.what {
		flex: 1;
		min-width: 0;
		display: grid;
	}
	.title {
		font-size: var(--text-md);
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.brief {
		color: var(--fg3);
		font-size: var(--text-xs, 11px);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.date {
		flex: none;
	}
	.chevron {
		flex: none;
		display: inline-flex;
		color: var(--fg3);
		transition: transform 0.15s ease;
	}
	details[open] > summary .chevron {
		transform: rotate(180deg);
	}
	.body {
		display: grid;
		gap: var(--space-2);
		padding: 0 0 var(--space-4);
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
	.sources li {
		overflow-wrap: anywhere;
	}
	.sources ul {
		margin: var(--space-2) 0 0;
		padding-left: var(--space-6);
		color: var(--fg3);
		font-size: var(--text-sm);
	}
	.more {
		justify-self: start;
		background: none;
		border: none;
		padding: var(--space-2) 0 0;
		color: var(--blue);
		font: inherit;
		font-size: var(--text-sm);
		cursor: pointer;
	}
	@media (max-width: 520px) {
		.date {
			display: none;
		}
	}
</style>
