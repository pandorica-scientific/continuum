// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Abandon a scan.
 *
 * The sweep would reach it in two hours anyway; this is for the case where the
 * person said so, and there is no reason to keep their originals for the two
 * hours after they closed the screen.
 */
import { scanId } from '#lib/server/scan/http.ts';
import { dropScanSession } from '#lib/server/scan/session.ts';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ params }) => {
	await dropScanSession(scanId(params.id, 'scan session'));
	return Response.json({ dropped: true });
};
