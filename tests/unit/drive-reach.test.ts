// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * How far a car gets: which points are asked about, what an electric car adds,
 * and what the answers are drawn as. All of it runs against a made-up routing
 * server — a car that drives at a steady speed in a straight line — so every
 * expectation below can be worked out by hand.
 */
import { describe, expect, it } from 'vitest';
import {
	BATCH_POINTS,
	bandsFor,
	kmBetween,
	planGrid,
	refineSamples,
	refinement,
	snapLimitMetres,
	type LonLat,
	type Measured
} from '#lib/life/reach/grid.ts';
import { chargerWithin, evMinutes, evModel, lastLegKm, type EvCar } from '#lib/life/reach/ev.ts';
import { bandAreas } from '#lib/life/reach/contour.ts';
import { survey } from '#lib/life/reach/survey.ts';
import { boxOf, durationLabel, placeLabels, zoomToFit } from '#lib/life/reach/draw.ts';

const PRAGUE: LonLat = { lon: 14.42, lat: 50.09 };

/** A car that covers `kmh` in a straight line, on roads that are everywhere. */
const steadyCar =
	(origin: LonLat, kmh: number, asked?: LonLat[][]) =>
	async (points: LonLat[]): Promise<(Measured | null)[]> => {
		asked?.push(points);
		return points.map((point) => {
			const km = kmBetween(origin, point);
			return { km, minutes: (km / kmh) * 60, snapMetres: 0 };
		});
	};

const car: EvCar = {
	rangeKm: 400,
	startPercent: 90,
	minPercent: 10,
	maxPercent: 80,
	chargeMinutes: 28,
	stopMinutes: 5
};

describe('the bands a travel time is drawn in', () => {
	it('ends on the time asked for, whatever the step', () => {
		expect(bandsFor(30)).toEqual([30]);
		expect(bandsFor(150)).toEqual([30, 60, 90, 120, 150]);
		expect(bandsFor(300)).toEqual([60, 120, 180, 240, 300]);
		expect(bandsFor(720)).toEqual([120, 240, 360, 480, 600, 720]);
	});

	// A seventh colour between two neighbours cannot be matched to a legend.
	it('never draws more than six', () => {
		for (let minutes = 30; minutes <= 720; minutes += 30) {
			expect(bandsFor(minutes).length, `${minutes} min`).toBeLessThanOrEqual(6);
		}
	});
});

describe('the grid of points asked about', () => {
	it('spends about the same number of questions on a short drive as a long one', () => {
		const short = planGrid(PRAGUE, 60);
		const long = planGrid(PRAGUE, 720);
		expect(short.stepKm).toBeLessThan(long.stepKm);
		for (const plan of [short, long]) {
			expect(plan.samples.length).toBeGreaterThan(2500);
			expect(plan.samples.length).toBeLessThan(3500);
		}
	});

	it('is square on the ground at the start', () => {
		const plan = planGrid(PRAGUE, 240);
		const north = { lon: PRAGUE.lon, lat: PRAGUE.lat + plan.dLat };
		const east = { lon: PRAGUE.lon + plan.dLon, lat: PRAGUE.lat };
		expect(kmBetween(PRAGUE, north)).toBeCloseTo(plan.stepKm, 0);
		expect(kmBetween(PRAGUE, east)).toBeCloseTo(plan.stepKm, 0);
	});

	it('asks nothing about the ice cap', () => {
		const plan = planGrid({ lon: 20, lat: 80 }, 720);
		expect(plan.samples.every((sample) => Math.abs(sample.lat) < 84)).toBe(true);
	});

	// A coarse grid has to forgive more, or it loses the countryside.
	it('lets a sample sit further from a road the coarser the grid is', () => {
		expect(snapLimitMetres(40)).toBeGreaterThan(snapLimitMetres(10));
		expect(snapLimitMetres(1)).toBe(2500);
	});
});

describe('the second, finer pass', () => {
	it('is skipped when the first is already fine enough', () => {
		expect(refinement(11)).toBe(1);
		expect(refinement(41)).toBe(4);
	});

	it('samples only the cells that touch what is in reach, and never a point twice', () => {
		const plan = planGrid(PRAGUE, 720);
		// Only one coarse point is in reach: the start.
		const extra = refineSamples(PRAGUE, plan, 4, (i, j) => i === 0 && j === 0);
		// The four cells round it are 9 x 9 fine points, less the 9 coarse ones.
		expect(extra.length).toBe(81 - 9);
		expect(new Set(extra.map((s) => `${s.i},${s.j}`)).size).toBe(extra.length);
		expect(extra.every((s) => Math.abs(s.i) <= 4 && Math.abs(s.j) <= 4)).toBe(true);
	});

	it('asks nothing where nothing is in reach', () => {
		const plan = planGrid(PRAGUE, 720);
		expect(refineSamples(PRAGUE, plan, 4, () => false)).toEqual([]);
	});
});

