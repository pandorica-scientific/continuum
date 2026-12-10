// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The household's own tests, and the wordings it has taught.
 */
import { asc, eq, inArray } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { db, type Queryable } from '#lib/server/db/index.ts';
import { labAlias, labAnalyte } from '#lib/server/db/schema/index.ts';
import {
	analyteRegistry,
	customKey,
	type CustomAnalyte,
	type HealthAnalyte
} from '#lib/health/analytes.ts';
import { normalizeName } from '#lib/health/names.ts';

export async function listCustomAnalytes(handle: Queryable = db): Promise<CustomAnalyte[]> {
	return handle
		.select({
			key: labAnalyte.key,
			name: labAnalyte.name,
			category: labAnalyte.category,
			canonicalUnit: labAnalyte.canonicalUnit,
			decimals: labAnalyte.decimals,
			aliases: labAnalyte.aliases
		})
		.from(labAnalyte)
		.orderBy(asc(labAnalyte.name));
}

export async function loadRegistry(handle: Queryable = db): Promise<Map<string, HealthAnalyte>> {
	return analyteRegistry(await listCustomAnalytes(handle));
}

/**
 * Add a test the catalogue does not know. Idempotent on the name, so adding
 * "Homocysteine" twice from two review forms lands on one analyte.
 */
export async function createCustomAnalyte(
	input: { name: string; canonicalUnit: string; category: string; decimals: number },
	handle: Queryable = db
): Promise<string> {
	const key = customKey(input.name);
	await handle
		.insert(labAnalyte)
		.values({
			id: uuidv7(),
			key,
			name: input.name.trim(),
			canonicalUnit: input.canonicalUnit.trim(),
			category: input.category,
			decimals: Math.max(0, Math.min(4, Math.round(input.decimals))),
			aliases: []
		})
		.onConflictDoNothing({ target: labAnalyte.key });
	return key;
}

/** The normalised lab name a learned wording is scoped to. */
export function labKey(labName: string): string {
	return normalizeName(labName).text;
}

/**
 * Wordings this household confirmed: the ones learned across every lab, with
 * this lab's own laid over them, so a lab's habit wins inside that lab only.
 */
export async function learnedAliases(
	labName: string,
	handle: Queryable = db
): Promise<Map<string, string>> {
	const lab = labKey(labName);
	const scopes = lab ? ['', lab] : [''];
	const rows = await handle
		.select({ rawKey: labAlias.rawKey, labKey: labAlias.labKey, analyteKey: labAlias.analyteKey })
		.from(labAlias)
		.where(inArray(labAlias.labKey, scopes));
	const learned = new Map<string, string>();
	for (const row of rows) if (row.labKey === '') learned.set(row.rawKey, row.analyteKey);
	for (const row of rows) if (row.labKey !== '') learned.set(row.rawKey, row.analyteKey);
	return learned;
}

/** Remember that `rawKey` means `analyteKey`, for this lab and for every lab. */
export async function teachAlias(
	rawKey: string,
	lab: string,
	analyteKey: string,
	handle: Queryable = db
): Promise<void> {
	if (!rawKey) return;
	for (const scope of new Set([lab, ''])) {
		await handle
			.insert(labAlias)
			.values({ id: uuidv7(), rawKey, labKey: scope, analyteKey })
			.onConflictDoUpdate({
				target: [labAlias.rawKey, labAlias.labKey],
				set: { analyteKey, updatedAt: new Date() }
			});
	}
}

/** Forget a wording, e.g. one taught by mistake. */
export async function forgetAlias(id: string, handle: Queryable = db): Promise<void> {
	await handle.delete(labAlias).where(eq(labAlias.id, id));
}
