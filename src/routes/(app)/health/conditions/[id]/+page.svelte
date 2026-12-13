<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import { enhance } from '$app/forms';
	import ScreenHeader from '#lib/components/ScreenHeader.svelte';
	import SummaryBand from '#lib/components/SummaryBand.svelte';
	import ControlRow from '#lib/components/ControlRow.svelte';
	import Eyebrow from '#lib/components/Eyebrow.svelte';
	import Pill from '#lib/components/Pill.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ActionError from '#lib/components/ActionError.svelte';
	import DocumentsCard from '#lib/components/DocumentsCard.svelte';
	import ConditionDialog from '#lib/health/ConditionDialog.svelte';
	import ImageViewer from '#lib/health/ImageViewer.svelte';
	import TrendChart from '#lib/health/TrendChart.svelte';
	import type { Tile } from '#lib/components/tiles.ts';
	import type { TrendMarker, TrendSpan } from '#lib/health/trend.ts';
	import { ANALYTE_CATEGORIES } from '#lib/health/catalogue.ts';
	import {
		CONDITION_STATUS,
		FLAG_PILL,
		MODALITY,
		VISIT_KIND,
		printedValue
	} from '#lib/health/view.ts';
	import type { SubmitFunction } from '$app/forms';

	let { data } = $props();

	const c = $derived(data.condition);
	type Study = (typeof data.studies)[number];

	let editing = $state(false);
	let choosing = $state<'tests' | 'studies' | null>(null);
	let viewing = $state<{ study: Study; at: number } | null>(null);
	let message = $state<string | null>(null);
	let find = $state('');

	const span = $derived<TrendSpan | null>(c.onsetOn ? { from: c.onsetOn, to: c.resolvedOn } : null);
	// The medicines for this condition, marked where each began and ended.
	const markers = $derived<TrendMarker[]>(
		data.medications.flatMap((m) => [
			...(m.startedOn ? [{ on: m.startedOn, label: m.name, kind: 'start' as const }] : []),
			...(m.stoppedOn ? [{ on: m.stoppedOn, label: m.name, kind: 'stop' as const }] : [])
		])
	);

	const pictures = $derived(data.studies.reduce((sum, s) => sum + s.images.length, 0));
	const readings = $derived(
		data.tests.reduce((sum, t) => sum + t.series.length + t.words.length, 0)
	);
	const tiles = $derived<Tile[]>([
		{
			label: 'Status',
			value: CONDITION_STATUS[c.status].label,
			note: c.onsetOn
				? `${c.onsetOn} → ${c.resolvedOn ?? 'now'}`
				: c.resolvedOn
					? `resolved ${c.resolvedOn}`
					: 'no dates recorded',
			wash: 'teal'
		},
		{
			label: 'Tests followed',
			value: String(data.tests.length),
			note: data.tests.length
				? `${readings} ${readings === 1 ? 'result' : 'results'}`
				: 'none chosen yet'
		},
		{
			label: 'Imaging',
			value: String(data.studies.length),
			note: `${pictures} ${pictures === 1 ? 'picture' : 'pictures'}`
		},
		{
			label: 'Visits',
			value: String(data.visits.length),
			note: data.visits[0] ? `last ${data.visits[0].visitedOn}` : 'none linked'
		}
	]);

	/** The newest result of a test, whether a figure or a word. */
	function latestOf(t: (typeof data.tests)[number]) {
		const figure = t.series.at(-1);
		const word = t.words.at(-1);
		if (figure && (!word || figure.collectedOn >= word.collectedOn)) {
			return {
				on: figure.collectedOn,
				text: printedValue(figure.value, t.decimals, figure.comparator),
				unit: t.unit,
				flag: figure.flag
			};
		}
		return word ? { on: word.collectedOn, text: word.text, unit: '', flag: word.flag } : null;
	}

	const chosen = $derived(new Set(c.analyteKeys));
	const needle = $derived(find.trim().toLocaleLowerCase());
	const shown = (name: string) => !needle || name.toLocaleLowerCase().includes(needle);
	const groups = $derived(
		Object.entries(Object.groupBy(data.choices, (choice) => choice.category)).map(
			([category, rows]) => ({ category: category as keyof typeof ANALYTE_CATEGORIES, rows: rows! })
		)
	);

	const closeOnSave: SubmitFunction =
		() =>
		async ({ update, result }) => {
			await update({ reset: false });
			if (result.type === 'success') {
				choosing = null;
				message = null;
				find = '';
			} else if (result.type === 'failure') {
				message = String(result.data?.message ?? 'Not saved.');
			}
		};
