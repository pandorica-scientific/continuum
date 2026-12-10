// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Main roads, cities and fast chargers inside the box a drive-time map is
 * looking at. Cut out of the world's worth on the server, so a map of one
 * corner of a continent does not download the planet's motorways.
 */
import { error } from '@sveltejs/kit';
import { driveLayers, parseBox } from '#lib/server/life/drive.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const box = parseBox(url.searchParams.get('box'));
	if (!box) error(400, 'Say which part of the map: box=west,south,east,north.');

	const layers = await driveLayers(box);
	if (!layers) error(503, 'The roads and cities have not been fetched.');

	return Response.json(layers, { headers: { 'cache-control': 'private, max-age=86400' } });
};
