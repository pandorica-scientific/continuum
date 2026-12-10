// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The world's outline for the drive-time map, as the bytes on disk.
 *
 * Under `/trips` rather than borrowed from `/map`: the dialog that draws it
 * belongs to this screen, and should not stop working because of how the Map
 * screen's routes are arranged.
 */
import { error } from '@sveltejs/kit';
import { worldOutline } from '#lib/server/life/geodata.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const outline = await worldOutline();
	if (!outline) error(503, 'The map outlines have not been fetched.');

	return new Response(outline, {
		headers: {
			'content-type': 'application/json',
			// Changes only when the image is rebuilt.
			'cache-control': 'private, max-age=86400'
		}
	});
};
