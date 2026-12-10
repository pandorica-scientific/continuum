// SPDX-License-Identifier: AGPL-3.0-or-later
import { db } from '#lib/server/db/index.ts';
import { account } from '#lib/server/db/schema/index.ts';
import { json } from '#lib/server/api/respond.ts';
import { money } from '#lib/api/serialise.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const rows = await db.select().from(account).orderBy(account.createdAt, account.id);
	return json({
		accounts: rows.map((a) => ({
			id: a.id,
			name: a.name,
			bank: a.bank,
			kind: a.kind,
			balance: money(a.balanceMinor, a.currency),
			balanceAsOf: a.balanceOn
		}))
	});
};
