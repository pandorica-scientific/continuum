// SPDX-License-Identifier: AGPL-3.0-or-later
import { json } from '#lib/server/api/respond.ts';
import { money } from '#lib/api/serialise.ts';
import { tagTotals } from '#lib/server/tags/index.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const totals = await tagTotals();
	return json({
		tags: totals.map((t) => ({
			id: t.id,
			name: t.name,
			// Per-currency: a tag can span currencies and stored amounts are
			// never re-denominated.
			totals: t.totals.map((part) => money(part.sumMinor, part.currency))
		}))
	});
};
