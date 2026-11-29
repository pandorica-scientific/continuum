// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * One drive-time map, from a pin to its bands.
 *
 * The order of work, with the network handed in as `ask` so that all of it
 * runs in a test with no server: a coarse pass over everything that could be
 * in reach, the picture that makes, and — when detail was asked for — a
 * second pass over the cells that turned out to matter.
 *
 * Nothing here knows what a browser is. The dialog supplies `ask`, hears about
 * progress, and is told when to give up.
 */
import { bandAreas, type BandArea } from './contour';
import { chargerWithin, evMinutes, lastLegKm, type EvModel } from './ev';
import {
	BATCH_POINTS,
	bandsFor,
	cellKey,
	planGrid,
	reachFigures,
	refineSamples,
	refinement,
	snapLimitMetres,
	type LonLat,
	type Measured,
	type ReachFigures,
	type Sample
} from './grid';

export interface ReachPicture {
	bands: BandArea[];
	figures: ReachFigures;
	/** Kilometres between the samples this picture was drawn from. */
	stepKm: number;
}

export interface SurveyRequest {
	origin: LonLat;
	totalMinutes: number;
	/** `'fine'` adds the second pass. */
	detail: 'normal' | 'fine';
	/** The electric car, with the chargers it may stop at. Absent for a fuel car. */
	electric?: { model: EvModel; chargers: readonly LonLat[] };
	/** Drive times for up to `BATCH_POINTS` points, in the order given. */
	ask: (points: LonLat[]) => Promise<(Measured | null)[]>;
	/** Called before each question: which pass, and how far through it. */
	onProgress?: (pass: 'coarse' | 'fine', done: number, total: number) => void;
	/** The coarse picture, handed over before the fine pass starts. */
	onCoarse?: (picture: ReachPicture) => void;
	/** Asked between questions; true abandons the survey. */
	cancelled?: () => boolean;
}

interface Answer {
	minutes: number;
	snapMetres: number;
}

/**
 * Ask about every sample, a batch at a time, and keep what came back.
 *
 * The electric car's charging time is added here, per answer, because it
 * depends on the distance the routing server reports for that one point.
 * False when the survey was cancelled part way.
 */
async function measure(
	request: SurveyRequest,
	samples: Sample[],
	pass: 'coarse' | 'fine',
	into: Map<string, Answer>
): Promise<boolean> {
	const total = Math.ceil(samples.length / BATCH_POINTS);
	for (let at = 0, done = 0; at < samples.length; at += BATCH_POINTS, done++) {
		if (request.cancelled?.()) return false;
		request.onProgress?.(pass, done, total);
		const batch = samples.slice(at, at + BATCH_POINTS);
		const answers = await request.ask(batch.map(({ lon, lat }) => ({ lon, lat })));
		batch.forEach((sample, index) => {
			const answer = answers[index];
			if (!answer) return;
			let minutes = answer.minutes;
			if (request.electric) {
				const { model, chargers } = request.electric;
				// Only worth looking for a charger when one is needed.
				const near =
					answer.km > model.firstLegKm && chargerWithin(sample, chargers, lastLegKm(model));
				minutes = evMinutes(minutes, answer.km, near, model);
			}
			if (Number.isFinite(minutes)) {
				into.set(cellKey(sample.i, sample.j), { minutes, snapMetres: answer.snapMetres });
			}
		});
	}
	return !request.cancelled?.();
}

/** The picture a set of answers makes, keeping only those close enough to a road. */
function picture(
	request: SurveyRequest,
	grid: { n: number; dLat: number; dLon: number },
	stepKm: number,
	answerAt: (i: number, j: number) => Answer | undefined,
	bands: number[]
): ReachPicture {
	const limit = snapLimitMetres(stepKm);
	const minutesAt = (i: number, j: number): number | undefined => {
		const answer = answerAt(i, j);
		return answer && answer.snapMetres <= limit ? answer.minutes : undefined;
	};
	return {
		bands: bandAreas(request.origin, grid, minutesAt, bands),
		figures: reachFigures(request.origin, grid, minutesAt, request.totalMinutes),
		stepKm
	};
}

/** The whole map, or null when it was cancelled before it finished. */
export async function survey(request: SurveyRequest): Promise<ReachPicture | null> {
	const bands = bandsFor(request.totalMinutes);
	const plan = planGrid(request.origin, request.totalMinutes);

	const coarse = new Map<string, Answer>();
	if (!(await measure(request, plan.samples, 'coarse', coarse))) return null;
	const first = picture(request, plan, plan.stepKm, (i, j) => coarse.get(cellKey(i, j)), bands);

	const k = request.detail === 'fine' ? refinement(plan.stepKm) : 1;
	if (k === 1) return first;
	request.onCoarse?.(first);

	// A cell is worth a closer look when a corner of it is on land and in reach.
	const coarseLimit = snapLimitMetres(plan.stepKm);
	const inReach = (i: number, j: number): boolean => {
		const answer = coarse.get(cellKey(i, j));
		return (
			answer !== undefined &&
			answer.snapMetres <= coarseLimit &&
			answer.minutes < request.totalMinutes
		);
	};

	const fine = new Map<string, Answer>();
	const extra = refineSamples(request.origin, plan, k, inReach);
	if (!(await measure(request, extra, 'fine', fine))) return null;

	// The coarse answers are fine answers too, at every k-th cell. They are
	// judged again by the finer grid's stricter road test inside `picture`: a
	// point 20 km out to sea passes a 40 km grid and must not pass a 10 km one.
	const answerAt = (i: number, j: number): Answer | undefined =>
		i % k === 0 && j % k === 0 ? coarse.get(cellKey(i / k, j / k)) : fine.get(cellKey(i, j));

	return picture(
		request,
		{ n: plan.n * k, dLat: plan.dLat / k, dLon: plan.dLon / k },
		plan.stepKm / k,
		answerAt,
		bands
	);
}
