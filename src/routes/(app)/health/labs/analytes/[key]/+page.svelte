<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import ScreenHeader from '$lib/components/ScreenHeader.svelte';
	import SummaryBand from '$lib/components/SummaryBand.svelte';
	import ControlRow from '$lib/components/ControlRow.svelte';
	import Eyebrow from '$lib/components/Eyebrow.svelte';
	import Pill from '$lib/components/Pill.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import PersonSwitch from '$lib/health/PersonSwitch.svelte';
	import TrendChart from '$lib/health/TrendChart.svelte';
	import FindingList from '$lib/health/FindingList.svelte';
	import type { Tile } from '$lib/components/tiles';
	import type { TrendMarker } from '$lib/health/trend';
	import { FLAG_PILL, change, printedRange, printedValue, rangeLabel } from '$lib/health/view';

	let { data } = $props();

	const a = $derived(data.analyte);
	const latest = $derived(data.series.at(-1) ?? null);
	const previous = $derived(data.series.at(-2) ?? null);

	const points = $derived(
		data.series.map((p) => ({
			on: p.collectedOn,
			value: p.value,
			low: p.low,
			high: p.high,
			flagged: p.flag === 'low' || p.flag === 'high' || p.flag === 'abnormal',
			bound: p.comparator !== null,
			typical: p.rangeSource === 'typical'
		}))
	);
	const markers = $derived<TrendMarker[]>(
		data.medications.flatMap((m) => {
			const label = [m.name, m.strength].filter(Boolean).join(' ');
			return [
				...(m.startedOn ? [{ on: m.startedOn, label, kind: 'start' as const }] : []),
				...(m.stoppedOn ? [{ on: m.stoppedOn, label, kind: 'stop' as const }] : [])
			];
		})
	);

	const tiles = $derived<Tile[]>(
		latest
			? [
					{
						label: 'Latest',
						value: printedValue(latest.value, a.decimals, latest.comparator),
						unit: a.unit,
						note: latest.collectedOn,
						color:
							latest.flag && latest.flag !== 'normal'
								? `var(--${FLAG_PILL[latest.flag].hue})`
								: undefined
					},
					{
						label: 'Change since last',
						value: change(latest.value, previous?.value ?? null, a.decimals) ?? '—',
						unit: previous ? a.unit : undefined,
						note: previous ? `from ${previous.collectedOn}` : 'one reading so far'
					},
					{
						label: 'Readings',
						value: String(data.series.length),
						note: `since ${data.series[0].collectedOn}`,
						wash: 'purple'
					},
					{
						label: data.reference?.kind === 'decision' ? 'Target' : 'Typical range',
						value: data.typical
							? printedRange(data.typical.low, data.typical.high, a.decimals) || '—'
							: '—',
						unit: data.typical ? a.unit : undefined,
						note: data.typical
							? data.typical.eitherSex
								? 'either sex — no sex on the profile'
								: data.typical.assumedAdult
									? 'adult — no birth date on the profile'
									: 'for this person, today'
							: 'the report’s own range is used'
					}
				]
			: []
	);

	const limits = $derived(
		data.critical.map((c) => ({
			value: c.from,
			label: `critical lists: ${c.text}`
		}))
	);
	const anyTypical = $derived(data.series.some((p) => p.rangeSource === 'typical'));
	const anyPrinted = $derived(data.series.some((p) => p.rangeSource === 'printed'));

	// The newest few readings; the rest on asking.
	const READINGS_SHOWN = 5;
	let allReadings = $state(false);
	const newestFirst = $derived([...data.series].reverse());

	const otherNames = $derived(
		[a.names.cs, a.names.de, a.names.pl, a.names.es, ...a.aliases]
			.filter((n): n is string => Boolean(n) && n !== a.name)
			.filter((n, i, all) => all.indexOf(n) === i)
	);
</script>

<ScreenHeader
	title={a.name}
	caption={a.derived
		? `Worked out from ${a.derived.inputs.join(', ')} measured the same day.`
		: a.unit
			? `In ${a.unit}, whatever unit each lab printed it in.`
			: 'A ratio, with no unit.'}
/>

