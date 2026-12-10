<script module lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import Icon from './Icon.svelte';
	/**
	 * The grid every row in this table is built on. Header, summary, year rows,
	 * and the Salary screen's payslip rows all read `--row-cols`/`--row-min`
	 * off the table so none can drift out of line.
	 *
	 * Base and Bonus carry a MINIMUM rather than `minmax(0, 1fr)` — at a floor
	 * of zero they shrank to ~35px on a phone, narrower than "Bonus" itself.
	 */
	const YEAR = 96;
	const FLEX_MIN = 112;
	const GROSS = 190;
	const AVG = 140;
	const NET = 150;

	const COLUMNS = `${YEAR}px minmax(${FLEX_MIN}px, 1fr) minmax(${FLEX_MIN}px, 1fr) ${GROSS}px ${AVG}px ${NET}px`;

	/** Narrowest the grid may be before it scrolls: every column at its
	 *  minimum plus gaps and row padding, derived rather than hand-kept so it
	 *  can't drift from `COLUMNS`. 720px is the pre-minimum table width. */
	const MIN_WIDTH = `max(720px, calc(${YEAR + 2 * FLEX_MIN + GROSS + AVG + NET}px + 5 * var(--space-5) + 2 * var(--space-6)))`;
</script>

<script lang="ts">
	// Base and bonus are the breakdown, gross is their sum. Net and the monthly
	// average are context beside them, never summed in — net already came
	// after tax, so adding it to gross would double-count pay.
	import { compactMinor, displayCurrency, formatMinor } from '#lib/money.ts';
	import type { Snippet } from 'svelte';
	import ListPager from '#lib/components/ListPager.svelte';
	import PageSize, {
		DEFAULT_LIST_PAGE_SIZE,
		LIST_PAGE_SIZES
	} from '#lib/components/PageSize.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import type { Column, Group } from '#lib/components/data-table.ts';
	import { NO_EQUITY_NOW, type SerialisedEquityNow } from '#lib/salary-tiles.ts';

	interface SerialisedSalaryYear {
		year: number;
		age: number | null;
		grossAvgMinor: string | null;
		netAvgMinor: string | null;
		grossTotalMinor: string;
		baseTotalMinor: string;
		bonusTotalMinor: string;
		netTotalMinor: string;
		equityTotalMinor: string;
		equityOnPayslipMinor: string;
		equityUnvestedMinor: string;
		grossMonths: number;
		netMonths: number;
		netComplete: boolean;
		deltaPct: number | null;
		baseDeltaPct: number | null;
	}

	let {
		years,
		currency,
		openYear,
		onToggle,
		detail,
		equityNow = NO_EQUITY_NOW
	}: {
		years: SerialisedSalaryYear[];
		currency: string;
		openYear: number | null;
		onToggle: (year: number) => void;
		detail?: Snippet<[number]>;
		/** The grants as they stand today; the year rows carry vest-day value. */
		equityNow?: SerialisedEquityNow;
	} = $props();

	// What a sale today would fetch, and what is still coming. Kept out of every
	// total on this table: those are pay, and this is a holding that reprices
	// every morning.
	const heldNow = $derived(BigInt(equityNow.heldMinor));
	const pendingNow = $derived(BigInt(equityNow.pendingMinor));
	const equityPriced = $derived(equityNow.unpricedUnits === 0);
	const hasEquity = $derived(equityNow.heldUnits > 0 || equityNow.pendingUnits > 0);

	const symbol = $derived(displayCurrency(currency));

	/** Newest first: the year a person opens this screen for is the last one. */
	const ordered = $derived([...years].sort((a, b) => b.year - a.year));

	let size = $state<number>(DEFAULT_LIST_PAGE_SIZE);
	const pages = $derived(Math.max(1, Math.ceil(ordered.length / size)));
	let page = $state(0);
	$effect(() => {
		if (page > pages - 1) page = 0;
	});
	const rows = $derived(ordered.slice(page * size, page * size + size));
	const pageRange = $derived(
		rows.length === 0
			? ''
			: rows.length === 1
				? `${rows[0].year}`
				: `${rows.at(-1)!.year}–${rows[0].year}`
	);

	// Over every year, never the visible page: a bar whose scale changed as you
	// paged would mean something different on page two than on page one.
	const ceiling = $derived(
		years.reduce(
			(most, y) => (BigInt(y.grossTotalMinor) > most ? BigInt(y.grossTotalMinor) : most),
			0n
		)
	);

	const sum = (pick: (y: SerialisedSalaryYear) => string) =>
		years.reduce((total, y) => total + BigInt(pick(y)), 0n);

	const lifetime = $derived({
		base: sum((y) => y.baseTotalMinor),
		bonus: sum((y) => y.bonusTotalMinor),
		net: sum((y) => y.netTotalMinor),
		gross: sum((y) => y.grossTotalMinor),
		grossMonths: years.reduce((n, y) => n + y.grossMonths, 0),
		netMonths: years.reduce((n, y) => n + y.netMonths, 0),
		bonusYears: years.filter((y) => BigInt(y.bonusTotalMinor) > 0n).length
	});

	/** Lifetime monthly average, over the months that actually carry a gross. */
	const lifetimeAvg = $derived(
		lifetime.grossMonths === 0 ? null : lifetime.gross / BigInt(lifetime.grossMonths)
	);

	// The one table's columns. Base and bonus are the two flexible ones; a
	// phone keeps the year, the gross and the net, which is the sentence a year
	// is: what it came to, and what survived tax.
	const TABLE_COLUMNS = $derived<Column[]>([
		{ key: 'year', label: 'Year', width: `${YEAR}px` },
		{
			key: 'base',
			label: 'Base',
			align: 'end',
			width: `minmax(${FLEX_MIN}px, 1fr)`,
			hideBelow: 760
		},
		{
			key: 'bonus',
			label: 'Bonus',
			align: 'end',
			width: `minmax(${FLEX_MIN}px, 1fr)`,
			hideBelow: 900
		},
		{ key: 'gross', label: `Gross · ${symbol}`, align: 'end', width: `${GROSS}px` },
		{ key: 'avg', label: 'Avg month', align: 'end', width: `${AVG}px`, hideBelow: 900 },
		{ key: 'net', label: 'After tax · net', align: 'end', width: `${NET}px` }
	]);
	const byYear = $derived(new Map(rows.map((r) => [String(r.year), r])));
	// One pseudo-row per open year: the detail the screen renders under it is
	// a block of its own (the payslips), not cells on this grid.
	const tableGroups = $derived<Group<{ year: number }>[]>(
		rows.map((r) => ({
			key: String(r.year),
			open: openYear === r.year,
			rows: openYear === r.year ? [{ year: r.year }] : []
		}))
	);
