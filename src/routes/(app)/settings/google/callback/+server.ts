// SPDX-License-Identifier: AGPL-3.0-or-later
import { redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { calendarAccount } from '#lib/server/db/schema/index.ts';
import { exchangeCode, stateMatches } from '#lib/server/calendar/sync/google-oauth.ts';
import { deletePendingGoogleAccounts } from '#lib/server/calendar/sync/index.ts';
import type { RequestHandler } from './$types';

/**
 * Where Google sends the browser back to. Completes the pending account row
 * or removes it — a row with no refresh token can never sync.
 */
export const GET: RequestHandler = async ({ url, locals }) => {
	// Guarded like everything else under (app): the callback writes a credential.
	if (locals.person?.role !== 'admin') redirect(303, '/settings');

	// Must stay a `function` declaration (not an arrow) for TypeScript to treat
	// its `never` return as narrowing control flow after redirect() throws.
	function back(message: string): never {
		redirect(303, `/settings?calendar=${encodeURIComponent(message)}`);
	}

	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	const error = url.searchParams.get('error');

	// Any refusal from Google, not only Cancel, ends the flow. Only the
	// half-finished row is removed — deleting every Google account would break
	// a working one when a second authorisation is cancelled.
	if (error) {
		await deletePendingGoogleAccounts();
		back(error === 'access_denied' ? 'Authorisation cancelled.' : `Google refused: ${error}.`);
	}
	if (!code || !state) back('Google sent back an incomplete answer.');

	const pending = (
		await db.select().from(calendarAccount).where(eq(calendarAccount.provider, 'google'))
	)
		// A credential that will not parse is somebody else's problem to look at,
		// not a 500 on the way back from Google.
		.flatMap((row) => {
			try {
				return [{ row, config: JSON.parse(row.credential) as Record<string, string> }];
			} catch {
				return [];
			}
		})
		// Only rows still waiting for a token — a working account has no state hash.
		.filter((entry) => entry.config.stateHash);

	// Matched by the state nonce rather than by "the most recent row": that check
	// is the whole defence against a third party completing an authorisation on
	// this household's behalf.
	const match = pending.find((entry) => stateMatches(state, entry.config.stateHash));
	if (!match) back('That authorisation did not match one this app started.');

	const result = await exchangeCode(code, {
		clientId: match.config.clientId,
		clientSecret: match.config.clientSecret,
		stateHash: match.config.stateHash,
		redirectUri: `${url.origin}/settings/google/callback`
	});

	if (!result.ok) {
		await db.delete(calendarAccount).where(eq(calendarAccount.id, match.row.id));
		back(result.message);
	}

	// The state hash goes as the token arrives: it is single-use, and a row that
	// still carries one would be picked up as pending by a later callback.
	await db
		.update(calendarAccount)
		.set({
			credential: JSON.stringify({
				clientId: match.config.clientId,
				clientSecret: match.config.clientSecret,
				refreshToken: result.refreshToken
			}),
			lastError: null
		})
		.where(eq(calendarAccount.id, match.row.id));

	redirect(303, '/settings?calendar=Google+connected.+Choose+a+calendar+to+sync+with.');
};
