// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Drive times from a pin to a batch of points.
 *
 * The browser asks here and this asks the routing server, so the screen calls
 * nothing but its own origin. The question is checked first: this must not
 * become a way to make the server say something of a caller's choosing to
 * somebody else's.
 */
import { error } from '@sveltejs/kit';
import {
	driveTimes,
	MAX_POINTS,
	parseTimesRequest,
	RoutingUnavailable
} from '#lib/server/life/drive.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	const question = parseTimesRequest(await request.json().catch(() => null));
	if (!question) error(400, `A start and between 1 and ${MAX_POINTS} points are needed.`);

	try {
		return Response.json({ times: await driveTimes(question.origin, question.points) });
	} catch (cause) {
		if (cause instanceof RoutingUnavailable) error(503, cause.message);
		throw cause;
	}
};
