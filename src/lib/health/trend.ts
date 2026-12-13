// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The geometry of one analyte over time: no DOM, so it is tested beside it.
 *
 * Two things set this chart apart from the money charts in `#lib/charts`.
 *
 * Time is real time. Blood is taken when somebody is ill or due a check-up,
 * not monthly, so the points sit at their dates and a two-year gap looks like
 * one — slots would draw last week and three years ago side by side.
 *
 * The axis does not start at zero. A money axis must, because a floor above
 * zero exaggerates every change; a lab value is read against its reference
 * band, and sodium drawn from zero is a flat line at 140 that hides the one
 * reading at 128 that mattered. So the axis covers the values and the band,
 * with headroom, and the band is drawn — the ground the eye reads against.
 */
import { niceStep } from '#lib/charts/line.ts';

export interface TrendPoint {
	on: string;
	value: number;
	low: number | null;
	high: number | null;
	flagged: boolean;
	/** "<" or ">": the value is a detection limit, drawn hollow. */
	bound: boolean;
	/** The range is the catalogue's typical one, the report having printed none. */
	typical?: boolean;
}

export interface TrendBand {
	path: string;
	/** Drawn from the catalogue's typical range rather than a printed one. */
	typical: boolean;
}

export interface TrendMarker {
	on: string;
	label: string;
	kind: 'start' | 'stop';
}

/** A stretch of time shaded behind the readings, such as while a condition lasted. */
export interface TrendSpan {
	from: string;
	/** Null while it goes on: shaded to the chart's right edge. */
	to: string | null;
}

/** A level drawn across the chart, such as where a critical zone begins. */
export interface TrendLimit {
	value: number;
	label: string;
}

export interface PlacedTrendPoint extends TrendPoint {
	x: number;
	y: number;
}

export interface TrendGeometry {
	plot: { x: number; y: number; w: number; h: number };
	points: PlacedTrendPoint[];
	/** The line through the points, oldest to newest. */
	path: string;
	/**
	 * The reference band as closed shapes, one per run of points that carry a
	 * range: a lab's range changes when the lab does, and a band drawn across a
	 * point with no range would claim one that was never printed. A run also
	 * breaks where the range stops being the report's own and becomes the
	 * catalogue's, which is drawn differently because it is a guess.
	 */
	bands: TrendBand[];
	yTicks: { value: number; y: number; label: string }[];
	xTicks: { x: number; label: string }[];
	/** `lane` is the label's row, so labels of markers close together do not overprint. */
	markers: (TrendMarker & { x: number; lane: number })[];
	/** The span's visible part, or null when it falls outside the readings' time. */
	span: { x: number; w: number } | null;
	/**
	 * The limits that fall inside the value axis. One outside it is left off
	 * rather than stretching the axis to reach it, which would flatten the
	 * readings into a line along the bottom.
	 */
	limits: (TrendLimit & { y: number })[];
}

const PAD = { left: 56, right: 24, top: 16, bottom: 34 };
const DAY = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dayNumber(iso: string): number {
	return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY;
}

/** Round numbers covering `lo`–`hi` with a little room either side. */
export function valueAxis(lo: number, hi: number, target = 4) {
	if (lo === hi) {
		const pad = Math.abs(lo) * 0.1 || 1;
		lo -= pad;
		hi += pad;
	}
	const room = (hi - lo) * 0.08;
	const step = niceStep((hi - lo + room * 2) / target);
	// Never below zero when nothing is: a negative creatinine is not a reading.
	const from = Math.max(lo >= 0 ? 0 : -Infinity, Math.floor((lo - room) / step) * step);
	const to = Math.ceil((hi + room) / step) * step;
	const ticks: number[] = [];
	for (let v = from, i = 0; v <= to + step / 2 && i < 30; v += step, i++) {
		ticks.push(Number(v.toFixed(10)));
	}
	return { min: from, max: to > from ? to : from + step, ticks, step };
}

/**
 * Month ticks across the span, thinned to fit: every 1, 2, 3, 6 or 12 months,
 * then whole multiples of years. Labelled with the year where it changes.
 */
