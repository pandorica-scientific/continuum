// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Open mode: sign-in without a credential, for the whole instance. With it on,
 * anyone who can reach the URL is any person on the instance, including the
 * administrator.
 *
 * Turning it on requires an administrator's password (proof of intent).
 * Turning it off requires nothing — anyone already inside could do it anyway.
 * Passwords are never deleted, so turning it off restores normal sign-in.
 * The /api boundary, calendar feed tokens and enrollment tokens keep their own
 * checks and are not routed around.
 */

import { and, eq, isNull } from 'drizzle-orm';
import { db, type Queryable } from '#lib/server/db/index.ts';
import { person } from '#lib/server/db/schema/index.ts';
import { verifyPassword } from '#lib/server/auth/index.ts';
import { getSetting, setSetting } from '#lib/server/settings/index.ts';

const KEY = 'openMode';

export type OpenModeResult = { ok: true } | { ok: false; status: 400 | 403; message: string };

/** Whether the instance currently signs people in without a credential. */
export async function isOpenMode(handle: Queryable = db): Promise<boolean> {
	return getSetting<boolean>(KEY, false, handle);
}

/**
 * Turn it on. Administrator only, and their password is required — not as a
 * second factor, but because it is the proof that the person asking for this
 * is the person who will live with it.
 */
export async function enableOpenMode(
	personId: string,
	password: string,
	handle: Queryable = db
): Promise<OpenModeResult> {
	const [actor] = await handle.select().from(person).where(eq(person.id, personId));
	if (!actor || actor.role !== 'admin') {
		return { ok: false, status: 403, message: 'Only an administrator can do that.' };
	}
	if (!actor.passwordHash) {
		// Nothing to prove intent with. Refusing is better than opening the
		// instance on the say-so of a session whose owner never set a password.
		return { ok: false, status: 400, message: 'Set a password before turning this on.' };
	}
	if (!(await verifyPassword(actor.passwordHash, password))) {
		return { ok: false, status: 403, message: 'That password is not right.' };
	}

	await setSetting(KEY, true, handle);
	return { ok: true };
}

/**
 * Turn it off. Deliberately needs no credential — see the note above — but
 * still refuses to strand anyone: a password set while open only exists
 * because open mode never demanded one, and closing without one leaves that
 * account unable to sign back in at all (the login picker itself excludes
 * anyone with no password once open mode is off).
 */
export async function disableOpenMode(handle: Queryable = db): Promise<OpenModeResult> {
	const stragglers = await handle
		.select({ name: person.name })
		.from(person)
		.where(and(isNull(person.deactivatedAt), isNull(person.passwordHash)));
	if (stragglers.length > 0) {
		const names = stragglers.map((p) => p.name).join(', ');
		const verb = stragglers.length === 1 ? 'has' : 'have';
		return {
			ok: false,
			status: 400,
			message: `${names} ${verb} no password yet — set one for each (or deactivate them) before closing, or they will be locked out.`
		};
	}
	await setSetting(KEY, false, handle);
	return { ok: true };
}
