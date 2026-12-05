// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Two more ways a set of results is worth a look, beside the rules and trends
 * of `patterns.ts`:
 *
 * - **outside**: the latest reading of a test is below or above the range it
 *   was held against, with what that side usually means, and "ask soon" past
 *   a laboratory critical value.
 * - **pairs**: two tests that physiology ties together, read across the two
 *   latest days both were measured. Partners can move together, one can move
 *   while the other stays put, or they can move against each other; each says
 *   something only where the data gives it a text.
 *
 * Whether a test "moved" is decided by its reference change value: the change
 * between two of one person's results that day-to-day biological variation
 * and the analyser's imprecision would not explain, 95 % two-sided. A test
 * with no such figure never counts as having moved, so a pair needing it stays
 * silent rather than guessing.
 */
import type { Finding, Reading, Severity } from './patterns';

/**
 * Where published critical-value lists put a limit, in the canonical unit:
 * `from` is the one nearest the reference range, `to` the farthest. Lists
 * differ by country, by the patients a lab serves and by method, so this is a
 * span to show, not a single line to act on.
 */
export interface CriticalSpan {
	from: number;
	to: number;
}

export interface OutsideText {
	title: string;
	says: string;
	severity: 'info' | 'attention';
	critical?: CriticalSpan | null;
	sources: readonly string[];
}

export interface OutsideDef {
	key: string;
	low: OutsideText | null;
	high: OutsideText | null;
}

/** Significant rise and fall between two results, in per cent. */
export interface Variation {
	rcvUp: number;
	rcvDown: number;
}

export interface PairText {
	title: string;
	says: string;
	severity: Severity;
}

export interface PairDef {
	id: string;
	a: string;
	b: string;
	relation: 'positive' | 'negative';
	why: string;
	/** How far apart two readings may be and still count as one day's pair. */
	windowDays: number;
	together?:
		(PairText & { require: 'one_outside' | 'both_outside'; towards?: Direction | null }) | null;
	/**
	 * One moved, its partner stayed put. `require: 'one_outside'` (the default)
	 * wants the one that moved to be outside its range now, so drift within
	 * range says nothing; `'none'` is for splits whose source is the point.
	 */
	aAlone?: (PairText & { direction?: Direction | null; require?: AloneRequire }) | null;
	bAlone?: (PairText & { direction?: Direction | null; require?: AloneRequire }) | null;
	/** Both moved against the relation; `'one_outside'` wants either outside its range now. */
	opposite?: (PairText & { require?: AloneRequire }) | null;
	strength: 'strong' | 'moderate' | 'weak';
	sources: readonly string[];
}

export type Direction = 'up' | 'down';
type AloneRequire = 'one_outside' | 'none';

