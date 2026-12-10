<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	//
	// One report, checked against its paper before anything is charted.
	//
	// The source sits beside the rows so every figure can be read off the page
	// it came from. Every edit previews its conversion and flag here, with the
	// same code the server files with — and the server recomputes all of it on
	// save, so the preview is a courtesy, never the record.
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import ScreenHeader from '#lib/components/ScreenHeader.svelte';
	import ControlRow from '#lib/components/ControlRow.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import Pill from '#lib/components/Pill.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Field from '#lib/components/Field.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ActionError from '#lib/components/ActionError.svelte';
	import type { Column } from '#lib/components/data-table.ts';
	import { analyteRegistry, CATEGORY_ORDER, type HealthAnalyte } from '#lib/health/analytes.ts';
	import { ANALYTE_CATEGORIES } from '#lib/health/catalogue.ts';
	import { buildIndex, searchAnalytes } from '#lib/health/names.ts';
	import { parseRange, readValue } from '#lib/health/parse.ts';
	import { resolveRow } from '#lib/health/canonical.ts';
	import {
		FLAG_PILL,
		REPORT_STATUS,
		matchNotesFor,
		printedRange,
		printedValue
	} from '#lib/health/view.ts';
	import { documentFileHref, fileKindForExt } from '#lib/ui/file-viewer.ts';

	let { data, form } = $props();

	const report = $derived(data.report);
	const locked = $derived(report.status === 'confirmed');
	const registry = $derived(analyteRegistry(data.customs));
	const index = $derived(buildIndex([...registry.values()]));

	/** The analytes for the picker, by category, in catalogue order. */
	const pickerGroups = $derived(
		CATEGORY_ORDER.map((category) => ({
			category,
			analytes: [...registry.values()].filter((a) => a.category === category)
		})).filter((group) => group.analytes.length > 0)
	);

	interface EditRow {
		key: string;
		id: string | null;
		included: boolean;
		analyteKey: string;
		rawName: string;
		line: string;
		value: string;
		unit: string;
		range: string;
		/** What the reader wrote about the match, and the test it was about. */
		stored: string[];
		readAs: string;
	}

	let fresh = 0;
	function fromReport(): EditRow[] {
		return report.rows.map((row) => ({
			key: row.id,
			id: row.id,
			included: row.included,
			analyteKey: row.analyteKey ?? '',
			rawName: row.rawName,
			line: row.line,
			value: row.rawValue,
			unit: row.unit ?? '',
			range: row.rawRange ?? '',
			stored: row.warnings,
			readAs: row.analyteKey ?? ''
		}));
	}

	// Copied, not derived: these are the person's edits until they are saved.
	let rows = $state<EditRow[]>(fromReport());
	let removed = $state<string[]>([]);
	// svelte-ignore state_referenced_locally
	let collectedOn = $state(report.collectedOn ?? '');
	// svelte-ignore state_referenced_locally
	let labName = $state(report.labName);
	// svelte-ignore state_referenced_locally
	let note = $state(report.note);
	let showUnmatched = $state(true);
	let addingAnalyteFor = $state<number | null>(null);

	/** Back to what the server holds — after a save, new rows have ids now. */
	function reset() {
		rows = fromReport();
		removed = [];
		collectedOn = report.collectedOn ?? '';
		labName = report.labName;
		note = report.note;
	}

	// A read-again, a reopen or a save changes the rows underneath; follow them.
	// The rows themselves are the signal: a read-again within one request goes
	// draft → reading → draft, so the status alone can look unchanged while every
	// row was replaced.
	const serverRows = $derived(`${report.status}|${report.rows.map((row) => row.id).join(',')}`);
	// svelte-ignore state_referenced_locally
	let seenRows = $state(serverRows);
	$effect(() => {
		if (serverRows !== seenRows) {
			seenRows = serverRows;
			reset();
		}
	});

	/** A new household test came back: put it on the row that asked, found by its key. */
	function placeNewAnalyte(rowKey: string | undefined, created: unknown) {
		const row = rows.find((r) => r.key === rowKey);
		if (row && typeof created === 'string' && registry.has(created)) {
			row.analyteKey = created;
			row.included = true;
		}
		addingAnalyteFor = null;
	}

	// Still being read by OCR: look again until it has been.
	$effect(() => {
		if (report.status !== 'reading') return;
		const timer = setInterval(() => void refreshAll(), 4000);
		return () => clearInterval(timer);
	});

	function preview(row: EditRow) {
		const analyte: HealthAnalyte | null = row.analyteKey
			? (registry.get(row.analyteKey) ?? null)
			: null;
		const value = readValue(row.value);
		const range = row.range.trim() ? parseRange(row.range) : null;
		const resolved = resolveRow(
			{
				...value,
				unit: row.unit.trim() || null,
				rangeLow: range?.low ?? null,
				rangeHigh: range?.high ?? null,
				printedFlag: null
			},
			analyte,
			data.subject
		);
		const warnings = [
			...matchNotesFor(row.stored, row.analyteKey === row.readAs),
			...resolved.warnings
		];
		if (row.range.trim() && !range) warnings.push('Range not understood.');
		return { analyte, resolved, warnings };
	}

	const previews = $derived(rows.map(preview));
	const matched = $derived(rows.filter((row) => row.included && row.analyteKey).length);
	const charted = $derived(
		previews.filter((p, i) => rows[i].included && p.analyte && p.resolved.canonicalValue !== null)
			.length
	);
	const visibleRows = $derived(
		rows
			.map((row, i) => ({ row, i }))
			.filter(({ row }) => showUnmatched || row.included || row.analyteKey)
	);
	const hiddenCount = $derived(rows.length - visibleRows.length);

	const payload = $derived(
		JSON.stringify({
			collectedOn,
			labName,
			note,
			removed,
			rows: rows.map(({ id, included, analyteKey, rawName, value, unit, range }) => ({
				id,
				included,
				analyteKey: analyteKey || null,
				rawName,
				value,
				unit,
				range
			}))
		})
	);

	function addRow() {
		rows.push({
			key: `new-${fresh++}`,
			id: null,
			included: true,
			analyteKey: '',
			rawName: '',
			line: '',
			value: '',
			unit: '',
			range: '',
			stored: [],
			readAs: ''
		});
	}

	function removeRow(i: number) {
		const row = rows[i];
		if (row.id) removed.push(row.id);
		rows.splice(i, 1);
	}

	function pick(i: number, key: string) {
		rows[i].analyteKey = key;
		if (key) {
			rows[i].included = true;
			// A row typed in by hand takes the test's own unit until told otherwise.
			if (!rows[i].unit && !rows[i].id) rows[i].unit = registry.get(key)?.canonicalUnit ?? '';
		}
	}

	const COLUMNS: Column[] = [
		{ key: 'use', label: '', width: '34px' },
		{ key: 'test', label: 'Test', width: 'minmax(0, 2.2fr)' },
		{ key: 'value', label: 'Value', width: '96px' },
		{ key: 'unit', label: 'Unit', width: '96px' },
		{ key: 'range', label: 'Printed range', width: '112px' },
		{ key: 'result', label: 'Charted as', width: 'minmax(0, 1.4fr)' },
		{ key: 'x', label: '', width: '34px' }
	];

	const fileKind = $derived(report.document ? fileKindForExt(report.document.ext) : null);
	const sourceHref = $derived(report.document ? documentFileHref(report.document.id) : null);
	let busy = $state(false);

	const submit = () => {
		busy = true;
		return async ({
			update,
			result
		}: {
			update: (o?: { reset?: boolean }) => Promise<void>;
			result: { type: string };
		}) => {
			await update({ reset: false });
			busy = false;
			if (result.type === 'success') reset();
		};
	};
