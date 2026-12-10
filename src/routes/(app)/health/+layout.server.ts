// SPDX-License-Identifier: AGPL-3.0-or-later
import { error } from '@sveltejs/kit';
import { cookieSecure } from '#lib/server/auth/cookies.ts';
import { choosePerson, healthPeople } from '#lib/server/health/index.ts';
import type { LayoutServerLoad } from './$types';

/**
 * Whose record every Health screen shows.
 *
 * Chosen by `?person=`, remembered in a cookie so moving between the area's
 * tabs — which link to bare paths — stays on the same person, and defaulting
 * to whoever is signed in. A household member is somebody's child as often as
 * themselves, so the choice is never tied to the session.
 */
const COOKIE = 'continuum_health_person';

export const load: LayoutServerLoad = async ({ url, cookies, locals }) => {
	const people = await healthPeople();
	const requested = url.searchParams.get('person') ?? cookies.get(COOKIE) ?? null;
	const person = choosePerson(people, requested, locals.person?.id ?? null);
	if (!person) error(404, 'Add somebody to the household first, in Settings.');
	if (cookies.get(COOKIE) !== person.id) {
		cookies.set(COOKIE, person.id, {
			path: '/health',
			httpOnly: true,
			secure: cookieSecure(),
			sameSite: 'lax',
			maxAge: 60 * 60 * 24 * 365
		});
	}
	return { healthPeople: people, healthPerson: person };
};