const DAY_MS = 86_400_000;
const days = (a: string, b: string) =>
	Math.abs(Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS;

export function sideOf(reading: Reading): 'low' | 'high' | null {
	// "<20" proves only that it is under 20: low if 20 is under the range, never
	// high. ">300" the other way round.
	const upperBound = reading.comparator === '<' || reading.comparator === '<=';
	const lowerBound = reading.comparator === '>' || reading.comparator === '>=';
	if (!lowerBound && reading.low !== null && reading.value < reading.low) return 'low';
	if (!upperBound && reading.high !== null && reading.value > reading.high) return 'high';
	return null;
}

/** The latest reading of a test against what its side of the range means. */
export function outsideFinding(def: OutsideDef, latest: Reading | undefined): Finding | null {
	if (!latest) return null;
	const side = sideOf(latest);
	const text = side ? def[side] : null;
	if (!side || !text) return null;
	const span = text.critical;
	const critical = span && (side === 'low' ? latest.value <= span.from : latest.value >= span.from);
	return {
		id: `${def.key}_${side}`,
		kind: 'outside',
		title: text.title,
		severity: critical ? 'prompt' : text.severity,
		says: text.says,
		critical: critical ? { side, ...span } : undefined,
		on: latest.on,
		values: [{ key: def.key, value: latest.value, on: latest.on }],
		medicines: [],
		sources: text.sources
	};
}

/**
 * Up, down, or null for a change no bigger than the test's own noise. Null
 * too when the test has no reference change value or the earlier result is
 * not positive.
 */
export function moved(
	from: number,
	to: number,
	variation: Variation | undefined
): Direction | null {
	if (!variation || from <= 0) return null;
	const change = (to / from - 1) * 100;
	if (change > variation.rcvUp) return 'up';
	if (-change > variation.rcvDown) return 'down';
	return null;
}

/**
 * The days both tests were measured, newest last: each reading of `a` with
 * the nearest reading of `b` no more than `windowDays` away.
 */
function pairedDays(
	a: readonly Reading[],
	b: readonly Reading[],
	windowDays: number
): { a: Reading; b: Reading }[] {
	const out: { a: Reading; b: Reading }[] = [];
	for (const ra of a) {
		let best: Reading | null = null;
		for (const rb of b) {
			const gap = days(ra.on, rb.on);
			if (gap <= windowDays && (!best || gap < days(ra.on, best.on))) best = rb;
		}
		if (best && !out.some((p) => p.b === best)) out.push({ a: ra, b: best });
	}
	return out;
}

const flip = (d: Direction): Direction => (d === 'up' ? 'down' : 'up');

export function pairFinding(
	def: PairDef,
	seriesA: readonly Reading[] | undefined,
	seriesB: readonly Reading[] | undefined,
	variation: (key: string) => Variation | undefined
): Finding | null {
	if (!seriesA?.length || !seriesB?.length) return null;
	const paired = pairedDays(seriesA, seriesB, def.windowDays);
	if (paired.length < 2) return null;
	const [before, now] = paired.slice(-2);
	// About now: the newest pair has to be each test's newest reading.
	if (now.a !== seriesA.at(-1) || now.b !== seriesB.at(-1)) return null;

	// A bound is not a value to measure a change from or to.
	const change = (from: Reading, to: Reading, v: Variation | undefined) =>
		from.comparator || to.comparator ? null : moved(from.value, to.value, v);
	const da = change(before.a, now.a, variation(def.a));
	const db = change(before.b, now.b, variation(def.b));
	const expected = (d: Direction) => (def.relation === 'positive' ? d : flip(d));

	let text: PairText | null = null;
	let which = '';
	if (da && db && db === expected(da)) {
		const t = def.together;
		const outside = [sideOf(now.a), sideOf(now.b)].filter(Boolean).length;
		const enough = t?.require === 'both_outside' ? outside === 2 : outside >= 1;
		if (t && enough && (!t.towards || t.towards === da)) [text, which] = [t, 'together'];
	} else if (da && db) {
		const t = def.opposite;
		const outside = sideOf(now.a) !== null || sideOf(now.b) !== null;
		if (t && (t.require === 'none' || outside)) [text, which] = [t, 'opposite'];
	} else if (da || db) {
		const [key, t, dir, reading] = da
			? ([def.a, def.aAlone, da, now.a] as const)
			: ([def.b, def.bAlone, db!, now.b] as const);
		const outside = sideOf(reading) !== null;
		if (t && (!t.direction || t.direction === dir) && (t.require === 'none' || outside)) {
			[text, which] = [t, `${key}_alone`];
		}
	}
	if (!text) return null;

	// Null where the earlier value is zero: no percentage to give.
	const fraction = (from: Reading, to: Reading) =>
		from.value > 0 ? to.value / from.value - 1 : undefined;
	return {
		id: `${def.id}_${which}`,
		kind: 'pair',
		title: text.title,
		severity: text.severity,
		says: text.says,
		on: now.a.on > now.b.on ? now.a.on : now.b.on,
		values: [
			{
				key: def.a,
				value: now.a.value,
				on: now.a.on,
				change: fraction(before.a, now.a),
				since: before.a.on
			},
			{
				key: def.b,
				value: now.b.value,
				on: now.b.on,
				change: fraction(before.b, now.b),
				since: before.b.on
			}
		],
		medicines: [],
		sources: def.sources
	};
}
