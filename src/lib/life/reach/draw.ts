// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The drive-time map's geometry, kept out of its component.
 *
 * Everything here turns positions on the globe into the strings and boxes an
 * SVG needs, through a `project` function the component owns. No DOM, so the
 * choices worth pinning — which city gets a label, where a view lands — are
 * tested as arithmetic.
 */
import type { Outline } from './contour';
import type { LonLat } from './grid';

/** Longitude and latitude in, frame coordinates out; null where the projection has no answer. */
export type Project = (point: [number, number]) => [number, number] | null;

/** One decimal is a tenth of a frame unit, finer than a screen can show. */
const at = (value: number): number => Math.round(value * 10) / 10;

function trace(points: readonly [number, number][], project: Project, close: boolean): string {
	let out = '';
	let pen = false;
	for (const point of points) {
		const projected = project(point);
		if (!projected) continue;
		out += `${pen ? 'L' : 'M'}${at(projected[0])},${at(projected[1])}`;
		pen = true;
	}
	return pen && close ? out + 'Z' : out;
}

/** Closed outlines as one path, to be filled with `evenodd` so holes stay holes. */
export const outlinePath = (outlines: readonly Outline[], project: Project): string =>
	outlines.map((outline) => trace(outline, project, true)).join('');

/** Open lines — roads — as one path. */
export const linesPath = (lines: readonly [number, number][][], project: Project): string =>
	lines.map((line) => trace(line, project, false)).join('');

/**
 * Points as one path of zero-length strokes.
 *
 * Drawn with a round cap and a stroke that does not scale, each becomes a dot
 * of the same size on the screen at any zoom — one element for two thousand
 * chargers, where a `<circle>` each would need its radius rewritten on every
 * zoom step.
 */
export function dotsPath(points: readonly [number, number][], project: Project): string {
	let out = '';
	for (const point of points) {
		const projected = project(point);
		if (projected) out += `M${at(projected[0])},${at(projected[1])}h0`;
	}
	return out;
}

export interface GeoBox {
	west: number;
	south: number;
	east: number;
	north: number;
}

/** The box round a set of outlines, or null when there are none. */
export function boxOf(outlines: readonly Outline[]): GeoBox | null {
	let box: GeoBox | null = null;
	for (const outline of outlines) {
		for (const [lon, lat] of outline) {
			if (!box) box = { west: lon, east: lon, south: lat, north: lat };
			else {
				box.west = Math.min(box.west, lon);
				box.east = Math.max(box.east, lon);
				box.south = Math.min(box.south, lat);
				box.north = Math.max(box.north, lat);
			}
		}
	}
	return box;
}

/** The box a pin's whole reach could fall in, for asking what to draw under it. */
export function boxAround(origin: LonLat, reachKm: number): GeoBox {
	const dLat = reachKm / 111.2;
	const dLon = reachKm / (111.2 * Math.cos((Math.min(80, Math.abs(origin.lat)) * Math.PI) / 180));
	return {
		west: Math.max(-180, origin.lon - dLon),
		east: Math.min(180, origin.lon + dLon),
		south: Math.max(-85, origin.lat - dLat),
		north: Math.min(85, origin.lat + dLat)
	};
}

export interface Zoom {
	k: number;
	tx: number;
	ty: number;
}

export interface Frame {
	width: number;
	height: number;
}

/**
 * The zoom that shows a projected box whole, with a margin, centred.
 *
 * `corners` are the box's two opposite corners in frame coordinates at zoom 1.
 */
export function zoomToFit(
	corners: [[number, number], [number, number]],
	frame: Frame,
	most: number,
	margin = 0.12
): Zoom {
	const [[x0, y0], [x1, y1]] = corners;
	const width = Math.max(1e-6, Math.abs(x1 - x0));
	const height = Math.max(1e-6, Math.abs(y1 - y0));
	const k = Math.max(
		1,
		Math.min(most, ((1 - margin) * frame.width) / width, ((1 - margin) * frame.height) / height)
	);
	return {
		k,
		tx: frame.width / 2 - ((x0 + x1) / 2) * k,
		ty: frame.height / 2 - ((y0 + y1) / 2) * k
	};
}

export interface Label {
	name: string;
	x: number;
	y: number;
}

/**
 * Which cities get their name written, given where they fall on the screen.
 *
 * `candidates` come most important first and are taken in that order. A name
 * is dropped when it is off the frame or when a more important one already
 * holds its patch of the map — the frame is cut into cells the size of a
 * label, one name each. Crude, and enough: the alternative is measuring text.
 */
export function placeLabels(
	candidates: readonly Label[],
	frame: Frame,
	most: number,
	cell: Frame = { width: 96, height: 26 }
): Label[] {
	const taken = new Set<string>();
	const placed: Label[] = [];
	for (const candidate of candidates) {
		if (placed.length >= most) break;
		const { x, y } = candidate;
		if (x < 8 || y < 8 || x > frame.width - 8 || y > frame.height - 8) continue;
		const key = `${Math.floor(x / cell.width)},${Math.floor(y / cell.height)}`;
		if (taken.has(key)) continue;
		taken.add(key);
		placed.push(candidate);
	}
	return placed;
}

/** `150` as `2 h 30 min`. */
export function durationLabel(minutes: number): string {
	const whole = Math.round(minutes);
	const hours = Math.floor(whole / 60);
	const rest = whole % 60;
	if (hours === 0) return `${rest} min`;
	return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}
