// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Drive times, asked of a routing server on the household's behalf.
 *
 * THE ONE THING THE DRIVE-TIME MAP SENDS OUT. The picture is drawn from
 * `geodata/`; only the question "how long from here to these points" leaves,
 * and it leaves from here rather than from the browser, so the screen calls
 * nothing but its own origin and the server's address is a deployment's
 * business. What goes is the pin and a grid of points round it — no name, no
 * address, nothing that says whose pin it is.
 *
 * The server is OSRM's public demo unless `CONTINUUM_ROUTING_URL` names
 * another. That demo is a shared, volunteer-run service, so every request
 * from this instance waits its turn behind the last one — `politely` — whoever
 * in the household asked.
 */
import { BATCH_POINTS, type LonLat, type Measured } from '#lib/life/reach/grid.ts';
import { driveDocument, type DriveDocument } from './geodata';

/** OSRM's demo server. Free, and fair use only. */
const PUBLIC_ROUTING_URL = 'https://router.project-osrm.org';

/** How many points one question may carry. The grid batches to the same number. */
export const MAX_POINTS = BATCH_POINTS;

/** The shortest time between two questions to the routing server, from anybody. */
const MIN_GAP_MS = 450;

/** How long the routing server gets to answer before the question is given up. */
const TIMEOUT_MS = 20_000;

/** The routing server's address, without a trailing slash. */
const routingUrl = (): string =>
	(process.env.CONTINUUM_ROUTING_URL?.trim() || PUBLIC_ROUTING_URL).replace(/\/+$/, '');

/** Its host, for telling the household where the question goes. */
export function routingHost(): string {
	try {
		return new URL(routingUrl()).host;
	} catch {
		return routingUrl();
	}
}

/** The routing server refused, timed out or answered nonsense. Carries what to tell a person. */
export class RoutingUnavailable extends Error {}

const isCoordinate = (value: unknown): value is LonLat => {
	if (typeof value !== 'object' || value === null) return false;
	const { lon, lat } = value as Record<string, unknown>;
	return (
		typeof lon === 'number' &&
		typeof lat === 'number' &&
		Number.isFinite(lon) &&
		Number.isFinite(lat) &&
		Math.abs(lon) <= 180 &&
		Math.abs(lat) <= 85
	);
};

/**
 * A browser's question, checked before it is passed on.
 *
 * Null for anything that is not a start and between 1 and `MAX_POINTS` points
 * on the globe. This is what stops the endpoint being a way to make this
 * server send arbitrary text to somebody else's.
 */
export function parseTimesRequest(body: unknown): { origin: LonLat; points: LonLat[] } | null {
	if (typeof body !== 'object' || body === null) return null;
	const { origin, points } = body as Record<string, unknown>;
	if (!isCoordinate(origin) || !Array.isArray(points)) return null;
	if (points.length < 1 || points.length > MAX_POINTS || !points.every(isCoordinate)) return null;
	return {
		origin: { lon: origin.lon, lat: origin.lat },
		points: points.map((point) => ({ lon: point.lon, lat: point.lat }))
	};
}

/**
 * OSRM's table answer, as one entry per point asked about.
 *
 * Null for the whole answer when it is not a table for that many points; null
 * for a single point the server could find no route to.
 */
export function parseTable(answer: unknown, count: number): (Measured | null)[] | null {
	if (typeof answer !== 'object' || answer === null) return null;
	const { code, durations, distances, destinations } = answer as Record<string, unknown>;
	if (code !== 'Ok') return null;
	const seconds = Array.isArray(durations) ? (durations[0] as unknown) : null;
	const metres = Array.isArray(distances) ? (distances[0] as unknown) : null;
	if (!Array.isArray(seconds) || !Array.isArray(metres) || !Array.isArray(destinations))
		return null;
	// One more than asked: the start is the first destination too.
	if (seconds.length !== count + 1 || metres.length !== count + 1) return null;
	if (destinations.length !== count + 1) return null;

	return Array.from({ length: count }, (_, at): Measured | null => {
		const duration = seconds[at + 1] as unknown;
		const distance = metres[at + 1] as unknown;
		const snap = (destinations[at + 1] as { distance?: unknown } | null)?.distance;
		if (typeof duration !== 'number' || typeof distance !== 'number') return null;
		return {
			minutes: duration / 60,
			km: distance / 1000,
			snapMetres: typeof snap === 'number' ? snap : 0
		};
	});
}

/** When the next question may go. Module state: one queue for the whole instance. */
let nextTurn = 0;

/** Wait for this request's turn, `MIN_GAP_MS` behind the one before it. */
async function politely(): Promise<void> {
	const now = Date.now();
	const mine = Math.max(now, nextTurn);
	nextTurn = mine + MIN_GAP_MS;
	if (mine > now) await new Promise((resolve) => setTimeout(resolve, mine - now));
}

/**
 * Drive times from one start to up to `MAX_POINTS` points.
 *
 * `fetchFn` is injectable so a test can answer in place of the network.
 */
export async function driveTimes(
	origin: LonLat,
	points: LonLat[],
	fetchFn: typeof fetch = fetch
): Promise<(Measured | null)[]> {
	await politely();

	// Four decimals is eleven metres, far inside what a 2 km grid can use, and
	// keeps the address short.
	const coordinates = [origin, ...points]
		.map((point) => `${point.lon.toFixed(4)},${point.lat.toFixed(4)}`)
		.join(';');
	const address = `${routingUrl()}/table/v1/driving/${coordinates}?sources=0&annotations=duration,distance`;

	let response: Response;
	try {
		response = await fetchFn(address, { signal: AbortSignal.timeout(TIMEOUT_MS) });
	} catch {
		throw new RoutingUnavailable(`The routing server at ${routingHost()} did not answer.`);
	}
	if (response.status === 429) {
		throw new RoutingUnavailable(`The routing server at ${routingHost()} is busy.`);
	}

	const table = parseTable(await response.json().catch(() => null), points.length);
	if (!table) {
		throw new RoutingUnavailable(`The routing server at ${routingHost()} gave no drive times.`);
	}
	return table;
}

/** A rectangle on the globe, in degrees. */
export interface Box {
	west: number;
	south: number;
	east: number;
	north: number;
}

/** `west,south,east,north` from a query string, or null when it is not four sane numbers. */
export function parseBox(text: string | null): Box | null {
	const parts = (text ?? '').split(',').map(Number);
	if (parts.length !== 4 || !parts.every(Number.isFinite)) return null;
	const [west, south, east, north] = parts;
	if (west >= east || south >= north) return null;
	if (west < -180 || east > 180 || south < -90 || north > 90) return null;
	return { west, south, east, north };
}

/**
 * The part of the drive document a map of `box` needs.
 *
 * A road is kept whole when any of its points is inside: the map clips to its
 * own frame, and a motorway cut at the box's edge would stop short of it.
 */
export function layersIn(document: DriveDocument, box: Box): DriveDocument {
	const inside = (lon: number, lat: number): boolean =>
		lon >= box.west && lon <= box.east && lat >= box.south && lat <= box.north;
	return {
		coverage: document.coverage,
		roads: document.roads.filter((road) => road.some(([lon, lat]) => inside(lon, lat))),
		cities: document.cities.filter(([, lon, lat]) => inside(lon, lat)),
		chargers: document.chargers.filter(([lon, lat]) => inside(lon, lat))
	};
}

/** Roads, cities and chargers inside `box`, or null when the geodata has not been fetched. */
export async function driveLayers(box: Box): Promise<DriveDocument | null> {
	const document = await driveDocument();
	return document ? layersIn(document, box) : null;
}
