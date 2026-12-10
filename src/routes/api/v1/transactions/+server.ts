// SPDX-License-Identifier: AGPL-3.0-or-later
import { json, apiError, grantOf } from '#lib/server/api/respond.ts';
import { reaches } from '#lib/server/api/areas.ts';
import { money } from '#lib/api/serialise.ts';
import { getBaseCurrency } from '#lib/server/settings/index.ts';
import { parseFilter } from '#lib/transactions/filter.ts';
import { registerPage } from '#lib/server/transactions/index.ts';
import { loadSplits } from '#lib/server/splits/index.ts';
import { loadTagsFor } from '#lib/server/tags/index.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, locals }) => {
	// The same pair the register screen calls, so a filter cannot mean one thing
	// on the screen and another over the wire.
	const baseCurrency = await getBaseCurrency();
	const filter = parseFilter(url.searchParams, baseCurrency);
	const page = await registerPage(filter);

	// Tags hang off every kind of record, so they are `shared`: a token limited
	// to the ledger gets its transactions without them, as it gets no answer
	// from /api/v1/tags or the tag tables.
	const withTags = reaches(grantOf(locals), 'shared');
	const ids = page.rows.map((r) => r.id);
	const [splitsByTxn, tagsByTxn] = await Promise.all([
		loadSplits(ids),
		withTags ? loadTagsFor(ids) : null
	]);

	try {
		return json({
			page: filter.page,
			pageCount: page.pageCount,
			total: page.total,
			totals: page.totals.map((t) => money(t.sumMinor, t.currency)),
			rows: page.rows.map((r) => ({
				id: r.id,
				bookedAt: r.bookedAt,
				amount: money(r.amount, r.currency),
				counterparty: r.counterparty,
				description: r.description,
				categoryId: r.categoryId,
				reviewState: r.reviewState,
				accountId: r.accountId,
				isTransfer: r.isTransfer,
				splits: (splitsByTxn.get(r.id) ?? [])
					.sort((a, b) => a.sort - b.sort)
					.map((s) => ({
						amount: money(s.amountMinor, r.currency),
						categoryId: s.categoryId,
						note: s.note
					})),
				...(tagsByTxn && {
					tags: (tagsByTxn.get(r.id) ?? []).map((t) => ({ id: t.id, name: t.name }))
				})
			}))
		});
	} catch (e) {
		return apiError(e instanceof Error ? e.message : 'Serialisation failed.', 500);
	}
};
