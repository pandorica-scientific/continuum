// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * From a grid of drive times to the outlines the map draws.
 *
 * Each band comes back as the WHOLE area reachable within its time, not as a
 * ring round the one before it. The map paints them largest first, so the
 * rings appear by overpainting and no polygon is ever subtracted from another.
 *
 * The outlines are in longitude and latitude and are NOT GeoJSON: their winding
 * is whatever the grid produced. A spherical renderer reads winding as "which
 * side is inside" and would paint the rest of the globe, so the map projects
 * these point by point and never hands them to `geoPath`.
 */
import { contours } from 'd3-contour';
import type { LonLat } from './grid';

/** One closed outline, as [longitude, latitude] pairs. */
export type Outline = [number, number][];

export interface BandArea {
	/** The band's upper edge, in minutes. */
	minutes: number;
	/** Every outline of the area, holes included, to be filled with `evenodd`. */
	outlines: Outline[];
}

/**
 * The reachable area for each band.
 *
 * `minutesAt` answers for a cell, or `undefined` where nothing is known — the
 * sea, a point too far to ask about. Those are filled with a time a little
 * past the last band, not with infinity: the outline is interpolated between
 * neighbours, and against infinity it would hug the last known point instead
 * of running part of the way to the next one.
 */
export function bandAreas(
	origin: LonLat,
	grid: { n: number; dLat: number; dLon: number },
	minutesAt: (i: number, j: number) => number | undefined,
	bands: readonly number[]
): BandArea[] {
	const side = 2 * grid.n + 1;
	const beyond = (bands.at(-1) ?? 0) * 1.5;

	// NEGATED: d3-contour outlines where a value is AT LEAST a threshold, and
	// what is wanted is where the drive is AT MOST a time.
	const field = new Array<number>(side * side);
	for (let i = -grid.n; i <= grid.n; i++) {
		for (let j = -grid.n; j <= grid.n; j++) {
			const minutes = i === 0 && j === 0 ? 0 : (minutesAt(i, j) ?? beyond);
			field[(i + grid.n) * side + (j + grid.n)] = -minutes;
		}
	}

	const outline = contours().size([side, side]);
	// d3-contour puts the value of cell (x, y) at (x + 0.5, y + 0.5).
	const toLonLat = ([x, y]: number[]): [number, number] => [
		origin.lon + (x - 0.5 - grid.n) * grid.dLon,
		origin.lat + (y - 0.5 - grid.n) * grid.dLat
	];

	return bands.map((minutes) => ({
		minutes,
		outlines: outline
			.contour(field, -minutes)
			.coordinates.flatMap((polygon) => polygon.map((ring) => ring.map(toLonLat)))
	}));
}
