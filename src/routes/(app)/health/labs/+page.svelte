<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import ScreenHeader from '$lib/components/ScreenHeader.svelte';
	import SummaryBand from '$lib/components/SummaryBand.svelte';
	import ControlRow from '$lib/components/ControlRow.svelte';
	import Eyebrow from '$lib/components/Eyebrow.svelte';
	import Pill from '$lib/components/Pill.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import ActionError from '$lib/components/ActionError.svelte';
	import UploadDropzone from '$lib/components/UploadDropzone.svelte';
	import PersonSwitch from '$lib/health/PersonSwitch.svelte';
	import type { Tile } from '$lib/components/tiles';
	import { submitAction } from '$lib/actions/result';
	import { ANALYTE_CATEGORIES, type AnalyteCategory } from '$lib/health/catalogue';
	import {
		FLAG_PILL,
		REPORT_STATUS,
		change,
		rangeLabel,
		printedValue,
		sparkPath
	} from '$lib/health/view';

	let { data, form } = $props();

	let query = $state('');

	const waiting = $derived(data.reports.filter((r) => r.status !== 'confirmed'));
	const confirmed = $derived(data.reports.filter((r) => r.status === 'confirmed'));
	const flaggedNow = $derived(
		data.analytes.filter((a) => a.latest.flag && a.latest.flag !== 'normal').length
	);

	const tiles = $derived<Tile[]>([
		{ label: 'Reports', value: String(confirmed.length), wash: 'purple' },
		{ label: 'Tests followed', value: String(data.analytes.length), wash: 'blue' },
		{
			label: 'Out of range now',
			value: String(flaggedNow),
			color: flaggedNow ? 'var(--yellow)' : undefined
		},
		{
			label: 'To check',
			value: String(waiting.length),
			note: waiting.length ? 'read, not yet confirmed' : 'nothing waiting',
			color: waiting.length ? 'var(--yellow)' : undefined
		}
	]);

	const visible = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return q ? data.analytes.filter((a) => a.name.toLowerCase().includes(q)) : data.analytes;
	});

	const groups = $derived.by(() => {
		const out: { category: AnalyteCategory | 'calculated'; rows: typeof visible }[] = [];
		for (const row of visible) {
			const last = out[out.length - 1];
			if (last && last.category === row.category) last.rows.push(row);
			else out.push({ category: row.category, rows: [row] });
		}
		return out;
	});

	// A scan is read by OCR in the background; look again until it has been.
	$effect(() => {
		if (!data.reports.some((r) => r.status === 'reading')) return;
		const timer = setInterval(() => void invalidateAll(), 5000);
		return () => clearInterval(timer);
	});

	async function upload(files: FileList | File[]) {
		const body = new FormData();
		body.set('personId', data.healthPerson.id);
		for (const file of files) body.append('reports', file);
		const outcome = await submitAction('?/upload', body);
		// One report redirects to its review; that is the upload succeeding.
		return outcome.type === 'redirect' ? { type: 'success' as const, message: null } : outcome;
	}
</script>

<ScreenHeader
	title="Lab results"
	caption="Every value from every report, in one unit per test, against the range it was read by."
/>

<SummaryBand {tiles} />