describe('what an electric car adds', () => {
	const model = evModel(car)!;

	it('reads the three distances off the car', () => {
		expect(model.firstLegKm).toBeCloseTo(320);
		expect(model.fullLegKm).toBeCloseTo(280);
		expect(model.kmPerMinute).toBeCloseTo(10);
	});

	it('refuses figures that describe no car', () => {
		expect(evModel({ ...car, rangeKm: 0 })).toBeNull();
		expect(evModel({ ...car, maxPercent: 10 })).toBeNull();
		expect(evModel({ ...car, chargeMinutes: Number.NaN })).toBeNull();
	});

	it('adds nothing inside the first charge', () => {
		expect(evMinutes(180, 300, false, model)).toBe(180);
	});

	it('charges for every kilometre past it, and counts the stops', () => {
		// 100 km past the first charge: 10 minutes at the charger and one stop.
		expect(evMinutes(300, 420, true, model)).toBeCloseTo(300 + 10 + 5);
		// 400 km past it is two legs: 40 minutes and two stops.
		expect(evMinutes(500, 720, true, model)).toBeCloseTo(500 + 40 + 10);
	});

	it('cannot go past the first charge without a charger to stop at', () => {
		expect(evMinutes(300, 420, false, model)).toBe(Infinity);
	});

	it('finds a charger by distance, not by latitude alone', () => {
		const berlin = { lon: 13.4, lat: 52.52 };
		expect(chargerWithin(PRAGUE, [berlin], 300)).toBe(true);
		expect(chargerWithin(PRAGUE, [berlin], 200)).toBe(false);
		// Same latitude as Prague, a third of the way round the world.
		expect(chargerWithin(PRAGUE, [{ lon: 140, lat: 50.09 }], lastLegKm(model))).toBe(false);
	});
});

describe('the outlines the map draws', () => {
	const grid = { n: 10, dLat: 0.1, dLon: 0.1 };
	/** Ten minutes per cell out from the middle. */
	const cone = (i: number, j: number): number => Math.hypot(i, j) * 10;

	it('gives each band the whole area inside it, the nearer inside the farther', () => {
		const [near, far] = bandAreas(PRAGUE, grid, cone, [30, 60]);
		const nearBox = boxOf(near.outlines)!;
		const farBox = boxOf(far.outlines)!;
		expect(farBox.west).toBeLessThan(nearBox.west);
		expect(farBox.north).toBeGreaterThan(nearBox.north);
		// Three cells out, a tenth of a degree each, centred on the start.
		expect(nearBox.east - PRAGUE.lon).toBeCloseTo(0.3, 1);
		expect(PRAGUE.lat - nearBox.south).toBeCloseTo(0.3, 1);
	});

	it('draws nothing where nothing was answered', () => {
		const [only] = bandAreas(PRAGUE, grid, () => undefined, [60]);
		// The start itself is always known, so there is one small outline round it.
		const box = boxOf(only.outlines)!;
		expect(box.east - box.west).toBeLessThan(0.3);
	});
});

