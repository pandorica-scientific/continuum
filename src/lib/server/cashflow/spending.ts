// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * What each expense group cost, month by month, over the whole record.
 *
 * `groupMonthlySpending` in `#lib/briefing.ts` excludes `income`/`savings` by
 * NAME, which breaks once groups are household-owned rows. So the exclusion
 * happens here instead, by ROLE: only categories in an expense-role group
 * reach the map, and one the map does not hold is one the tally skips.
 */
import { db } from '#lib/server/db/index.ts';
import { category, transaction } from '#lib/server/db/schema/index.ts';
import { groupMonthlySpending } from '#lib/briefing.ts';
import { expenseGroups, loadCategoryGroups } from '#lib/server/categorize/groups.ts';
import { convertOrFace, loadRateTable, type RateTable } from '#lib/server/fx/table.ts';
import { loadSplits } from '#lib/server/splits/index.ts';
import { effectiveLines } from '#lib/transactions/lines.ts';
import { notOwnTransfer } from '#lib/server/transactions/transfers.ts';

/** One group's spending in one month, in minor units of the base currency. */
export interface GroupMonthSpend {
	groupKey: string;
	/** `YYYY-MM`. */
	month: string;
	spentMinor: bigint;
}

/**
 * @param options.rates A rate table the caller has already loaded. The Overview
 * loads one per request and hands it to every panel that needs it, and this
 * tally reading its own would be a second copy of the whole table for one load.
 */
export async function expenseSpendingByMonth(
	baseCurrency: string,
	options: { rates?: RateTable } = {}
): Promise<GroupMonthSpend[]> {
	const [txns, categories, groups, rates] = await Promise.all([
		db.select().from(transaction).where(notOwnTransfer()),
		db.select().from(category),
		loadCategoryGroups(),
		options.rates ?? loadRateTable()
	]);

	const expenseKeys = new Set(expenseGroups(groups).map((group) => group.key));
	const groupByCategory = new Map(
		categories.filter((c) => expenseKeys.has(c.groupKey)).map((c) => [c.id, c.groupKey] as const)
	);

	// Aggregated in JavaScript rather than in SQL because a transaction may be
	// split across categories, and `effectiveLines` is the only thing that knows
	// how the bank's fee comes off those lines.
	const splitsByTxn = await loadSplits(txns.map((t) => t.id));

	return groupMonthlySpending(
		txns.flatMap((t) => {
			// The value date where the bank printed one, so a payment that straddles
			// a month boundary lands in the month the money actually moved.
			const day = t.valueOn ?? t.bookedOn;
			return effectiveLines(t, splitsByTxn.get(t.id) ?? []).map((line) => ({
				day,
				currency: t.currency,
				amountMinor: line.amountMinor,
				categoryId: line.categoryId
			}));
		}),
		groupByCategory,
		baseCurrency,
		(amount, from, to, day) => convertOrFace(rates, amount, from, to, day)
	);
}
