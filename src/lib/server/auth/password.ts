// SPDX-License-Identifier: AGPL-3.0-or-later
// Changing your own password. Every other way in is revoked on success —
// changing a password after a scare should actually eject the other device,
// which is the entire point of changing it.

import { and, eq, isNull } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { person } from '#lib/server/db/schema/index.ts';
import { passwordMinLength } from '#lib/server/system/policy.ts';
import { passwordLengthError } from '#lib/password-policy.ts';
import { hashPassword, verifyPassword } from './index';
import { revokeAuthenticationGeneration } from './generation';

/**
 * Revoke every way into this account except the session doing the revoking:
 * every other session is ended, because a password somebody else may have
 * learned is a password that may have minted sessions they still hold.
 */
export async function changeOwnPassword(
	personId: string,
	current: string,
	next: string,
	keepSessionId: string | null
): Promise<{ ok: true } | { ok: false; message: string }> {
	const passwordError = passwordLengthError(next, passwordMinLength(), 'New password');
	if (passwordError) return { ok: false, message: passwordError };
	const rows = await db
		.select({ passwordHash: person.passwordHash })
		.from(person)
		.where(eq(person.id, personId));
	const row = rows[0];
	if (!row) return { ok: false, message: 'Current password is wrong.' };
	const previousHash = row.passwordHash;
	// No password yet — open mode, or still pending enrollment — so there is
	// nothing to check `current` against: setting one is a grant, not a change.
	if (previousHash !== null && !(await verifyPassword(previousHash, current))) {
		return { ok: false, message: 'Current password is wrong.' };
	}
	const nextHash = await hashPassword(next);
	const changed = await db.transaction(async (tx) => {
		// eq(col, null) compiles to "= NULL", which never matches; isNull is required here.
		const matchesPrevious =
			previousHash === null ? isNull(person.passwordHash) : eq(person.passwordHash, previousHash);
		const updated = await tx
			.update(person)
			.set({ passwordHash: nextHash })
			.where(and(eq(person.id, personId), matchesPrevious))
			.returning({ id: person.id });
		if (!updated[0]) return false;
		await revokeAuthenticationGeneration(tx, personId, keepSessionId);
		return true;
	});
	if (!changed) {
		return {
			ok: false,
			message: 'Authentication changed while updating the password — try again.'
		};
	}
	return { ok: true };
}