</script>

<div class="matrix" style:--row-cols={COLUMNS} style:--row-min={MIN_WIDTH}>
	{#if ordered.length > LIST_PAGE_SIZES[0]}
		<div class="tools">
			<PageSize bind:size onchange={() => (page = 0)} label="years" />
		</div>
	{/if}

	<DataTable
		columns={TABLE_COLUMNS}
		groups={tableGroups}
		hue="--green"
		label="Salary by year"
		rowKey={(r) => String(r.year)}
		ontoggle={(key) => onToggle(Number(key))}
		rowLayout="block"
	>
		{#snippet summary(visible)}
			<span class="f-cell">
				<span class="f-label">All</span>
				<span class="c-sub">{years.length} {years.length === 1 ? 'year' : 'years'}</span>
				{#if hasEquity}
					<!-- Equity as it stands today, not as it was earned: held is what a
					     sale this morning would fetch, to vest is what has not arrived.
					     Beside the totals rather than in them — every other figure here
					     is pay that was received and will not change again. -->
					<!-- Terse: this cell is the width of a year. The tile above the
					     table is where "at today's close" is spelled out. -->
					<span
						class="c-sub equity"
						title="Equity at today's close, not counted in any total above"
					>
						{#if !equityPriced}
							{equityNow.heldUnits + equityNow.pendingUnits} units, unpriced
						{:else}
							{[
								equityNow.heldUnits > 0 ? `held ${compactMinor(heldNow, currency)}` : null,
								equityNow.pendingUnits > 0 ? `to vest ${compactMinor(pendingNow, currency)}` : null
							]
								.filter(Boolean)
								.join(' · ')}
						{/if}
					</span>
				{/if}
			</span>
			{#if visible.has('base')}
				<span class="f-cell right">
					<span class="mono">{compactMinor(lifetime.base, currency)}</span>
					<span class="c-sub">
						over {lifetime.grossMonths}
						{lifetime.grossMonths === 1 ? 'month' : 'months'}
					</span>
				</span>
			{/if}
			{#if visible.has('bonus')}
				<span class="f-cell right">
					<span class="mono">{compactMinor(lifetime.bonus, currency)}</span>
					<span class="c-sub">
						in {lifetime.bonusYears} of {years.length}
						{years.length === 1 ? 'year' : 'years'}
					</span>
				</span>
			{/if}
			<span class="f-cell right">
				<span class="display t-value">{formatMinor(lifetime.gross, currency)}</span>
				<span class="c-sub">every month recorded</span>
			</span>
			{#if visible.has('avg')}
				<span class="f-cell right">
					<span class="mono">
						{lifetimeAvg === null ? '·' : compactMinor(lifetimeAvg, currency)}
					</span>
					<span class="c-sub">
						over {lifetime.grossMonths}
						{lifetime.grossMonths === 1 ? 'month' : 'months'}
					</span>
				</span>
			{/if}
			<span class="f-cell right">
				<span class="mono">{compactMinor(lifetime.net, currency)}</span>
				<span class="c-sub">
					over {lifetime.netMonths}
					{lifetime.netMonths === 1 ? 'month' : 'months'}
				</span>
			</span>
		{/snippet}

		{#snippet head(group, visible)}
			{@const row = byYear.get(group.key)!}
			{@const gross = BigInt(row.grossTotalMinor)}
			{@const bonus = BigInt(row.bonusTotalMinor)}
			{@const equity = BigInt(row.equityTotalMinor)}
			{@const equityOnPayslip = BigInt(row.equityOnPayslipMinor)}
			{@const equityUnvested = BigInt(row.equityUnvestedMinor)}
			<span class="year mono">
				<span class="chevron" class:open={group.open} aria-hidden="true">
					<Icon name="chevronRight" size={12} />
				</span>
				{row.year}
			</span>

			{#if visible.has('base')}
				<span class="cell right">
					<span class="mono c-value">{compactMinor(BigInt(row.baseTotalMinor), currency)}</span>
					{#if row.baseDeltaPct !== null}
						<!-- Base against base: a one-off bonus moves the total up one year
						     and down the next, which reads as a raise then a pay cut. -->
						<span class="c-sub" class:up={row.baseDeltaPct > 0} class:down={row.baseDeltaPct < 0}>
							{row.baseDeltaPct > 0 ? '+' : ''}{row.baseDeltaPct}%
						</span>
					{:else}
						<span class="c-sub quiet">—</span>
					{/if}
				</span>
			{/if}

			{#if visible.has('bonus')}
				<span class="cell right">
					{#if bonus > 0n}
						<span class="mono c-value">{compactMinor(bonus, currency)}</span>
						<span class="c-sub">{Math.round((Number(bonus) / Number(gross)) * 100)}% of gross</span>
					{:else}
						<!-- Not a zero: the slips for this year did not itemise a bonus,
						     which is a different statement from stating there was none. -->
						<span class="absent">·</span>
						<span class="c-sub quiet">not itemised</span>
					{/if}
					{#if equity > 0n}
						<!-- Beside bonus, outside gross: the shares AWARDED this year,
						     whatever year they pay out in. Listed with the award because
						     that is what it is, and kept out of the bar's gross for the
						     same reason. What is still to vest is named apart from it —
						     that half is a quote at today's close, not a settled figure. -->
						<span class="c-sub equity">
							+ {compactMinor(equity, currency)} equity{equityUnvested > 0n
								? ` · ${compactMinor(equityUnvested, currency)} to vest`
								: ''}{equityOnPayslip > 0n
								? ` · ${compactMinor(equityOnPayslip, currency)} on slips`
								: ''}
						</span>
					{/if}
				</span>
			{/if}

			<!-- The one column where every row shares a currency, so bar-length comparison is honest. -->
			<span class="cell right gross">
				<span class="display t-value">{formatMinor(gross, currency)}</span>
				<span class="track">
					<span
						class="fill"
						style:width="{ceiling === 0n
							? 0
							: Math.max(2, (Number(gross) / Number(ceiling)) * 100)}%"
					></span>
				</span>
			</span>

			{#if visible.has('avg')}
				<span class="cell right">
					{#if row.grossAvgMinor !== null}
						<span class="mono c-value">
							{compactMinor(BigInt(row.grossAvgMinor), currency)}
						</span>
						{#if row.deltaPct !== null}
							<span class="c-sub" class:up={row.deltaPct > 0} class:down={row.deltaPct < 0}>
								{row.deltaPct > 0 ? '+' : ''}{row.deltaPct}%
							</span>
						{:else}
							<span class="c-sub quiet">first year</span>
						{/if}
					{:else}
						<span class="absent">·</span>
					{/if}
				</span>
			{/if}

			<span class="cell right">
				{#if row.netMonths > 0}
					<span class="mono c-value">{compactMinor(BigInt(row.netTotalMinor), currency)}</span>
					<!-- "3 of 12 months" rather than a warning triangle: an annual total
					     over three months is a partial year, not a collapse, and saying
					     which is more use than flagging that something is off. -->
					<span class="c-sub" class:partial={!row.netComplete}>
						{row.netComplete ? `over ${row.netMonths} months` : `${row.netMonths} of 12 months`}
					</span>
				{:else}
					<span class="absent">·</span>
					<span class="c-sub quiet">no credits filed</span>
				{/if}
			</span>
		{/snippet}

		{#snippet row(r)}
			{#if detail}{@render detail(r.year)}{/if}
		{/snippet}

		{#snippet foot()}
			<!-- Shown even when the current size fits everything, since hiding it
			     would leave no way back to a smaller page. -->
			{#if ordered.length > LIST_PAGE_SIZES[0]}
				<ListPager bind:page {pages} range={pageRange} />
			{/if}
		{/snippet}
	</DataTable>
</div>

<style>
	.matrix {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}
	.tools {
		display: flex;
		justify-content: flex-end;
	}
	.f-cell {
		display: flex;
		flex-direction: column;
		gap: 1px;
		font-size: var(--text-md);
		color: var(--fg2);
		min-width: 0;
	}
	.f-label {
		font-size: var(--text-lg);
		color: var(--fg1);
	}
	.f-cell.right {
		align-items: flex-end;
	}
	.year {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		font-size: var(--text-md);
		color: var(--fg1);
	}
	.chevron {
		/* One disclosure glyph product-wide: the stroke set's chevron, turned a
		   quarter when the group is open. */
		display: inline-flex;
		color: var(--fg3);
		transition: transform var(--dur) var(--ease);
	}
	.chevron.open {
		color: var(--green);
		transform: rotate(90deg);
	}
	.cell {
		display: flex;
		flex-direction: column;
		gap: 1px;
		min-width: 0;
	}
	.cell.right {
		align-items: flex-end;
		text-align: right;
	}
	.c-value {
		font-size: var(--text-md);
		color: var(--fg1);
	}
	.c-sub {
		font-size: var(--text-xs);
		color: var(--fg3);
	}
	.c-sub.equity {
		color: var(--purple);
	}
	.c-sub.up {
		color: var(--green);
	}
	.c-sub.down {
		color: var(--red);
	}
	/* Amber, not red: a part-year total is incomplete, not wrong. */
	.c-sub.partial {
		color: var(--yellow);
	}
	/* "Quiet" by wording, not by fading: at eleven pixels any opacity on
	   --fg3 drops it under AA on the light theme. */
	.c-sub.quiet {
		font-style: italic;
	}
	.absent {
		color: var(--fg3);
	}
	.t-value {
		font-size: var(--text-lg);
		color: var(--fg1);
	}
	.cell.gross {
		gap: var(--space-2);
	}
	.track {
		width: 100%;
		height: 3px;
		border-radius: var(--radius-xs);
		background: var(--bd2);
		margin-top: var(--space-1);
		overflow: hidden;
	}
	.fill {
		display: block;
		height: 100%;
		background: var(--series-health-soft);
	}
</style>
