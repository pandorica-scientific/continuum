// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Where to ask for a drive time, and what the answers add up to.
 *
 * A routing server answers "how long from here to THERE", not "everywhere
 * within six hours". So the area is found by asking about a grid of points
 * round the start and drawing the bands between the answers. Everything about
 * that grid is here, as arithmetic with no network and no DOM in it: which
 * points, how far apart, which of them deserve a closer look, and which
 * answers are a road and which are the sea.
 */

export interface LonLat {
	lon: number;
	lat: number;
}

/** One point of the grid: its place on the globe and its cell, counted from the start. */
export interface Sample extends LonLat {
	i: number;
	j: number;
}

/** What the routing server said about one point. */
export interface Measured {
	minutes: number;
	km: number;
	/** How far the point had to be moved to reach a road. */
	snapMetres: number;
}

/**
 * The bound on the search, not a speed anybody drives at.
 *
 * Nothing on a public road averages more than this over a whole trip measured
 * in a straight line, so a point further off than `time x this` is not worth a
 * question. Too low and the far band is cut off in a circle; too high and the
 * questions are spent on places that cannot be reached.
 */
const FASTEST_STRAIGHT_KMH = 105;

/** How many points the first pass asks about. One request carries 99 of them. */
const COARSE_POINTS = 3000;

/**
 * How many points one question to the routing server carries.
 *
 * A fact about the server: OSRM's demo answers for at most 100 coordinates in
 * a table, and one of them is the start.
 */
export const BATCH_POINTS = 99;

/** What "Fine" means: the distance between samples it works towards, in kilometres. */
export const FINE_STEP_KM = 10;

/** Kilometres in a degree of latitude. A fact about the globe. */
const KM_PER_DEGREE = 111.2;

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Great-circle distance in kilometres. */
export function kmBetween(a: LonLat, b: LonLat): number {
	const dLat = radians(b.lat - a.lat);
	const dLon = radians(b.lon - a.lon);
	const h =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLon / 2) ** 2;
	return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * The bands a travel time is drawn in, as their upper edges in minutes.
 *
 * Never more than six: a seventh colour between two neighbours stops being
 * something an eye can match to a legend.
 */
export function bandsFor(totalMinutes: number): number[] {
	const step = totalMinutes <= 180 ? 30 : totalMinutes <= 360 ? 60 : 120;
	const edges: number[] = [];
	for (let edge = step; edge < totalMinutes; edge += step) edges.push(edge);
	edges.push(totalMinutes);
	return edges;
}

export interface GridPlan {
	/** Kilometres between neighbouring samples. */
	stepKm: number;
	/** The grid runs from -n to n in both directions. */
	n: number;
	/** One step, in degrees. */
	dLat: number;
	dLon: number;
	samples: Sample[];
}

/** The key a sample's answer is filed under. */
export const cellKey = (i: number, j: number): string => `${i},${j}`;

/**
 * The first pass: an even grid over everything that could be in reach.
 *
 * The step follows the travel time, so a short trip is sampled finely and a
 * long one coarsely for the same number of questions.
 */
export function planGrid(origin: LonLat, totalMinutes: number, points = COARSE_POINTS): GridPlan {
	const reachKm = (totalMinutes / 60) * FASTEST_STRAIGHT_KMH + 20;
	const stepKm = Math.max(2, reachKm * Math.sqrt(Math.PI / points));
	const n = Math.ceil(reachKm / stepKm);
	const dLat = stepKm / KM_PER_DEGREE;
	// A degree of longitude shrinks with latitude; the grid is square on the
	// ground at the start, which is where the detail matters most.
	const dLon = stepKm / (KM_PER_DEGREE * Math.cos(radians(origin.lat)));

	const samples: Sample[] = [];
	for (let i = -n; i <= n; i++) {
		for (let j = -n; j <= n; j++) {
			const lat = origin.lat + i * dLat;
			// Past 84 degrees there are no roads and the grid's own geometry fails.
			if (Math.hypot(i, j) * stepKm > reachKm || Math.abs(lat) >= 84) continue;
			samples.push({ i, j, lat, lon: origin.lon + j * dLon });
		}
	}
	return { stepKm, n, dLat, dLon, samples };
}

