// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
	nearestPoint,
	timeTicks,
	trendGeometry,
	valueAxis,
	type TrendPoint
} from '#lib/health/trend.ts';

const point = (
	on: string,
	value: number,
	low: number | null = 3.9,
	high: number | null = 5.6
): TrendPoint => ({
	on,
	value,
	low,
	high,
	flagged: high !== null && value > high,
	bound: false
});

describe('valueAxis', () => {
	it('covers the values without dragging the floor to zero', () => {
		const axis = valueAxis(128, 146);
		expect(axis.min).toBeGreaterThan(100);
		expect(axis.min).toBeLessThanOrEqual(128);
		expect(axis.max).toBeGreaterThanOrEqual(146);
	});

	it('never goes negative for values that are not', () => {
		expect(valueAxis(0.1, 0.9).min).toBe(0);
	});

	it('gives a flat series some height', () => {
		const axis = valueAxis(5, 5);
		expect(axis.max).toBeGreaterThan(axis.min);
	});
});

describe('timeTicks', () => {
	const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

	it('labels months, with the year where it changes', () => {
		const ticks = timeTicks(day('2024-11-10'), day('2025-03-20'), 10);
		expect(ticks.map((t) => t.label)).toEqual(['Dec 2024', 'Jan 2025', 'Feb', 'Mar']);
	});

	it('thins to years over a long span', () => {
		const ticks = timeTicks(day('2015-05-01'), day('2025-05-01'), 8);
		expect(ticks.every((t) => /^\d{4}$/.test(t.label))).toBe(true);
		expect(ticks.length).toBeLessThanOrEqual(8);
	});
});

describe('trendGeometry', () => {
	it('places points by date, not by index', () => {
		const g = trendGeometry(
			[point('2023-01-01', 5), point('2023-01-31', 5.2), point('2025-01-01', 6.1)],
			[],
			800,
			260
		);
		const [a, b, c] = g.points;
		// A month and two years apart: the second gap is far wider.
		expect(c.x - b.x).toBeGreaterThan((b.x - a.x) * 10);
		expect(g.path.startsWith('M')).toBe(true);
	});

	it('keeps the band in view and breaks it where no range was printed', () => {
		const g = trendGeometry(
			[
				point('2024-01-01', 5),
				point('2024-03-01', 5.1),
				point('2024-06-01', 5.3, null, null),
				point('2024-09-01', 6.2)
			],
			[],
			800,
			260
		);
		expect(g.bands).toHaveLength(2);
		const top = Math.min(...g.yTicks.map((t) => t.y));
		const bottom = Math.max(...g.yTicks.map((t) => t.y));
		for (const p of g.points) {
			expect(p.y).toBeGreaterThanOrEqual(top);
			expect(p.y).toBeLessThanOrEqual(bottom);
		}
	});

	it('starts a new band where the range becomes the typical one from the catalogue', () => {
		const typical = (on: string, value: number) => ({ ...point(on, value), typical: true });
		const g = trendGeometry(
			[
				point('2024-01-01', 5),
				point('2024-03-01', 5.1),
				typical('2024-06-01', 5.3),
				typical('2024-09-01', 6.2)
			],
			[],
			800,
			260
		);
		expect(g.bands.map((b) => b.typical)).toEqual([false, true]);
	});

	it('draws a single reading in the middle', () => {
		const g = trendGeometry([point('2024-05-01', 5)], [], 800, 260);
		expect(g.points[0].x).toBeCloseTo(g.plot.x + g.plot.w / 2, 0);
	});

	it('keeps only the markers inside the span', () => {
		const g = trendGeometry(
			[point('2024-01-01', 5), point('2024-12-01', 5)],
			[
				{ on: '2024-06-01', label: 'Metformin', kind: 'start' },
				{ on: '2019-06-01', label: 'Old', kind: 'stop' }
			],
			800,
			260
		);
		expect(g.markers.map((m) => m.label)).toEqual(['Metformin']);
	});

	it('stacks the labels of markers on the same day instead of overprinting them', () => {
		const g = trendGeometry(
			[point('2024-01-01', 5), point('2024-12-01', 5)],
			[
				{ on: '2024-06-01', label: 'Euthyrox 50 µg', kind: 'stop' },
				{ on: '2024-06-01', label: 'Euthyrox 75 µg', kind: 'start' },
				{ on: '2024-11-20', label: 'Vitamin D3', kind: 'start' }
			],
			800,
			260
		);
		expect(g.markers.map((m) => m.lane)).toEqual([0, 1, 0]);
	});

	it('shades a span between its dates, clipped to the plot', () => {
		const points = [point('2024-01-01', 5), point('2024-12-01', 5)];
		const shade = (from: string, to: string | null) =>
			trendGeometry(points, [], 800, 260, String, [], { from, to }).span;
		const g = trendGeometry(points, [], 800, 260);
		const inside = shade('2024-03-01', '2024-06-01')!;
		expect(inside.x).toBeGreaterThan(g.plot.x);
		expect(inside.x + inside.w).toBeLessThan(g.plot.x + g.plot.w);
		// Began before the first reading and still going: edge to edge.
		expect(shade('2019-01-01', null)).toEqual({ x: g.plot.x, w: g.plot.w });
		// Over and done before the first reading: nothing to shade.
		expect(shade('2019-01-01', '2019-03-01')).toBeNull();
		expect(g.span).toBeNull();
	});

	it('draws nothing for nothing', () => {
		expect(trendGeometry([], [], 800, 260).points).toEqual([]);
	});
});

describe('trend limits', () => {
	it('draws a limit only where it falls inside the value axis', () => {
		const g = trendGeometry(
			[point('2024-01-01', 5.0), point('2024-06-01', 6.2)],
			[],
			600,
			300,
			String,
			[
				{ value: 6.0, label: 'near' },
				{ value: 25, label: 'far' }
			]
		);
		expect(g.limits.map((l) => l.label)).toEqual(['near']);
		expect(g.limits[0].y).toBeGreaterThan(g.plot.y);
		expect(g.limits[0].y).toBeLessThan(g.plot.y + g.plot.h);
		// The far one did not stretch the axis to reach it.
		expect(Math.max(...g.yTicks.map((t) => t.value))).toBeLessThan(25);
	});
});

describe('nearestPoint', () => {
	it('finds the closest by x', () => {
		expect(nearestPoint([{ x: 10 }, { x: 50 }, { x: 90 }], 60)).toBe(1);
		expect(nearestPoint([], 60)).toBeNull();
	});
});
