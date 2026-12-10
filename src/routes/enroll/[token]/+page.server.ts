// SPDX-License-Identifier: AGPL-3.0-or-later
import { eq } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { person } from '#lib/server/db/schema/index.ts';
import { completeEnrollment, lookupEnrollmentToken } from '#lib/server/auth/enrollment.ts';
import { passwordMinLength } from '#lib/server/system/policy.ts';
import { passwordLengthError, passwordsMatchError } from '#lib/password-policy.ts';
import { blockedForSeconds, recordFailure } from '#lib/server/auth/ratelimit.ts';
import type { Actions, PageServerLoad } from './$types';

// Every unusable token reads the same to the visitor. Distinguishing "expired"
// from "never existed" would confirm whether a guessed token was ever real.
const UNUSABLE = 'This link is not valid. Ask whoever invited you for a new one.';

const INVALID = { valid: false as const, name: '', passwordMinLength: 0 };

/** The person a live link belongs to, or null when they cannot enrol after all. */
async function enrollableePerson(token: string): Promise<{ id: string; name: string } | null> {
	const { personId, status } = await lookupEnrollmentToken(token);
	if (status !== 'valid') return null;
	const rows = await db
		.select({
			id: person.id,
			name: person.name,
			deactivatedAt: person.deactivatedAt,
			passwordHash: person.passwordHash
		})
		.from(person)
		.where(eq(person.id, personId));
	const row = rows[0];
	// Backstop for a link minted and deactivated in the same breath — without this
	// the visitor sets a password and is bounced back out with nothing explaining why.
	if (!row || row.deactivatedAt) return null;
	// A link must never be spendable against an account that already has a password
	// (spending it would overwrite that password). reissueEnrollment guards this on
	// mint, but its check-then-write isn't atomic, so it's rechecked here too.
	if (row.passwordHash !== null) return null;
	return { id: row.id, name: row.name };
}

export const load: PageServerLoad = async ({ params }) => {
	const target = await enrollableePerson(params.token);
	if (!target) return INVALID;
	return {
		valid: true as const,
		name: target.name,
		passwordMinLength: passwordMinLength()
	};
};

export const actions: Actions = {
	default: async ({ request, cookies, params, getClientAddress }) => {
		const address = getClientAddress();
		const wait = blockedForSeconds('enroll', address);
		if (wait > 0) {
			return fail(429, {
				message: `Too many attempts — try again in ${Math.ceil(wait / 60)} minute${wait > 60 ? 's' : ''}.`
			});
		}

		const form = await request.formData();
		const password = String(form.get('password') ?? '');
		const confirm = String(form.get('confirmPassword') ?? '');
		const passwordError = passwordLengthError(password, passwordMinLength());
		if (passwordError) return fail(400, { message: passwordError });
		const mismatch = passwordsMatchError(password, confirm);
		if (mismatch) return fail(400, { message: mismatch });

		// completeEnrollment rechecks the token, active person and pending-password
		// state in one transaction, so a closed account never burns its link.
		if (!(await completeEnrollment(params.token, password, cookies))) {
			recordFailure('enroll', address);
			return fail(400, { message: UNUSABLE });
		}

		// No recordSuccess: spending a valid link does not clear the failure
		// budget, the same rule the API gate documents — a caller holding one
		// good link must not be able to reset their guessing allowance with it.
		redirect(303, '/overview');
	}
};
