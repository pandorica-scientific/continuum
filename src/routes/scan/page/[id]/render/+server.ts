// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Re-render a page at a new mode, new corners, or a new rotation.
 *
 * Per-mode resolution is intentionally asymmetric, not an inconsistency:
 * - Black-and-white renders full size — thresholding is cheap (no blur) and its
 *   result changes with resolution, so a draft preview would approve a different
 *   picture than the one produced.
 * - Colour/grayscale render from the 1400px draft — they need the expensive
 *   flat-field blur (~1.5s at full res), and downscaling a flat-fielded page
 *   costs no fidelity.
 */
import { error } from '@sveltejs/kit';
import { DRAFT_WIDTH } from '#lib/server/scan/protocol.ts';
import { readJson, scanId, scanWork } from '#lib/server/scan/http.ts';
import { scanPagePaths, scanSourceExt } from '#lib/server/scan/session.ts';
import type { Outline, PageMode, Rotation } from '#lib/scan/core/types.ts';
import type { RequestHandler } from './$types';

const MODES: PageMode[] = ['bw', 'grayscale', 'color', 'original'];
const ROTATIONS: Rotation[] = [0, 90, 180, 270];

interface Body {
	sessionId: string;
	mode: PageMode;
	outline: Outline | null;
	rotation: Rotation;
}

export const POST: RequestHandler = async ({ params, request }) => {
	const body = await readJson<Body>(request);
	if (!MODES.includes(body.mode)) error(400, 'That is not a page mode.');
	if (!ROTATIONS.includes(body.rotation)) error(400, 'That is not a rotation.');

	const sessionId = scanId(body.sessionId, 'scan session');
	const pageId = scanId(params.id, 'scan page');
	const ext = await scanSourceExt(sessionId, pageId);
	if (!ext) error(404, 'That page is no longer being scanned.');

	const { sourcePath, previewPath } = scanPagePaths(sessionId, pageId, ext);

	const result = await scanWork({
		op: 'render',
		sourcePath,
		outPath: null,
		previewPath,
		outline: body.outline,
		mode: body.mode,
		rotation: body.rotation,
		full: body.mode === 'bw',
		previewWidth: DRAFT_WIDTH
	});

	return Response.json({ width: result.width, height: result.height });
};
