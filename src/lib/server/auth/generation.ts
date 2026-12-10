// SPDX-License-Identifier: AGPL-3.0-or-later
import { and, eq, ne, sql } from 'drizzle-orm';
import type { Db, Queryable, Tx } from '#lib/server/db/index.ts';
import { person, session, setupClaim } from '#lib/server/db/schema/index.ts';

const MAX_INITIAL_SETUP_PEOPLE = 20;

export function initialSetupPeopleLimitError(count: number): string | null {
	return count > MAX_INITIAL_SETUP_PEOPLE
		? `Setup supports at most ${MAX_INITIAL_SETUP_PEOPLE} people.`
		: null;
}

interface GenerationSession {
	id: string;
	personId: string;
	authGeneration: number;
	expiresAt: Date;
}

export async function claimInitialSetup(handle: Queryable): Promise<boolean> {
	const claimed = await handle
		.insert(setupClaim)
		.values({ claimed: true })
		.onConflictDoNothing()
		.returning({ claimed: setupClaim.claimed });
	return Boolean(claimed[0]);
}

/**
 * Claim and initialize in one transaction. The callback starts only after this
 * request owns the singleton, so losing setup requests never perform password
 * hashing or any other expensive initialization work.
 */
export async function runInitialSetup<T>(
	handle: Db,
	initialize: (tx: Tx) => Promise<T>
): Promise<{ claimed: false } | { claimed: true; value: T }> {
	return handle.transaction(async (tx) => {
		if (!(await claimInitialSetup(tx))) return { claimed: false as const };
		return { claimed: true as const, value: await initialize(tx) };
	});
}

/** Insert only while the person's generation still equals the captured one. */
export async function createSessionAtGeneration(
	handle: Queryable,
	values: GenerationSession
): Promise<boolean> {
	const rows = await handle.execute(sql`
		insert into ${session} (id, person_id, auth_generation, expires_at)
		select ${values.id}, ${values.personId}, ${values.authGeneration},
			${values.expiresAt.toISOString()}::timestamptz
		from ${person}
		where ${person.id} = ${values.personId}
			and ${person.authGeneration} = ${values.authGeneration}
			and ${person.deactivatedAt} is null
		for no key update
		on conflict do nothing
		returning id
	`);
	return rows.length === 1;
}

/** Advance the generation and remove every artifact carrying the old value. */
export async function revokeAuthenticationGeneration(
	handle: Queryable,
	personId: string,
	keepSessionId: string | null = null
): Promise<number | null> {
	const advanced = await handle.execute<{ auth_generation: number }>(sql`
		update ${person}
		set auth_generation = ${person.authGeneration} + 1
		where ${person.id} = ${personId}
		returning auth_generation
	`);
	if (!advanced[0]) return null;
	if (keepSessionId) {
		await handle
			.update(session)
			.set({ authGeneration: advanced[0].auth_generation })
			.where(and(eq(session.id, keepSessionId), eq(session.personId, personId)));
		await handle
			.delete(session)
			.where(and(eq(session.personId, personId), ne(session.id, keepSessionId)));
	} else {
		await handle.delete(session).where(eq(session.personId, personId));
	}
	return advanced[0].auth_generation;
}