/**
 * How far a sample may sit from the nearest road and still count as land.
 *
 * The routing server moves every point onto a road and answers for that. A
 * point in the Baltic is moved to the coast and reported as reachable, so an
 * answer that came from further away than this is thrown out. It tightens with
 * the step: a coarse grid has to forgive more, or it loses the countryside.
 */
export const snapLimitMetres = (stepKm: number): number => Math.max(2500, stepKm * 750);

/** How many times finer the second pass samples, or 1 when the first is fine enough. */
export function refinement(stepKm: number, targetKm = FINE_STEP_KM): number {
	const factor = Math.round(stepKm / targetKm);
	return factor >= 2 ? factor : 1;
}

/**
 * The second pass: the points between the first ones, only where it matters.
 *
 * A cell of the coarse grid is worth refining when at least one of its corners
 * is in reach. Open sea and everything clearly too far away are skipped, which
 * is what makes a fine 12-hour map 170 requests rather than 500.
 *
 * Returned in the FINE grid's own cells — the coarse point (i, j) is the fine
 * point (i·k, j·k), and those are left out because their answers are known.
 */
export function refineSamples(
	origin: LonLat,
	plan: GridPlan,
	k: number,
	inReach: (i: number, j: number) => boolean
): Sample[] {
	const fine = new Map<string, Sample>();
	for (let ci = -plan.n; ci < plan.n; ci++) {
		for (let cj = -plan.n; cj < plan.n; cj++) {
			const touched =
				inReach(ci, cj) || inReach(ci + 1, cj) || inReach(ci, cj + 1) || inReach(ci + 1, cj + 1);
			if (!touched) continue;
			for (let i = ci * k; i <= (ci + 1) * k; i++) {
				for (let j = cj * k; j <= (cj + 1) * k; j++) {
					const key = cellKey(i, j);
					if ((i % k === 0 && j % k === 0) || fine.has(key)) continue;
					fine.set(key, {
						i,
						j,
						lat: origin.lat + (i * plan.dLat) / k,
						lon: origin.lon + (j * plan.dLon) / k
					});
				}
			}
		}
	}
	return [...fine.values()];
}

export interface ReachFigures {
	/** Square kilometres inside the last band. */
	areaKm2: number;
	/** Straight-line kilometres to the farthest sample inside it. */
	farthestKm: number;
}

/**
 * The two figures the legend prints, counted from the samples themselves.
 *
 * Each sample stands for one cell of ground. The cell narrows towards the
 * pole, because the grid is even in degrees rather than in kilometres.
 */
export function reachFigures(
	origin: LonLat,
	grid: { n: number; dLat: number; dLon: number },
	minutesAt: (i: number, j: number) => number | undefined,
	totalMinutes: number
): ReachFigures {
	let areaKm2 = 0;
	let farthestKm = 0;
	const cellHeightKm = grid.dLat * KM_PER_DEGREE;
	for (let i = -grid.n; i <= grid.n; i++) {
		const lat = origin.lat + i * grid.dLat;
		const cellWidthKm = grid.dLon * KM_PER_DEGREE * Math.cos(radians(lat));
		for (let j = -grid.n; j <= grid.n; j++) {
			const minutes = i === 0 && j === 0 ? 0 : minutesAt(i, j);
			if (minutes === undefined || minutes > totalMinutes) continue;
			areaKm2 += cellHeightKm * cellWidthKm;
			const km = kmBetween(origin, { lat, lon: origin.lon + j * grid.dLon });
			if (km > farthestKm) farthestKm = km;
		}
	}
	return { areaKm2, farthestKm };
}
