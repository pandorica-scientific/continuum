// SPDX-License-Identifier: AGPL-3.0-or-later
import { error } from '@sveltejs/kit';
import { buildIcs, icsToken } from '#lib/server/calendar/index.ts';
import type { RequestHandler } from './$types';

// Calendar apps can't log in, so the URL carries a secret token instead of a session.
export const GET: RequestHandler = async ({ params }) => {
	const token = await icsToken();
	if (params.token !== token) error(404, 'Not found');
	return new Response(await buildIcs(), {
		headers: {
			'content-type': 'text/calendar; charset=utf-8',
			'content-disposition': 'inline; filename="ledger.ics"'
		}
	});
};