{#if tiles.length}<SummaryBand {tiles} />{/if}

<ControlRow>
	{#snippet left()}
		<a class="btn" href="/health/labs"><Icon name="chevronLeft" size={15} /> Lab results</a>
		<PersonSwitch people={data.healthPeople} current={data.healthPerson.id} />
	{/snippet}
</ControlRow>

{#if data.series.length === 0}
	<p class="empty">
		No confirmed {a.name} values for {data.healthPerson.name} yet.
	</p>
{:else}
	<section class="section card">
		<TrendChart
			{points}
			{markers}
			{limits}
			unit={a.unit}
			decimals={a.decimals}
			title="{a.name} for {data.healthPerson.name}, {data.series.length} readings"
		/>
		<p class="legend">
			{#if anyPrinted}<span class="key band"></span> range printed on the report{/if}
			{#if anyTypical}
				<span class="key band typical"></span> typical range for {data.healthPerson.name}'s sex and
				age, where the report printed none
			{/if}
			<span class="key dot"></span> reading
			<span class="key dot flagged"></span> outside its range
			{#if markers.length}<span class="key marker"></span> medication started or stopped{/if}
			{#if data.critical.length}<span class="key limit"></span> critical-value span, when near{/if}
		</p>
		{#if data.critical.length}
			<p class="critical-note">
				Critical-value lists put {a.name}
				{data.critical.map((c) => c.text).join(' and ')}
				<span class="quiet"
					>— the levels at which laboratories phone a doctor; lists differ by country, patients and
					method, so this is for orientation.</span
				>
			</p>
		{/if}
	</section>
{/if}

<div class="split">
	<div class="column">
		{#if data.findings.length || data.effects.length}
			<section class="card">
				<Eyebrow icon="pulse" hue="--orange" label="Worth a look" />
				{#if data.findings.length}<FindingList findings={data.findings} limit={3} />{/if}
				{#if data.effects.length}
					<ul class="effects">
						{#each data.effects as e (e.medicine + e.generic)}
							<li>
								<strong>{e.medicine}</strong>
								{#if e.medicine.toLowerCase() !== e.generic}<span class="quiet">({e.generic})</span
									>{/if}
								— {e.how}
							</li>
						{/each}
					</ul>
				{/if}
				<p class="quiet">
					Context from published sources, for orientation; not a medical device, a diagnosis or
					advice on what to do.
				</p>
			</section>
		{/if}

		{#if data.series.length}
			<section class="card">
				<Eyebrow icon="folders" hue="--purple" label="Readings" />
				<ul class="readings">
					{#each newestFirst.slice(0, allReadings ? undefined : READINGS_SHOWN) as p, i (i)}
						<li>
							<svelte:element
								this={p.reportId ? 'a' : 'div'}
								class="reading"
								href={p.reportId ? `/health/labs/${p.reportId}` : undefined}
							>
								<span class="mono date">{p.collectedOn}</span>
								<span class="mono value">
									{printedValue(p.value, a.decimals, p.comparator)}
									<span class="quiet">{a.unit}</span>
								</span>
								<span class="mono quiet range"
									>{rangeLabel(p.low, p.high, a.decimals, p.rangeSource)}</span
								>
								{#if p.flag && p.flag !== 'normal'}
									<Pill hue={FLAG_PILL[p.flag].hue}>{FLAG_PILL[p.flag].label}</Pill>
								{/if}
								<span class="quiet lab">{p.labName}</span>
							</svelte:element>
						</li>
					{/each}
				</ul>
				{#if data.series.length > READINGS_SHOWN}
					<button class="more" type="button" onclick={() => (allReadings = !allReadings)}>
						{allReadings ? 'Show fewer' : `Show all ${data.series.length}`}
					</button>
				{/if}
			</section>
		{/if}
	</div>

	<div class="column">
		{#if data.partners.length}
			<section class="card">
				<Eyebrow icon="pulse" hue="--teal" label="Moves with" />
				<ul class="partners">
					{#each data.partners as p (p.key)}
						<li>
							<details>
								<summary>
									<span class="partner">
										<span class="name">{p.name}</span>
										<span class="quiet"
											>{p.relation === 'positive' ? 'same way' : 'opposite way'}</span
										>
									</span>
									{#if p.latest}
										<span class="mono latest">
											{p.latest.text}
											<span class="quiet">{p.latest.unit}</span>
										</span>
										{#if p.latest.side}<Pill hue={FLAG_PILL[p.latest.side].hue}
												>{FLAG_PILL[p.latest.side].label}</Pill
											>{/if}
									{:else}
										<span class="quiet">not measured</span>
									{/if}
									<span class="chevron" aria-hidden="true"
										><Icon name="chevronDown" size={14} /></span
									>
								</summary>
								<p class="why">
									{p.why}
									<a href="/health/labs/analytes/{p.key}">Open {p.name} →</a>
								</p>
							</details>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<section class="card about">
			<Eyebrow icon="flask" label="About this test" />
			{#if a.derived}
				<p class="quiet">
					Formula <span class="mono">{a.derived.formula}</span>.
					{#if a.derived.note}{a.derived.note}{/if}
				</p>
				<details class="basis">
					<summary class="quiet">Where the formula comes from</summary>
					<ul class="quiet">
						{#each a.derived.sources as source (source)}<li>{source}</li>{/each}
					</ul>
				</details>
			{/if}
			{#if data.reference}
				<details class="basis">
					<summary class="quiet">
						Where the typical range comes from
						{#if data.reference.kind === 'decision'}— a clinical target, not the spread of healthy
							people{:else if data.reference.kind === 'mixed'}— a population range at some ages, a
							clinical target at others{/if}
					</summary>
					{#if data.reference.note}<p class="quiet">{data.reference.note}</p>{/if}
					<ul class="quiet">
						{#each data.reference.sources as source (source)}
							<li>
								{#if source.startsWith('http')}<a href={source} rel="noreferrer" target="_blank"
										>{source}</a
									>{:else}{source}{/if}
							</li>
						{/each}
					</ul>
				</details>
			{/if}
			{#if otherNames.length}
				<details class="basis">
					<summary class="quiet">Also printed as ({otherNames.length})</summary>
					<p class="quiet">{otherNames.join(' · ')}</p>
				</details>
			{/if}
			{#if a.loinc}<p class="quiet">LOINC <span class="mono">{a.loinc}</span></p>{/if}
		</section>
	</div>
</div>

<style>
	.section {
		margin-top: var(--space-8);
	}
	.card {
		display: grid;
		gap: var(--space-5);
	}
	.empty {
		margin: var(--space-8) 0 0;
		color: var(--fg3);
		font-size: var(--text-md);
		max-width: 70ch;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3) var(--space-5);
		margin: 0;
		font-size: var(--text-sm);
		color: var(--fg3);
	}
	.key {
		display: inline-block;
		width: 12px;
		height: 12px;
	}
	.key.band {
		background: var(--green-wash);
		border: 1px dashed color-mix(in srgb, var(--green) 45%, transparent);
	}
	.key.band.typical {
		background: color-mix(in srgb, var(--fg3) 12%, transparent);
		border-color: color-mix(in srgb, var(--fg3) 45%, transparent);
	}
	.key.dot {
		border-radius: var(--radius-pill);
		background: var(--series-health);
	}
	.key.dot.flagged {
		background: var(--red);
	}
	.key.marker {
		width: 2px;
		background: var(--orange);
	}
	.key.limit {
		height: 0;
		border-top: 1px dashed color-mix(in srgb, var(--red) 70%, transparent);
	}
	.critical-note {
		margin: 0;
		font-size: var(--text-sm);
		color: color-mix(in srgb, var(--red) 70%, var(--fg));
	}
	/* Below the chart: what to read on the left, what it relates to on the right. */
	.split {
		display: grid;
		gap: var(--space-8);
		margin-top: var(--space-8);
		align-items: start;
	}
	@media (min-width: 1180px) {
		.split {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		}
	}
	.column {
		display: grid;
		gap: var(--space-8);
		min-width: 0;
	}
	.effects {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-2);
		font-size: var(--text-sm);
	}
	.partners {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.partners > li {
		border-top: 1px solid var(--bd);
	}
	.partners > li:first-child {
		border-top: none;
	}
	.partners summary {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-3) 0;
		list-style: none;
		cursor: pointer;
	}
	.partners summary::-webkit-details-marker {
		display: none;
	}
	.partner {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0 var(--space-3);
	}
	.partner .name {
		font-weight: 500;
	}
	.why a {
		color: var(--blue);
		white-space: nowrap;
	}
	.latest {
		font-size: var(--text-sm);
		white-space: nowrap;
	}
	.chevron {
		display: inline-flex;
		color: var(--fg3);
		transition: transform 0.15s ease;
	}
	details[open] > summary .chevron {
		transform: rotate(180deg);
	}
	.why {
		margin: 0 0 var(--space-3);
		font-size: var(--text-sm);
		color: var(--fg3);
		max-width: 72ch;
	}
	.about {
		gap: var(--space-3);
	}
	.about p {
		margin: 0;
	}
	.more {
		justify-self: start;
		background: none;
		border: none;
		padding: 0;
		color: var(--blue);
		font: inherit;
		font-size: var(--text-sm);
		cursor: pointer;
	}
	.readings {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.reading {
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
	.readings li:first-child .reading {
		border-top: none;
	}
	a.reading:hover .value {
		color: var(--blue);
	}
	.date {
		min-width: 90px;
	}
	.value {
		min-width: 120px;
		font-variant-numeric: tabular-nums;
	}
	.range {
		min-width: 90px;
	}
	.lab {
		flex: 1;
		text-align: right;
	}
	.basis {
		max-width: 80ch;
	}
	.basis summary {
		cursor: pointer;
	}
	.basis p,
	.basis ul {
		margin: var(--space-3) 0 0;
	}
	.basis a {
		color: inherit;
	}
	/* A source can be one long URL; it breaks rather than widening the page. */
	.basis li,
	.basis p {
		overflow-wrap: anywhere;
	}
	.quiet {
		color: var(--fg3);
		font-size: var(--text-sm);
	}
</style>