<ControlRow>
	{#snippet left()}
		<PersonSwitch people={data.healthPeople} current={data.healthPerson.id} />
		{#if data.analytes.length > 8}
			<input type="search" bind:value={query} placeholder="Find a test" aria-label="Find a test" />
		{/if}
	{/snippet}
	{#snippet right()}
		<form method="POST" action="?/manual" use:enhance>
			<input type="hidden" name="personId" value={data.healthPerson.id} />
			<button class="btn" type="submit"><Icon name="pencil" size={15} /> Type in results</button>
		</form>
	{/snippet}
</ControlRow>

<ActionError message={form?.message ?? null} />

<UploadDropzone
	accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.heif,.tif,.tiff"
	multiple
	idleText="Drop a lab report here — its PDF, or a photo of the paper"
	busyText="Reading the report…"
	description="A PDF from the lab is read at once from its text. A photo or scan is read in the background by OCR and is ready to check in a minute or two. Every value is shown to you before anything is charted."
	reportErrors={false}
	onfiles={upload}
/>

{#if waiting.length}
	<section class="section card">
		<Eyebrow icon="alert" hue="--yellow" label="To check" caption="Read, not yet charted" />
		<ul class="reports">
			{#each waiting as r (r.id)}
				<li>
					<a href="/health/labs/{r.id}">
						<span class="mono date">{r.collectedOn ?? 'no date'}</span>
						<span class="name">{r.labName || r.documentName || 'Lab report'}</span>
						<span class="mono quiet">{r.results} values</span>
						<Pill hue={REPORT_STATUS[r.status].hue}>{REPORT_STATUS[r.status].label}</Pill>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<section class="section">
	{#if data.analytes.length === 0}
		<p class="empty">
			Nothing charted yet. Upload a report above — the values are read, matched to their tests and
			converted, and shown to you to confirm before they appear here.
		</p>
	{/if}
	<div class="panels">
		{#each groups as group (group.category)}
			<div class="card panel">
				<h2 class="eyebrow">
					{group.category === 'calculated'
						? 'Calculated from these results'
						: ANALYTE_CATEGORIES[group.category]}
				</h2>
				<ul class="analytes">
					{#each group.rows as a (a.key)}
						{@const flag = a.latest.flag}
						{@const delta = change(a.latest.value, a.previous, a.decimals)}
						<li>
							<a href="/health/labs/analytes/{a.key}">
								<span class="who">
									<span class="name">{a.name}</span>
									<span class="mono meta">
										{a.latest.collectedOn}{delta ? ` · ${delta}` : ''}
									</span>
								</span>
								<svg
									class="spark"
									viewBox="0 0 80 24"
									preserveAspectRatio="none"
									aria-hidden="true"
								>
									<path d={sparkPath(a.recent, 80, 24)} />
								</svg>
								<span class="figure">
									<span class="mono value"
										>{printedValue(a.latest.value, a.decimals, a.latest.comparator)}</span
									>
									<span class="mono unit">{a.unit}</span>
									<span class="mono meta"
										>{rangeLabel(
											a.latest.low,
											a.latest.high,
											a.decimals,
											a.latest.rangeSource
										)}</span
									>
								</span>
								<span class="flag">
									{#if flag && flag !== 'normal'}
										<Pill hue={FLAG_PILL[flag].hue}>{FLAG_PILL[flag].label}</Pill>
									{/if}
								</span>
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
</section>

{#if confirmed.length}
	<section class="section card">
		<Eyebrow icon="folders" hue="--purple" label="Reports" />
		<ul class="reports">
			{#each confirmed as r (r.id)}
				<li>
					<a href="/health/labs/{r.id}">
						<span class="mono date">{r.collectedOn}</span>
						<span class="name">{r.labName || 'Lab report'}</span>
						<span class="mono quiet">{r.results} values</span>
						{#if r.flagged}<Pill hue="yellow">{r.flagged} out of range</Pill>{/if}
						{#if r.source === 'manual'}<span class="quiet">typed in</span>{/if}
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.section {
		margin-top: var(--space-8);
	}
	.card {
		display: grid;
		gap: var(--space-5);
	}
	.empty {
		margin: 0;
		color: var(--fg3);
		font-size: var(--text-md);
		max-width: 62ch;
	}
	/* Panels pack side by side; a panel is one category, read like a lab's own section. */
	.panels {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr));
		gap: var(--space-6);
		align-items: start;
	}
	.panel {
		display: grid;
		gap: var(--space-3);
		container-type: inline-size;
	}
	.panel h2 {
		margin: 0;
	}
	.analytes {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.analytes a {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 80px minmax(96px, auto) 72px;
		align-items: center;
		gap: var(--space-5);
		padding: var(--space-4) 0;
		border-top: 1px solid var(--bd);
		color: inherit;
		text-decoration: none;
	}
	.analytes li:first-child a {
		border-top: none;
	}
	/* A phone-width panel: name and flag on one line, the curve and the value under them. */
	@container (max-width: 400px) {
		.analytes a {
			grid-template-columns: minmax(0, 1fr) auto;
			grid-template-areas: 'who flag' 'spark figure';
			row-gap: var(--space-3);
		}
		.who {
			grid-area: who;
		}
		.flag {
			grid-area: flag;
		}
		.spark {
			grid-area: spark;
		}
		.figure {
			grid-area: figure;
		}
	}
	.analytes a:hover .name {
		color: var(--blue);
	}
	.who,
	.figure {
		display: grid;
		gap: var(--space-1);
		min-width: 0;
	}
	.figure {
		justify-items: end;
		grid-template-columns: auto auto;
		align-items: baseline;
		column-gap: var(--space-2);
	}
	.figure .meta {
		grid-column: 1 / -1;
	}
	.name {
		font-size: var(--text-md);
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.meta {
		font-size: var(--text-xs);
		color: var(--fg3);
	}
	.value {
		font-size: var(--text-lg);
		font-variant-numeric: tabular-nums;
	}
	.unit {
		font-size: var(--text-xs);
		color: var(--fg3);
	}
	.flag {
		display: flex;
		justify-content: flex-end;
	}
	.spark {
		width: 80px;
		height: 24px;
	}
	.spark path {
		fill: none;
		stroke: var(--series-health);
		stroke-width: 1.6;
		vector-effect: non-scaling-stroke;
	}
	.reports {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.reports a {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-3) var(--space-6);
		padding: var(--space-4) 0;
		border-top: 1px solid var(--bd);
		color: inherit;
		text-decoration: none;
		font-size: var(--text-md);
	}
	.reports li:first-child a {
		border-top: none;
	}
	.reports a:hover .name {
		color: var(--blue);
	}
	.reports .name {
		flex: 1 1 200px;
	}
	.date {
		min-width: 90px;
	}
	.quiet {
		color: var(--fg3);
		font-size: var(--text-sm);
	}
</style>