</script>

<ScreenHeader
	title={report.labName || 'Lab report'}
	caption="{report.personName} · {report.collectedOn ??
		'no date yet'} · check each value against the paper, then confirm."
/>

<ControlRow>
	{#snippet left()}
		<a class="btn" href="/health/labs"><Icon name="chevronLeft" size={15} /> Lab results</a>
		<Pill hue={REPORT_STATUS[report.status].hue}>{REPORT_STATUS[report.status].label}</Pill>
		{#if report.source === 'ocr'}
			<span class="quiet">
				read by OCR{report.confidence !== null
					? ` · ${Math.round(report.confidence * (report.confidence <= 1 ? 100 : 1))}% sure`
					: ''} — check figures closely
			</span>
		{:else if report.source === 'text_layer'}
			<span class="quiet">read from the PDF's text</span>
		{/if}
	{/snippet}
	{#snippet right()}
		{#if locked}
			<form method="POST" action="?/reopen" use:enhance>
				<button class="btn" type="submit"><Icon name="pencil" size={15} /> Reopen to edit</button>
			</form>
		{:else if report.document}
			<form
				method="POST"
				action="?/reread"
				use:enhance={({ cancel }) => {
					if (!confirm('Read the file again from scratch? Edits on this page are discarded.')) {
						cancel();
					}
				}}
			>
				<button class="btn" type="submit"><Icon name="rotate" size={15} /> Read again</button>
			</form>
		{/if}
		<form
			method="POST"
			action="?/remove"
			use:enhance={({ cancel }) => {
				if (!confirm('Remove this report and its values? The file stays in Documents.')) cancel();
			}}
		>
			<button class="btn" type="submit">Remove</button>
		</form>
	{/snippet}
</ControlRow>

<ActionError message={form?.on !== 'analyte' ? (form?.message ?? null) : null} />

<div class="layout" class:no-source={!report.document}>
	{#if report.document && sourceHref}
		<aside class="source card" aria-label="The report as filed">
			{#if fileKind === 'pdf'}
				<iframe src="{sourceHref}#view=FitH" title="The report as filed"></iframe>
			{:else if fileKind === 'image'}
				<img src={sourceHref} alt="The report as filed" />
			{:else}
				<p class="quiet">
					This file cannot be shown here. <a href={sourceHref}>Open it</a>.
				</p>
			{/if}
			<a class="open" href={sourceHref} target="_blank" rel="noopener">Open in a new tab ↗</a>
		</aside>
	{/if}

	<div class="work">
		{#if report.status === 'reading'}
			<div class="card notice">
				<p>
					<strong>Reading the report.</strong> A photograph or scan is read by OCR in the background;
					this page fills in by itself when it is done, usually within a minute or two.
				</p>
			</div>
		{:else if report.status === 'failed'}
			<div class="card notice bad">
				<p>
					<strong>No results could be read from this file.</strong> A sharper photograph often helps —
					or add the values by hand below.
				</p>
			</div>
		{/if}

		<form
			method="POST"
			action="?/save"
			class="card head-form"
			use:enhance={submit}
			id="review-form"
		>
			<input type="hidden" name="payload" value={payload} />
			<div class="fields">
				<Field label="Sample taken">
					<input type="date" bind:value={collectedOn} disabled={locked} required />
				</Field>
				<Field label="Laboratory">
					<input bind:value={labName} disabled={locked} placeholder="As printed on the report" />
				</Field>
			</div>
			<Field label="Note">
				<input bind:value={note} disabled={locked} placeholder="Fasting, after an illness…" />
			</Field>
			{#if !data.hasSex}
				<p class="quiet">
					No sex is recorded on the profile, so where a report prints no range the widest typical
					range is used.
				</p>
			{/if}
		</form>

		<div class="table-head">
			<span class="quiet mono">
				{matched} matched · {charted} will be charted · {rows.length} lines
			</span>
			{#if hiddenCount > 0 || !showUnmatched}
				<label class="toggle">
					<input type="checkbox" bind:checked={showUnmatched} />
					Show lines that are not results
				</label>
			{/if}
		</div>

		<DataTable
			columns={COLUMNS}
			groups={[{ key: 'rows', open: true, rows: visibleRows }]}
			flat
			hue="--purple"
			label="Values read from the report"
			rowKey={(r) => r.row.key}
			rowClass={(r) => (r.row.included ? undefined : 'off')}
		>
			{#snippet row({ row, i }, visible)}
				{@const p = previews[i]}
				<span class="cell">
					<input
						type="checkbox"
						bind:checked={rows[i].included}
						disabled={locked}
						aria-label="Chart this value"
					/>
				</span>
				<span class="cell test">
					{#if row.rawName}
						<span class="raw" title={row.line}>{row.rawName}</span>
					{:else if !locked}
						<input
							class="raw-input"
							bind:value={rows[i].rawName}
							placeholder="Name as printed"
							aria-label="Name as printed"
						/>
					{/if}
					<select
						value={row.analyteKey}
						onchange={(e) => pick(i, e.currentTarget.value)}
						disabled={locked}
						aria-label="Which test this is"
					>
						<option value="">— not a test —</option>
						{#each pickerGroups as group (group.category)}
							<optgroup label={ANALYTE_CATEGORIES[group.category]}>
								{#each group.analytes as a (a.key)}
									<option value={a.key}>{a.names.en}</option>
								{/each}
							</optgroup>
						{/each}
					</select>
					{#if !row.analyteKey && !locked && row.rawName}
						{@const guesses = searchAnalytes(row.rawName, index, 3)}
						<span class="guesses">
							{#each guesses as key (key)}
								<button type="button" class="guess" onclick={() => pick(i, key)}>
									{registry.get(key)?.names.en}?
								</button>
							{/each}
							<button type="button" class="guess" onclick={() => (addingAnalyteFor = i)}>
								+ new test
							</button>
						</span>
					{/if}
				</span>
				<span class="cell">
					<input
						class="mono"
						bind:value={rows[i].value}
						disabled={locked}
						aria-label="Value"
						inputmode="decimal"
					/>
				</span>
				<span class="cell">
					<input class="mono" bind:value={rows[i].unit} disabled={locked} aria-label="Unit" />
				</span>
				{#if visible.has('range')}
					<span class="cell">
						<input class="mono" bind:value={rows[i].range} disabled={locked} aria-label="Range" />
					</span>
				{/if}
				<span class="cell result">
					{#if p.analyte && p.resolved.canonicalValue !== null}
						<span class="mono">
							{printedValue(
								p.resolved.canonicalValue,
								p.analyte.decimals,
								readValue(row.value).comparator
							)}
							<span class="quiet">{p.analyte.canonicalUnit}</span>
						</span>
						{#if p.resolved.flag}
							<Pill hue={FLAG_PILL[p.resolved.flag].hue}>{FLAG_PILL[p.resolved.flag].label}</Pill>
						{/if}
						<span class="mono quiet small">
							{printedRange(p.resolved.canonicalLow, p.resolved.canonicalHigh, p.analyte.decimals)}
							{p.resolved.rangeSource === 'typical' ? '· typical' : ''}
						</span>
					{:else if p.analyte && readValue(row.value).valueText}
						<span>{readValue(row.value).valueText}</span>
					{:else if !row.analyteKey}
						<span class="quiet small">not charted</span>
					{/if}
					{#each p.warnings as warning (warning)}
						<span class="warning">{warning}</span>
					{/each}
				</span>
				<span class="cell">
					{#if !locked}
						<button
							type="button"
							class="icon-btn"
							onclick={() => removeRow(i)}
							aria-label="Remove this line"
						>
							<Icon name="close" size={14} />
						</button>
					{/if}
				</span>
			{/snippet}
			{#snippet empty()}
				<p class="quiet pad">No values yet.</p>
			{/snippet}
		</DataTable>

		{#if !locked}
			<div class="actions">
				<button class="btn" type="button" onclick={addRow}>
					<Icon name="plus" size={15} /> Add a value
				</button>
				<span class="spacer"></span>
				<button class="btn" type="submit" form="review-form" disabled={busy}>Save draft</button>
				<button
					class="btn btn-primary"
					type="submit"
					form="review-form"
					formaction="?/confirm"
					disabled={busy || !collectedOn || charted === 0}
				>
					<Icon name="check" size={15} /> Confirm {charted} values
				</button>
			</div>
		{/if}
	</div>
</div>

{#if addingAnalyteFor !== null}
	<Modal title="A test the catalogue does not know" onclose={() => (addingAnalyteFor = null)}>
		<form
			class="dialog"
			method="POST"
			action="?/newAnalyte"
			use:enhance={() => {
				const rowKey = addingAnalyteFor === null ? undefined : rows[addingAnalyteFor]?.key;
				return async ({ result, update }) => {
					await update({ reset: false });
					if (result.type === 'success') placeNewAnalyte(rowKey, result.data?.created);
				};
			}}
		>
			<ActionError message={form?.on === 'analyte' ? (form?.message ?? null) : null} />
			<input type="hidden" name="rowIndex" value={addingAnalyteFor} />
			<Field label="Name">
				<input name="name" value={rows[addingAnalyteFor]?.rawName ?? ''} required />
			</Field>
			<div class="fields">
				<Field label="Unit to keep it in">
					<input
						name="unit"
						value={rows[addingAnalyteFor]?.unit ?? ''}
						placeholder="µmol/l"
						required
					/>
				</Field>
				<Field label="Decimals">
					<input name="decimals" type="number" min="0" max="4" value="1" />
				</Field>
			</div>
			<Field label="Group">
				<select name="category" value="other">
					{#each CATEGORY_ORDER as category (category)}
						<option value={category}>{ANALYTE_CATEGORIES[category]}</option>
					{/each}
				</select>
			</Field>
			<p class="quiet">
				Values in another unit of the same kind — mg/l against µg/l — are converted to this one. The
				household's own tests carry no typical range; the range printed on each report is used.
			</p>
			<div class="dialog-actions">
				<button class="btn" type="button" onclick={() => (addingAnalyteFor = null)}>Cancel</button>
				<button class="btn btn-primary" type="submit">Add the test</button>
			</div>
		</form>
	</Modal>
{/if}

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(320px, 0.9fr) minmax(0, 1.6fr);
		gap: var(--space-8);
		align-items: start;
		margin-top: var(--space-6);
	}
	.layout.no-source {
		grid-template-columns: minmax(0, 1fr);
	}
	.source {
		position: sticky;
		top: var(--space-6);
		display: grid;
		gap: var(--space-4);
		padding: var(--space-4);
	}
	.source iframe,
	.source img {
		width: 100%;
		height: min(78vh, 1000px);
		border: 0;
		border-radius: var(--radius-md);
		background: var(--bg2);
		object-fit: contain;
	}
	.open {
		font-size: var(--text-sm);
		color: var(--fg3);
	}
	.work {
		display: grid;
		gap: var(--space-6);
		min-width: 0;
	}
	.notice p {
		margin: 0;
		font-size: var(--text-md);
	}
	.notice {
		border-color: color-mix(in srgb, var(--blue) 45%, transparent);
	}
	.notice.bad {
		border-color: color-mix(in srgb, var(--red) 45%, transparent);
	}
	.head-form {
		display: grid;
		gap: var(--space-5);
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: var(--space-5);
	}
	.table-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-4);
	}
	.toggle {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
		font-size: var(--text-sm);
		color: var(--fg2);
	}
	.cell {
		display: flex;
		align-items: center;
		min-width: 0;
		padding: var(--space-2) 0;
	}
	.cell input:not([type='checkbox']),
	.cell select {
		width: 100%;
		min-width: 0;
	}
	.test {
		flex-direction: column;
		align-items: stretch;
		gap: var(--space-2);
	}
	.raw {
		font-size: var(--text-sm);
		color: var(--fg2);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.guesses {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	.guess {
		min-height: auto;
		padding: var(--space-1) var(--space-4);
		border: 1px dashed var(--bd2);
		border-radius: var(--radius-pill);
		background: none;
		color: var(--fg2);
		font-size: var(--text-xs);
		cursor: pointer;
	}
	.guess:hover {
		color: var(--fg1);
		border-color: var(--blue);
	}
	.result {
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		font-size: var(--text-md);
	}
	.small {
		font-size: var(--text-xs);
	}
	.warning {
		flex-basis: 100%;
		font-size: var(--text-xs);
		color: var(--yellow);
	}
	/* A line that will not be charted reads as quiet, in ink rather than opacity. */
	:global(.off) .raw,
	:global(.off) .cell input:not([type='checkbox']) {
		color: var(--fg3);
	}
	.quiet {
		color: var(--fg3);
		font-size: var(--text-sm);
	}
	.pad {
		padding: var(--space-6);
		margin: 0;
	}
	.actions {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		flex-wrap: wrap;
	}
	.spacer {
		flex: 1;
	}
	.dialog {
		display: grid;
		gap: var(--space-6);
		min-width: min(480px, 80vw);
	}
	.dialog-actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--space-4);
	}
	@media (max-width: 1100px) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}
		.source {
			position: static;
		}
		.source iframe,
		.source img {
			height: 60vh;
		}
	}
</style>
