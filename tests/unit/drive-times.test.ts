// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The one question the drive-time map sends out of the instance.
 *
 * What is worth pinning is the boundary: a browser's question must be a start
 * and a bounded list of points on the globe and nothing else, the routing
 * server's answer must be read as an answer for exactly those points, and what
 * is sent must be coordinates and only coordinates.
 */
import { describe, expect, it } from 'vitest';
import {
	driveTimes,
	layersIn,
	MAX_POINTS,
	parseBox,
	parseTable,
	parseTimesRequest,
	RoutingUnavailable
} from '#lib/server/life/drive.ts';

const origin = { lon: 14.42, lat: 50.09 };
const points = [
	{ lon: 13.4, lat: 52.52 },
	{ lon: 16.37, lat: 48.21 }
];

/** An OSRM table for a start and two points. */
const table = {
	code: 'Ok',
	durations: [[0, 12600, 14400]],
	distances: [[0, 350000, 330000]],
	destinations: [{ distance: 4 }, { distance: 12.5 }, { distance: 30000 }]
};

describe("a browser's question", () => {
	it('is a start and some points', () => {
		expect(parseTimesRequest({ origin, points })).toEqual({ origin, points });
	});

	it('is refused when it is anything else', () => {
		expect(parseTimesRequest(null)).toBeNull();
		expect(parseTimesRequest({ origin })).toBeNull();
		expect(parseTimesRequest({ origin, points: [] })).toBeNull();
		expect(parseTimesRequest({ origin: { lon: 'x', lat: 1 }, points })).toBeNull();
		expect(parseTimesRequest({ origin, points: [{ lon: 500, lat: 0 }] })).toBeNull();
		expect(parseTimesRequest({ origin, points: [{ lon: 0, lat: Number.NaN }] })).toBeNull();
	});

	it('carries no more points than the routing server takes', () => {
		const many = Array.from({ length: MAX_POINTS + 1 }, () => points[0]);
		expect(parseTimesRequest({ origin, points: many })).toBeNull();
		expect(parseTimesRequest({ origin, points: many.slice(1) })).not.toBeNull();
	});

	// The endpoint must not become a way to send a caller's text to another server.
	it('passes on coordinates and drops everything else it was handed', () => {
		const parsed = parseTimesRequest({
			origin: { ...origin, name: 'home' },
			points: [{ ...points[0], note: '../../etc' }]
		});
		expect(parsed).toEqual({ origin, points: [points[0]] });
	});
});

describe("the routing server's answer", () => {
	it('is read as minutes, kilometres and the distance to the road, per point', () => {
		expect(parseTable(table, 2)).toEqual([
			{ minutes: 210, km: 350, snapMetres: 12.5 },
			{ minutes: 240, km: 330, snapMetres: 30000 }
		]);
	});

	it('leaves a gap for a point no road reaches', () => {
		const partial = { ...table, durations: [[0, null, 14400]] };
		expect(parseTable(partial, 2)?.[0]).toBeNull();
		expect(parseTable(partial, 2)?.[1]?.minutes).toBe(240);
	});

	it('is refused whole when it is not a table for the points asked about', () => {
		expect(parseTable({ ...table, code: 'NoTable' }, 2)).toBeNull();
		expect(parseTable(table, 3)).toBeNull();
		expect(parseTable('nonsense', 2)).toBeNull();
	});
});

describe('asking', () => {
	it('sends the start first and nothing but coordinates', async () => {
		let asked = '';
		const answer = await driveTimes(origin, points, (async (address: string) => {
			asked = address;
			return new Response(JSON.stringify(table));
		}) as typeof fetch);

		expect(asked).toContain('/table/v1/driving/14.4200,50.0900;13.4000,52.5200;16.3700,48.2100?');
		expect(asked).toContain('sources=0');
		expect(answer).toHaveLength(2);
	});

	it('says the routing server is unavailable, not that the app broke', async () => {
		const busy = (async () => new Response('', { status: 429 })) as typeof fetch;
		await expect(driveTimes(origin, points, busy)).rejects.toBeInstanceOf(RoutingUnavailable);

		const down = (async () => {
			throw new Error('ECONNREFUSED');
		}) as typeof fetch;
		await expect(driveTimes(origin, points, down)).rejects.toBeInstanceOf(RoutingUnavailable);

		const html = (async () => new Response('<html>')) as typeof fetch;
		await expect(driveTimes(origin, points, html)).rejects.toBeInstanceOf(RoutingUnavailable);
	});

	// The public server is shared: a household must not be able to hammer it.
	it('makes each question wait behind the last', async () => {
		const sent: number[] = [];
		const quick = (async () => {
			sent.push(Date.now());
			return new Response(JSON.stringify(table));
		}) as typeof fetch;
		await Promise.all([driveTimes(origin, points, quick), driveTimes(origin, points, quick)]);
		expect(Math.abs(sent[1] - sent[0])).toBeGreaterThanOrEqual(400);
	});
});

describe('cutting the map layers to a box', () => {
	const document = {
		coverage: { west: -25, south: 34, east: 45, north: 72 },
		roads: [
			[
				[14, 50],
				[15, 50]
			],
			[
				[2, 48],
				[3, 48]
			],
			// Starts outside the box and runs into it: kept whole.
			[
				[9, 50],
				[13.5, 50]
			]
		] as [number, number][][],
		cities: [
			['Prague', 14.42, 50.09, 1300000],
			['Paris', 2.35, 48.86, 2100000]
		] as [string, number, number, number][],
		chargers: [
			[14.5, 50.1, 'Prague Supercharger', 8],
			[2.3, 48.8, 'Paris Supercharger', 12]
		] as [number, number, string, number][]
	};

	it('reads west, south, east, north and refuses anything else', () => {
		expect(parseBox('13,49,16,51')).toEqual({ west: 13, south: 49, east: 16, north: 51 });
		expect(parseBox(null)).toBeNull();
		expect(parseBox('13,49,16')).toBeNull();
		expect(parseBox('16,49,13,51')).toBeNull();
		expect(parseBox('13,49,16,north')).toBeNull();
		expect(parseBox('13,49,400,51')).toBeNull();
	});

	it('keeps what is inside, and a road whole when any of it is', () => {
		const cut = layersIn(document, { west: 13, south: 49, east: 16, north: 51 });
		expect(cut.roads).toHaveLength(2);
		expect(cut.roads[1][0]).toEqual([9, 50]);
		expect(cut.cities.map(([name]) => name)).toEqual(['Prague']);
		expect(cut.chargers.map(([, , name]) => name)).toEqual(['Prague Supercharger']);
		expect(cut.coverage).toEqual(document.coverage);
	});
});