describe('a whole survey', () => {
	it('finds the circle a steady car draws', async () => {
		const found = await survey({
			origin: PRAGUE,
			totalMinutes: 120,
			detail: 'normal',
			ask: steadyCar(PRAGUE, 60)
		});
		// Two hours at 60 km/h is a circle of radius 120 km.
		expect(found!.figures.farthestKm).toBeGreaterThan(110);
		expect(found!.figures.farthestKm).toBeLessThanOrEqual(120);
		expect(found!.figures.areaKm2).toBeGreaterThan(Math.PI * 120 ** 2 * 0.9);
		expect(found!.figures.areaKm2).toBeLessThan(Math.PI * 120 ** 2 * 1.1);
		expect(found!.bands.map((band) => band.minutes)).toEqual([30, 60, 90, 120]);
	});

	it('never asks about more points at once than the routing server takes', async () => {
		const asked: LonLat[][] = [];
		await survey({
			origin: PRAGUE,
			totalMinutes: 240,
			detail: 'normal',
			ask: steadyCar(PRAGUE, 80, asked)
		});
		expect(Math.max(...asked.map((batch) => batch.length))).toBe(BATCH_POINTS);
	});

	it('throws out an answer that was moved a long way to reach a road', async () => {
		const found = await survey({
			origin: PRAGUE,
			totalMinutes: 120,
			detail: 'normal',
			// Every point is "in the sea": the server answers for the coast.
			ask: async (points) => points.map(() => ({ km: 10, minutes: 10, snapMetres: 50_000 }))
		});
		expect(found!.figures.farthestKm).toBe(0);
	});

	it('hands over the coarse picture, then a finer one, when detail is asked for', async () => {
		const coarse: number[] = [];
		const asked: LonLat[][] = [];
		const found = await survey({
			origin: PRAGUE,
			totalMinutes: 720,
			detail: 'fine',
			ask: steadyCar(PRAGUE, 20, asked),
			onCoarse: (picture) => coarse.push(picture.stepKm)
		});
		expect(coarse).toHaveLength(1);
		expect(found!.stepKm).toBeLessThan(coarse[0] / 3);
		expect(found!.stepKm).toBeCloseTo(10, 0);
		// A slow car reaches little of what the grid covers, so the fine pass is
		// far smaller than sampling everything that finely would be.
		const firstPass = Math.ceil(planGrid(PRAGUE, 720).samples.length / BATCH_POINTS);
		expect(asked.length - firstPass).toBeLessThan(firstPass * 3);
	});

	it('does not refine a drive that is already sampled finely', async () => {
		let handed = 0;
		const found = await survey({
			origin: PRAGUE,
			totalMinutes: 120,
			detail: 'fine',
			ask: steadyCar(PRAGUE, 60),
			onCoarse: () => handed++
		});
		expect(handed).toBe(0);
		expect(found!.stepKm).toBeLessThan(10);
	});

	it('stops when it is told to, and says so by returning nothing', async () => {
		let questions = 0;
		const found = await survey({
			origin: PRAGUE,
			totalMinutes: 240,
			detail: 'normal',
			ask: (points) => {
				questions++;
				return steadyCar(PRAGUE, 80)(points);
			},
			cancelled: () => questions >= 3
		});
		expect(found).toBeNull();
		expect(questions).toBe(3);
	});

	it('keeps an electric car inside its first charge where there is nowhere to stop', async () => {
		const model = evModel(car)!;
		const found = await survey({
			origin: PRAGUE,
			totalMinutes: 480,
			detail: 'normal',
			electric: { model, chargers: [] },
			ask: steadyCar(PRAGUE, 100)
		});
		expect(found!.figures.farthestKm).toBeLessThanOrEqual(model.firstLegKm);
		expect(found!.figures.farthestKm).toBeGreaterThan(model.firstLegKm - 40);
	});

	it('lets it go further with chargers, and no further than a fuel car', async () => {
		const model = evModel(car)!;
		const everywhere = planGrid(PRAGUE, 480).samples;
		const electric = await survey({
			origin: PRAGUE,
			totalMinutes: 480,
			detail: 'normal',
			electric: { model, chargers: everywhere },
			ask: steadyCar(PRAGUE, 100)
		});
		const fuel = await survey({
			origin: PRAGUE,
			totalMinutes: 480,
			detail: 'normal',
			ask: steadyCar(PRAGUE, 100)
		});
		expect(electric!.figures.farthestKm).toBeGreaterThan(model.firstLegKm);
		expect(electric!.figures.farthestKm).toBeLessThan(fuel!.figures.farthestKm);
	});
});

describe('what the map is told to draw', () => {
	it('writes a duration the way a person says it', () => {
		expect(durationLabel(30)).toBe('30 min');
		expect(durationLabel(120)).toBe('2 h');
		expect(durationLabel(150)).toBe('2 h 30 min');
	});

	it('names the biggest city in a patch of the map and not its neighbours', () => {
		const frame = { width: 960, height: 560 };
		const placed = placeLabels(
			[
				{ name: 'Big', x: 100, y: 100 },
				{ name: 'Suburb', x: 110, y: 102 },
				{ name: 'Elsewhere', x: 500, y: 300 },
				{ name: 'Off the map', x: 2000, y: 100 }
			],
			frame,
			10
		);
		expect(placed.map((label) => label.name)).toEqual(['Big', 'Elsewhere']);
	});

	it('writes no more names than it was allowed', () => {
		const many = Array.from({ length: 50 }, (_, at) => ({
			name: `Town ${at}`,
			x: 20 + (at % 10) * 96,
			y: 20 + Math.floor(at / 10) * 26
		}));
		expect(placeLabels(many, { width: 2000, height: 2000 }, 7)).toHaveLength(7);
	});

	it('zooms to show a box whole and centred, within the zoom it is allowed', () => {
		const frame = { width: 960, height: 560 };
		const zoom = zoomToFit(
			[
				[400, 200],
				[500, 250]
			],
			frame,
			64
		);
		// The box's centre lands on the frame's centre.
		expect(450 * zoom.k + zoom.tx).toBeCloseTo(480);
		expect(225 * zoom.k + zoom.ty).toBeCloseTo(280);
		// And the box fits, with room round it.
		expect(100 * zoom.k).toBeLessThan(960);
		expect(50 * zoom.k).toBeLessThan(560);
		// A box the size of a street does not zoom past the limit.
		expect(
			zoomToFit(
				[
					[400, 200],
					[400.01, 200.01]
				],
				frame,
				64
			).k
		).toBe(64);
	});
});