export function timeTicks(
	fromDay: number,
	toDay: number,
	room: number
): { day: number; label: string }[] {
	const from = new Date(fromDay * DAY);
	const to = new Date(toDay * DAY);
	const months =
		(to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth() + 1;
	const fits = Math.max(2, Math.floor(room));
	const steps = [1, 2, 3, 6, 12, 24, 60, 120];
	const step = steps.find((s) => months / s <= fits) ?? 120;
	const ticks: { day: number; label: string }[] = [];
	// Walk forward from the first month inside the span to the first one on
	// the step: a month divisible by it, or a January in a year divisible by it.
	let year = from.getUTCFullYear();
	let month = from.getUTCMonth();
	const onStep = () => (step < 12 ? month % step === 0 : month === 0 && year % (step / 12) === 0);
	const advance = () => {
		month += 1;
		if (month === 12) {
			month = 0;
			year += 1;
		}
	};
	while (Date.UTC(year, month, 1) / DAY < fromDay || !onStep()) advance();
	let lastYear: number | null = null;
	for (let i = 0; i < 60; i++) {
		const day = Date.UTC(year, month, 1) / DAY;
		if (day > toDay) break;
		if (day >= fromDay) {
			const label =
				step >= 12
					? String(year)
					: month === 0 || lastYear !== year
						? `${MONTHS[month]} ${year}`
						: MONTHS[month];
			ticks.push({ day, label });
			lastYear = year;
		}
		month += step;
		year += Math.floor(month / 12);
		month %= 12;
	}
	return ticks;
}

export function trendGeometry(
	points: readonly TrendPoint[],
	markers: readonly TrendMarker[],
	width: number,
	height: number,
	format: (value: number) => string = (v) => String(v),
	limits: readonly TrendLimit[] = [],
	span: TrendSpan | null = null
): TrendGeometry {
	const plot = {
		x: PAD.left,
		y: PAD.top,
		w: Math.max(0, width - PAD.left - PAD.right),
		h: Math.max(0, height - PAD.top - PAD.bottom)
	};
	const sorted = [...points].sort((a, b) => a.on.localeCompare(b.on));
	if (sorted.length === 0 || plot.w === 0) {
		return {
			plot,
			points: [],
			path: '',
			bands: [],
			yTicks: [],
			xTicks: [],
			markers: [],
			limits: [],
			span: null
		};
	}

	// Time: the points' span, padded, and at least two months wide so a single
	// reading is a dot in the middle rather than a dot on an axis of one day.
	let fromDay = dayNumber(sorted[0].on);
	let toDay = dayNumber(sorted[sorted.length - 1].on);
	const minimumSpan = 60;
	if (toDay - fromDay < minimumSpan) {
		const middle = (fromDay + toDay) / 2;
		fromDay = middle - minimumSpan / 2;
		toDay = middle + minimumSpan / 2;
	}
	const pad = (toDay - fromDay) * 0.04;
	fromDay -= pad;
	toDay += pad;
	const xFor = (day: number) => plot.x + ((day - fromDay) / (toDay - fromDay)) * plot.w;

	// Values: the readings and every printed bound, so the band is never cut off.
	const values = sorted.flatMap((point) =>
		[point.value, point.low, point.high].filter(
			(v): v is number => v !== null && Number.isFinite(v)
		)
	);
	const axis = valueAxis(Math.min(...values), Math.max(...values), plot.h < 160 ? 3 : 4);
	const yFor = (value: number) =>
		plot.y + plot.h - ((value - axis.min) / (axis.max - axis.min)) * plot.h;

	const placed = sorted.map((point) => ({
		...point,
		x: xFor(dayNumber(point.on)),
		y: yFor(point.value)
	}));
	const path = placed
		.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
		.join(' ');

	// The band: a run of consecutive points with a range each. A run of one is
	// drawn as a short bar either side of its point, so it is still visible.
	const bands: TrendBand[] = [];
	let run: PlacedTrendPoint[] = [];
	const flush = () => {
		if (run.length === 0) return;
		const half = 10;
		const edge =
			run.length === 1
				? [
						{ ...run[0], x: run[0].x - half },
						{ ...run[0], x: run[0].x + half }
					]
				: run;
		const top = edge.map((p) => `${p.x.toFixed(1)},${yFor(p.high ?? axis.max).toFixed(1)}`);
		const bottom = [...edge]
			.reverse()
			.map((p) => `${p.x.toFixed(1)},${yFor(p.low ?? axis.min).toFixed(1)}`);
		bands.push({ path: `M${top.join(' L')} L${bottom.join(' L')} Z`, typical: !!run[0].typical });
		run = [];
	};
	for (const point of placed) {
		if (point.low === null && point.high === null) flush();
		else {
			if (run.length > 0 && !!run[0].typical !== !!point.typical) flush();
			run.push(point);
		}
	}
	flush();

	const yTicks = axis.ticks.map((value) => ({ value, y: yFor(value), label: format(value) }));
	const xTicks = timeTicks(fromDay, toDay, plot.w / 84).map((tick) => ({
		x: xFor(tick.day),
		label: tick.label
	}));
	// Each label takes the first lane whose last label it clears. The width is
	// an estimate from the character count — close enough at one type size,
	// and it keeps the geometry free of a DOM to measure text in.
	const laneEnds: number[] = [];
	const placedMarkers = markers
		.map((marker) => ({ ...marker, x: xFor(dayNumber(marker.on)) }))
		.filter((marker) => marker.x >= plot.x && marker.x <= plot.x + plot.w)
		.sort((a, b) => a.x - b.x)
		.map((marker) => {
			const width = 16 + marker.label.length * 5.6;
			let lane = laneEnds.findIndex((end) => end < marker.x);
			if (lane === -1) lane = laneEnds.length;
			laneEnds[lane] = marker.x + width;
			return { ...marker, lane };
		});

	const placedLimits = limits
		.filter((limit) => limit.value >= axis.min && limit.value <= axis.max)
		.map((limit) => ({ ...limit, y: yFor(limit.value) }));

	// Clipped to the plot: a condition that began years before the first
	// reading shades from the left edge, one still going to the right.
	let placedSpan: TrendGeometry['span'] = null;
	if (span) {
		const left = Math.max(plot.x, xFor(dayNumber(span.from)));
		const right = Math.min(plot.x + plot.w, span.to ? xFor(dayNumber(span.to)) : Infinity);
		if (right > left) placedSpan = { x: left, w: right - left };
	}

	return {
		plot,
		points: placed,
		path,
		bands,
		yTicks,
		xTicks,
		markers: placedMarkers,
		limits: placedLimits,
		span: placedSpan
	};
}

/** Which point the pointer is nearest, by x alone. */
export function nearestPoint(points: readonly { x: number }[], x: number): number | null {
	let best: number | null = null;
	let distance = Infinity;
	points.forEach((point, i) => {
		const d = Math.abs(point.x - x);
		if (d < distance) {
			distance = d;
			best = i;
		}
	});
	return best;
}