</script>

<ScreenHeader
	title={c.name}
	caption={c.code
		? `ICD-10 ${c.code}. The results, pictures, medicines and paperwork that go with it.`
		: 'The results, pictures, medicines and paperwork that go with it.'}
/>

<SummaryBand {tiles} />

<ControlRow>
	{#snippet left()}
		<a class="btn" href="/health/conditions"><Icon name="chevronLeft" size={15} /> Conditions</a>
	{/snippet}
	{#snippet right()}
		<button class="btn" type="button" onclick={() => (editing = true)}>
			<Icon name="pencil" size={15} /> Edit
		</button>
	{/snippet}
</ControlRow>

{#if c.notes}<p class="notes">{c.notes}</p>{/if}

<section class="section">
	<Eyebrow
		icon="flask"
		hue="--purple"
		label="Lab tests"
		caption={span ? 'Shaded: while it lasted' : undefined}
	>
		{#snippet right()}
			<button class="btn" type="button" onclick={() => (choosing = 'tests')}>
				<Icon name="plus" size={15} /> Choose tests
			</button>
		{/snippet}
	</Eyebrow>
	{#if data.tests.length === 0}
		<p class="empty">
			No tests chosen. Choose the ones that follow this condition, such as its antibodies or CRP,
			and each shows here over time, new reports included.
		</p>
	{:else}
		<div class="tests">
			{#each data.tests as t (t.key)}
				{@const latest = latestOf(t)}
				<article class="card test">
					<header>
						<a class="name" href="/health/labs/analytes/{t.key}">{t.name}</a>
						{#if latest}
							<span class="mono value">{latest.text} {latest.unit}</span>
							{#if latest.flag && latest.flag !== 'normal'}
								<Pill hue={FLAG_PILL[latest.flag].hue}>{FLAG_PILL[latest.flag].label}</Pill>
							{/if}
							<span class="mono quiet">{latest.on}</span>
						{/if}
					</header>
					{#if t.series.length}
						<TrendChart
							points={t.series.map((p) => ({
								on: p.collectedOn,
								value: p.value,
								low: p.low,
								high: p.high,
								flagged: p.flag === 'low' || p.flag === 'high' || p.flag === 'abnormal',
								bound: p.comparator !== null,
								typical: p.rangeSource === 'typical'
							}))}
							{markers}
							{span}
							unit={t.unit}
							decimals={t.decimals}
							height={200}
							title="{t.name}, {t.series.length} readings"
						/>
					{/if}
					{#if t.words.length}
						<ul class="words">
							{#each [...t.words].reverse() as w (w.reportId)}
								<li>
									<span class="mono quiet">{w.collectedOn}</span>
									<span>{w.text}</span>
									{#if w.flag && w.flag !== 'normal'}
										<Pill hue={FLAG_PILL[w.flag].hue}>{FLAG_PILL[w.flag].label}</Pill>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
					{#if !latest}<p class="quiet">No confirmed results yet.</p>{/if}
				</article>
			{/each}
		</div>
	{/if}
</section>

<section class="section">
	<Eyebrow icon="image" hue="--indigo" label="Imaging">
		{#snippet right()}
			<button class="btn" type="button" onclick={() => (choosing = 'studies')}>
				<Icon name="plus" size={15} /> Choose studies
			</button>
		{/snippet}
	</Eyebrow>
	{#if data.studies.length === 0}
		<p class="empty">
			No imaging linked. Choose a study from
			<a href="/health/imaging">Imaging</a>, or add one there first.
		</p>
	{:else}
		<div class="studies">
			{#each data.studies as s (s.id)}
				<article class="card study">
					<header>
						<span class="name">{s.title}</span>
						<Pill hue="purple">{MODALITY[s.modality]}</Pill>
						<span class="mono quiet">{s.takenOn ?? 'no date'}</span>
					</header>
					{#if s.images.length}
						<div class="thumbs">
							{#each s.images as image, i (image.id)}
								<button
									type="button"
									class="thumb"
									onclick={() => (viewing = { study: s, at: i })}
									aria-label="View {image.caption || image.originalName}"
								>
									<img src="/files/{image.viewName}" alt="" loading="lazy" />
								</button>
							{/each}
						</div>
					{/if}
					{#if s.findings}<p class="findings">{s.findings}</p>{/if}
				</article>
			{/each}
		</div>
	{/if}
</section>

<div class="pair">
	<section class="section card">
		<Eyebrow icon="pill" hue="--green" label="Medicines" />
		{#if data.medications.length === 0}
			<p class="quiet">
				None. A medicine names its condition in <a href="/health/medications">Medicines</a>.
			</p>
		{:else}
			<ul class="lines">
				{#each data.medications as m (m.id)}
					<li>
						<a href="/health/medications">{m.name}</a>
						{#if m.dose}<span class="quiet">{m.dose}</span>{/if}
						<span class="mono quiet">
							{m.startedOn ?? '?'} → {m.stoppedOn ?? 'now'}
						</span>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="section card">
		<Eyebrow icon="stethoscope" hue="--blue" label="Visits" />
		{#if data.visits.length === 0}
			<p class="quiet">
				None. A visit names its condition in <a href="/health/visits">Visits</a>.
			</p>
		{:else}
			<ul class="lines">
				{#each data.visits as v (v.id)}
					<li>
						<span class="mono quiet">{v.visitedOn}</span>
						<a href="/health/visits">{v.who || VISIT_KIND[v.kind]}</a>
						{#if v.reason}<span class="quiet">{v.reason}</span>{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<section class="section">
	<DocumentsCard
		documents={data.paper.documents}
		target={{ id: c.id, kind: 'health_condition', label: c.name }}
		emptyText="Nothing filed yet — the diagnosis letter and specialist reports belong here."
		addHref={data.paper.addHref}
		attach={{ action: 'attachDocument', candidates: data.paper.candidates }}
		detachAction="detachDocument"
	/>
</section>

{#if editing}
	<ConditionDialog
		condition={c}
		personId={data.healthPerson.id}
		onclose={() => (editing = false)}
	/>
{/if}

{#if choosing === 'tests'}
	<Modal title="Tests that follow {c.name}" onclose={() => (choosing = null)}>
		<form class="dialog" method="POST" action="?/tests" use:enhance={closeOnSave}>
			<ActionError {message} />
			<input type="hidden" name="personId" value={data.healthPerson.id} />
			<input type="hidden" name="id" value={c.id} />
			{#if data.choices.length === 0}
				<p class="quiet">
					No confirmed lab results for {data.healthPerson.name} yet. Once a report is confirmed in
					<a href="/health/labs">Lab results</a>, its tests can be chosen here.
				</p>
			{:else}
				<input type="search" bind:value={find} placeholder="Find a test" aria-label="Find a test" />
				<div class="choices">
					{#each groups as g (g.category)}
						<fieldset hidden={!g.rows.some((row) => shown(row.name))}>
							<legend class="eyebrow">{ANALYTE_CATEGORIES[g.category]}</legend>
							{#each g.rows as row (row.key)}
								<label class="choice" hidden={!shown(row.name)}>
									<input type="checkbox" name="key" value={row.key} checked={chosen.has(row.key)} />
									<span>{row.name}</span>
									<span class="mono quiet">
										{row.count
											? `${row.count} ${row.count === 1 ? 'result' : 'results'}, last ${row.lastOn}`
											: 'no results yet'}
									</span>
								</label>
							{/each}
						</fieldset>
					{/each}
				</div>
			{/if}
			<div class="actions">
				<span class="spacer"></span>
				<button class="btn" type="button" onclick={() => (choosing = null)}>Cancel</button>
				<button class="btn btn-primary" type="submit">Save</button>
			</div>
		</form>
	</Modal>
{/if}

{#if choosing === 'studies'}
	<Modal title="Imaging for {c.name}" onclose={() => (choosing = null)}>
		<form class="dialog" method="POST" action="?/studies" use:enhance={closeOnSave}>
			<ActionError {message} />
			<input type="hidden" name="personId" value={data.healthPerson.id} />
			<input type="hidden" name="id" value={c.id} />
			{#if data.allStudies.length === 0}
				<p class="quiet">
					No imaging for {data.healthPerson.name} yet. Add a study in
					<a href="/health/imaging">Imaging</a>, then choose it here.
				</p>
			{:else}
				<div class="choices">
					{#each data.allStudies as s (s.id)}
						<label class="choice">
							<input type="checkbox" name="studyId" value={s.id} checked={s.conditionId === c.id} />
							<span>{s.title}</span>
							<span class="mono quiet">
								{MODALITY[s.modality]} · {s.takenOn ?? 'no date'}{s.conditionId &&
								s.conditionId !== c.id
									? ` · now with ${s.conditionName}`
									: ''}
							</span>
						</label>
					{/each}
				</div>
				<p class="quiet">A study goes with one condition: choosing it here moves it.</p>
			{/if}
			<div class="actions">
				<span class="spacer"></span>
				<button class="btn" type="button" onclick={() => (choosing = null)}>Cancel</button>
				<button class="btn btn-primary" type="submit">Save</button>
			</div>
		</form>
	</Modal>
{/if}

{#if viewing}
	<ImageViewer
		images={viewing.study.images}
		start={viewing.at}
		title="{viewing.study.title}{viewing.study.takenOn ? ` · ${viewing.study.takenOn}` : ''}"
		onclose={() => (viewing = null)}
	/>
{/if}

<style>
	/* `minmax(0, 1fr)` and `min-width: 0` throughout: a grid track is
	   otherwise as wide as its longest unbreakable line, and runs off a phone. */
	.section {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		margin-top: var(--space-8);
		min-width: 0;
	}
	.notes {
		margin: var(--space-6) 0 0;
		overflow-wrap: anywhere;
		font-size: var(--text-md);
		color: var(--fg2);
		white-space: pre-line;
	}
	.tests {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr));
		gap: var(--space-6);
	}
	.studies {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-6);
	}
	/* `start`: a card of words beside one with a chart keeps its list at the top. */
	.test,
	.study {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: var(--space-5);
		min-width: 0;
	}
	header {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: var(--space-3) var(--space-5);
	}
	.name {
		font-size: var(--text-md);
		font-weight: 600;
		color: var(--fg1);
		margin-right: auto;
	}
	a.name {
		text-decoration: none;
	}
	a.name:hover {
		color: var(--blue);
	}
	.value {
		font-size: var(--text-md);
	}
	.words,
	.lines {
		display: grid;
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.words li,
	.lines li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-2) var(--space-5);
		font-size: var(--text-md);
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
		gap: var(--space-6);
	}
	.thumbs {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: var(--space-5);
	}
	.thumb {
		display: block;
		padding: 0;
		border: 1px solid var(--bd);
		border-radius: var(--radius-tile);
		overflow: hidden;
		aspect-ratio: 1;
		background: var(--viewer-scrim);
		cursor: zoom-in;
		min-height: auto;
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.findings {
		margin: 0;
		font-size: var(--text-md);
		color: var(--fg2);
		white-space: pre-line;
	}
	.quiet {
		color: var(--fg3);
		font-size: var(--text-sm);
	}
	p.quiet {
		margin: 0;
	}
	.empty {
		margin: 0;
		color: var(--fg3);
		font-size: var(--text-md);
	}
	.dialog {
		display: grid;
		gap: var(--space-6);
		min-width: min(540px, 80vw);
	}
	.choices {
		display: grid;
		gap: var(--space-6);
		max-height: min(60vh, 520px);
		overflow-y: auto;
	}
	fieldset {
		display: grid;
		gap: var(--space-3);
		margin: 0;
		padding: 0;
		border: none;
	}
	fieldset[hidden],
	.choice[hidden] {
		display: none;
	}
	legend {
		margin-bottom: var(--space-3);
		padding: 0;
	}
	.choice {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-2) var(--space-4);
		cursor: pointer;
	}
	.choice .quiet {
		margin-left: auto;
	}
	.actions {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.spacer {
		flex: 1;
	}
</style>
