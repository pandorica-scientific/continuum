// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * What a person's results say together that none of them says alone.
 *
 * Four things, all worked out from confirmed readings and never stored:
 *
 * - **Derived values** — a corrected calcium, an eGFR, a non-HDL cholesterol —
 *   computed from readings taken the same day, and charted like a test.
 * - **Rules** — combinations a clinician would notice: TSH high with FT4 low,
 *   calcium high with phosphate low. Each is written in `#lib/health/expr.ts`
 *   against the latest value of each test, and fires only when every value it
 *   needs was measured close enough in time to belong together.
 * - **Medication** — a rule can require a medicine, or stand down because one
 *   explains the picture, and a reading a medicine is known to move says so.
 * - **Trends** — a slow fall in eGFR, a ferritin dropping report by report:
 *   what is only visible across readings.
 *
 * None of it is a diagnosis, and the wording in the data never claims to be:
 * it says what a combination is often seen with, and that it is worth asking
 * about. The data — thresholds, formulas, medicine names — lives in
 * `pattern-data.ts`, each item with the guideline it came from; this module is
 * only the arithmetic, so it can be tested without any of it.
 */
import {
	outsideFinding,
	pairFinding,
	type OutsideDef,
	type PairDef,
	type Variation
} from './movement';
import { evaluate, namesIn, parse, type Node, type Value } from './expr';
import type { RangeRule, Sex } from './catalogue';
import { typicalRange } from './ranges';

export type Severity = 'info' | 'attention' | 'prompt';

export interface DerivedDef {
	key: string;
	name: string;
	unit: string;
	decimals: number;
	/** Readings the formula needs; all must fall within `windowDays` of each other. */
	inputs: readonly string[];
	windowDays: number;
	formula: string;
	/** When the formula holds at all, e.g. Friedewald only below 4.5 mmol/L of triglycerides. */
	validIf?: string;
	ranges?: readonly RangeRule[];
	note?: string;
	sources: readonly string[];
}

export interface MedicationCondition {
	allOf?: readonly string[];
	anyOf?: readonly string[];
}

export interface RuleDef {
	id: string;
	title: string;
	severity: Severity;
	/** Tests or derived values that must all have been measured. */
	inputs: readonly string[];
	/** Read when present; a comparison on one that is missing is unknown. */
	optionalInputs?: readonly string[];
	when: string;
	/** The most days between the oldest and newest reading the rule reads. */
	windowDays: number;
	/** Medicine classes that must be taken on the day of the newest reading. */
	medication?: MedicationCondition | null;
	/** Medicine classes that, when taken, explain the picture: the rule stands down. */
	unlessMedication?: readonly string[];
	says: string;
	/** When the picture is expected anyway, in words for the reader. */
	unless?: string;
	sources: readonly string[];
}

export interface MedicationDef {
	generic: string;
	classes: readonly string[];
	/** The generic, its local spellings and its brands, as a household would type them. */
	names: readonly string[];
	affects: readonly { analyte: string; how: string }[];
	sources: readonly string[];
}

export type TrendShape =
	| { shape: 'slope_per_year'; below?: number; above?: number }
	| { shape: 'relative_change'; from: 'baseline' | 'previous'; below?: number; above?: number }
	| { shape: 'crosses'; threshold: number; direction: 'up' | 'down' }
	| { shape: 'consecutive'; count: number; direction: 'up' | 'down' }
	/** Like `relative_change`, in the test's own unit rather than a fraction. */
	| { shape: 'change'; from: 'baseline' | 'previous'; below?: number; above?: number }
	/**
	 * The latest readings, unbroken, all past a limit: above or below a figure
	 * (`above` and `below` strict, `atLeast` and `atMost` not), or outside the
	 * range each was held against (`outside`). `minReadings` and `minSpanDays`
	 * then count that run alone, so one reading back in range starts it again.
	 */
	| {
			shape: 'persistent';
			above?: number;
			atLeast?: number;
			below?: number;
			atMost?: number;
			outside?: 'high' | 'low';
	  };

export type TrendDef = TrendShape & {
	id: string;
	analyte: string;
	title: string;
	severity: Severity;
	minReadings: number;
	minSpanDays: number;
	/** Only readings this recent count; the trend is about now, not a decade ago. */
	maxSpanDays?: number;
	/** Only from this age, in years, on the latest reading's day. */
	ageFrom?: number;
	medication?: MedicationCondition | null;
	unlessMedication?: readonly string[];
	says: string;
	sources: readonly string[];
};

export interface PatternData {
	derived: readonly DerivedDef[];
	rules: readonly RuleDef[];
	medications: readonly MedicationDef[];
	trends: readonly TrendDef[];
	/** What below and above range mean, per test. */
	outside?: readonly OutsideDef[];
	/** Reference change values per test, for whether a result moved. */
	variation?: Readonly<Record<string, Variation>>;
	/** Tests that move together, or should. */
	pairs?: readonly PairDef[];
}

/** One confirmed reading, in its test's canonical unit, with the range it is held against. */
export interface Reading {
	on: string;
	value: number;
	low: number | null;
	high: number | null;
	/**
	 * Set when the lab printed a bound, not a value: "<20" is any figure under
	 * 20. A bound says which side of the range it is on only where it proves it,
	 * and never counts as a change or feeds a formula or trend.
	 */
	comparator?: '<' | '<=' | '>' | '>=' | null;
}

export interface TakenMedicine {
	name: string;
	startedOn: string | null;
	stoppedOn: string | null;
}

export interface PatternSubject {
	sex: Sex | null;
	/** Age in years on a day, or null when the household never said. */
	ageOn: (day: string) => number | null;
}

export interface FindingValue {
	key: string;
	value: number;
	on: string;
	/** For a pair: the change as a fraction since the reading of `since`. */
	change?: number;
	since?: string;
}

export interface Finding {
	id: string;
	kind: 'rule' | 'trend' | 'outside' | 'pair';
	title: string;
	severity: Severity;
	says: string;
	unless?: string;
	/** The newest reading the finding rests on. */
	on: string;
	values: FindingValue[];
	/** For a value past where critical-value lists begin: the side and their span. */
	critical?: { side: 'low' | 'high'; from: number; to: number };
	/** The medicines, as the household typed them, the finding depends on. */
	medicines: string[];
	sources: readonly string[];
}

export interface MedicineEffect {
	/** As the household typed it. */
	medicine: string;
	generic: string;
	analyte: string;
	how: string;
	sources: readonly string[];
}

export interface PatternResult {
	/** Derived values per key, oldest first. */
	derived: Map<string, Reading[]>;
	findings: Finding[];
	effects: MedicineEffect[];
}

const DAY_MS = 86_400_000;

function daysBetween(a: string, b: string): number {
	return Math.abs(Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS;
}

function shiftDay(day: string, days: number): string {
	return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

const SEVERITY_ORDER: Record<Severity, number> = { prompt: 0, attention: 1, info: 2 };

/** Lower case, no accents, no strength: "Euthyrox 75 µg" → "euthyrox". */
export function medicineKey(name: string): string {
	return name
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/\d[\d.,]*\s*(mg|µg|ug|mcg|g|ml|iu|ie|j\.?|mmol|%)?\b/gu, ' ')
		.replace(/[^a-z]+/g, ' ')
		.trim();
}

/**
 * The medicine definitions a typed name matches: a known name appearing in
 * it as whole words. "L-Thyroxin Henning 50" is levothyroxine; "Ibalgin" is
 * ibuprofen if the data lists it, and nothing otherwise.
 */
export function matchMedicine(name: string, medicines: readonly MedicationDef[]): MedicationDef[] {
	const typed = ` ${medicineKey(name)} `;
	if (typed.trim() === '') return [];
	return medicines.filter((def) =>
		def.names.some((known) => {
			const key = medicineKey(known);
			return key.length >= 3 && typed.includes(` ${key} `);
		})
	);
}

function takenOn(medicine: TakenMedicine, day: string): boolean {
	if (medicine.startedOn && medicine.startedOn > day) return false;
	return !medicine.stoppedOn || medicine.stoppedOn >= day;
}

interface Compiled<T> {
	def: T;
	tree: Node;
}

/** Parse every formula and rule once, and refuse a name nothing defines. */
export function compile(data: PatternData, known: ReadonlySet<string>) {
	const derivedKeys = new Set(data.derived.map((d) => d.key));
	const check = (id: string, tree: Node) => {
		for (const name of namesIn(tree)) {
			const base = name.endsWith('.low') || name.endsWith('.high') ? name.split('.')[0] : name;
			if (['age', 'female', 'male'].includes(base)) continue;
			if (!known.has(base) && !derivedKeys.has(base)) {
				throw new Error(`${id} reads "${name}", which is neither a test nor a derived value.`);
			}
		}
		return tree;
	};
	return {
		derived: data.derived.map((def) => ({
			def,
			tree: check(def.key, parse(def.formula)),
			valid: def.validIf ? check(def.key, parse(def.validIf)) : null
		})),
		rules: data.rules.map((def) => ({ def, tree: check(def.id, parse(def.when)) })),
		medications: data.medications,
		trends: data.trends,
		outside: data.outside ?? [],
		variation: data.variation ?? {},
		pairs: (data.pairs ?? []).map((def) => {
			for (const key of [def.a, def.b]) {
				if (!known.has(key) && !derivedKeys.has(key)) {
					throw new Error(`${def.id} pairs "${key}", which is neither a test nor a derived value.`);
				}
			}
			return def;
		})
	};
}

export type CompiledPatterns = ReturnType<typeof compile>;

function rangeOf(def: DerivedDef, subject: PatternSubject, on: string) {
	if (!def.ranges?.length) return { low: null, high: null };
	const typical = typicalRange(def.ranges, { sex: subject.sex, age: subject.ageOn(on) });
	return { low: typical?.low ?? null, high: typical?.high ?? null };
}

/** The latest reading of `key` on or before `day`, no older than `windowDays`. */
function latestWithin(
	series: readonly Reading[] | undefined,
	day: string,
	windowDays: number
): Reading | null {
	if (!series) return null;
	const earliest = shiftDay(day, -windowDays);
	for (let i = series.length - 1; i >= 0; i--) {
		const reading = series[i];
		if (reading.on > day) continue;
		return reading.on >= earliest ? reading : null;
	}
	return null;
}

function sexTerms(subject: PatternSubject, name: string): Value | undefined {
	if (name === 'female') return subject.sex === null ? null : subject.sex === 'female';
	if (name === 'male') return subject.sex === null ? null : subject.sex === 'male';
	return undefined;
}

function computeDerived(
	compiled: (Compiled<DerivedDef> & { valid: Node | null })[],
	measured: ReadonlyMap<string, readonly Reading[]>,
	subject: PatternSubject
): Map<string, Reading[]> {
	const out = new Map<string, Reading[]>();
	// In order, so a derived value may read one defined before it.
	for (const { def, tree, valid } of compiled) {
		const all = (key: string) => measured.get(key) ?? out.get(key);
		const days = new Set(def.inputs.flatMap((key) => (all(key) ?? []).map((r) => r.on)));
		const readings: Reading[] = [];
		for (const day of [...days].sort()) {
			const values = new Map<string, Reading>();
			for (const key of def.inputs) {
				const reading = latestWithin(all(key), day, def.windowDays);
				if (reading) values.set(key, reading);
			}
			if (values.size < def.inputs.length) continue;
			// A detection limit is not a value to compute with.
			if ([...values.values()].some((r) => r.comparator)) continue;
			const lookup = (name: string): Value => {
				const sex = sexTerms(subject, name);
				if (sex !== undefined) return sex;
				if (name === 'age') return subject.ageOn(day);
				return values.get(name)?.value ?? null;
			};
			if (valid && evaluate(valid, lookup) !== true) continue;
			const value = evaluate(tree, lookup);
			if (typeof value !== 'number' || !Number.isFinite(value)) continue;
			const factor = 10 ** def.decimals;
			readings.push({
				on: day,
				value: Math.round(value * factor) / factor,
				...rangeOf(def, subject, day)
			});
		}
		if (readings.length) out.set(def.key, readings);
	}
	return out;
}

function medicineGate(
	condition: MedicationCondition | null | undefined,
	unless: readonly string[] | undefined,
	taken: readonly { medicine: TakenMedicine; classes: Set<string> }[],
	day: string
): { pass: boolean; medicines: string[]; startedOn: string | null } {
	const active = taken.filter((t) => takenOn(t.medicine, day));
	const has = (cls: string) => active.filter((t) => t.classes.has(cls));
	const no = { pass: false, medicines: [], startedOn: null };
	if (unless?.some((cls) => has(cls).length > 0)) return no;
	if (!condition) return { pass: true, medicines: [], startedOn: null };
	const used = new Set<TakenMedicine>();
	for (const cls of condition.allOf ?? []) {
		const found = has(cls);
		if (found.length === 0) return no;
		found.forEach((t) => used.add(t.medicine));
	}
	if (condition.anyOf?.length) {
		const found = condition.anyOf.flatMap(has);
		if (found.length === 0) return no;
		found.forEach((t) => used.add(t.medicine));
	}
	// The latest start among them: the day the combination began.
	const starts = [...used].map((m) => m.startedOn).filter((d): d is string => Boolean(d));
	return {
		pass: true,
		medicines: [...new Set([...used].map((m) => m.name))],
		startedOn: starts.length ? starts.reduce((a, b) => (b > a ? b : a)) : null
	};
}

function evaluateRule(
	{ def, tree }: Compiled<RuleDef>,
	series: (key: string) => readonly Reading[] | undefined,
	subject: PatternSubject,
	taken: readonly { medicine: TakenMedicine; classes: Set<string> }[]
): Finding | null {
	const latest = new Map<string, Reading>();
	for (const key of [...def.inputs, ...(def.optionalInputs ?? [])]) {
		const reading = series(key)?.at(-1);
		if (reading) latest.set(key, reading);
	}
	if (latest.size === 0 || def.inputs.some((key) => !latest.has(key))) return null;
	const newest = [...latest.values()].reduce((a, b) => (b.on > a.on ? b : a)).on;
	// Every reading the rule reads has to belong with the newest one; an
	// optional one that is too old is left out rather than spoiling the rule.
	for (const [key, reading] of latest) {
		if (daysBetween(reading.on, newest) <= def.windowDays) continue;
		if (def.inputs.includes(key)) return null;
		latest.delete(key);
	}

	const gate = medicineGate(def.medication, def.unlessMedication, taken, newest);
	if (!gate.pass) return null;

	const value = evaluate(tree, (name) => {
		const sex = sexTerms(subject, name);
		if (sex !== undefined) return sex;
		if (name === 'age') return subject.ageOn(newest);
		const [key, bound] = name.split('.');
		const reading = latest.get(key);
		if (!reading) return null;
		if (bound === 'low') return reading.low;
		if (bound === 'high') return reading.high;
		return reading.value;
	});
	if (value !== true) return null;
	return {
		id: def.id,
		kind: 'rule',
		title: def.title,
		severity: def.severity,
		says: def.says,
		unless: def.unless,
		on: newest,
		values: [...latest].map(([key, reading]) => ({ key, value: reading.value, on: reading.on })),
		medicines: gate.medicines,
		sources: def.sources
	};
}

/** Least-squares slope, in units per year. */
function slopePerYear(readings: readonly Reading[]): number {
	const t0 = Date.parse(`${readings[0].on}T00:00:00Z`);
	const xs = readings.map((r) => (Date.parse(`${r.on}T00:00:00Z`) - t0) / (365.25 * DAY_MS));
	const ys = readings.map((r) => r.value);
	const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
	const my = ys.reduce((a, b) => a + b, 0) / ys.length;
	let num = 0;
	let den = 0;
	for (let i = 0; i < xs.length; i++) {
		num += (xs[i] - mx) * (ys[i] - my);
		den += (xs[i] - mx) ** 2;
	}
	return den === 0 ? 0 : num / den;
}

function beyond(value: number, limits: { below?: number; above?: number }): boolean {
	return (
		(limits.below !== undefined && value < limits.below) ||
		(limits.above !== undefined && value > limits.above)
	);
}

/** The reading a change is measured from. */
function changeFrom(
	from: 'baseline' | 'previous',
	readings: readonly Reading[],
	startedOn: string | null
): Reading | undefined {
	if (from === 'previous') return readings[readings.length - 2];
	if (!startedOn) return readings[0];
	return readings.findLast((r) => r.on <= startedOn) ?? readings.find((r) => r.on > startedOn);
}

/** Whether one reading is past a `persistent` trend's limit. */
function pastLimit(def: Extract<TrendShape, { shape: 'persistent' }>, r: Reading): boolean {
	if (def.above !== undefined && !(r.value > def.above)) return false;
	if (def.atLeast !== undefined && !(r.value >= def.atLeast)) return false;
	if (def.below !== undefined && !(r.value < def.below)) return false;
	if (def.atMost !== undefined && !(r.value <= def.atMost)) return false;
	if (def.outside === 'high' && !(r.high !== null && r.value > r.high)) return false;
	if (def.outside === 'low' && !(r.low !== null && r.value < r.low)) return false;
	return true;
}

/**
 * `startedOn` is when the medicine a trend is about began, if it is about one:
 * a change is then measured from the last reading before it, or failing that
 * the first one after.
 */
function trendHolds(
	def: TrendDef,
	readings: readonly Reading[],
	startedOn: string | null
): boolean {
	const last = readings[readings.length - 1];
	switch (def.shape) {
		case 'slope_per_year':
			return beyond(slopePerYear(readings), def);
		case 'relative_change': {
			const from = changeFrom(def.from, readings, startedOn);
			if (!from || from === last || from.value === 0) return false;
			return beyond((last.value - from.value) / from.value, def);
		}
		case 'change': {
			const from = changeFrom(def.from, readings, startedOn);
			if (!from || from === last) return false;
			return beyond(last.value - from.value, def);
		}
		case 'persistent':
			// The run was cut to the readings that hold before this was called.
			return readings.length > 0;
		case 'crosses': {
			const previous = readings[readings.length - 2];
			if (!previous) return false;
			return def.direction === 'up'
				? previous.value < def.threshold && last.value >= def.threshold
				: previous.value > def.threshold && last.value <= def.threshold;
		}
		case 'consecutive': {
			const run = readings.slice(-(def.count + 1));
			if (run.length < def.count + 1) return false;
			return run
				.slice(1)
				.every((r, i) =>
					def.direction === 'up' ? r.value > run[i].value : r.value < run[i].value
				);
		}
	}
}

function evaluateTrend(
	def: TrendDef,
	series: (key: string) => readonly Reading[] | undefined,
	taken: readonly { medicine: TakenMedicine; classes: Set<string> }[],
	subject: PatternSubject
): Finding | null {
	const all = series(def.analyte);
	if (!all?.length) return null;
	const last = all[all.length - 1];
	if (def.ageFrom !== undefined) {
		const age = subject.ageOn(last.on);
		if (age === null || age < def.ageFrom) return null;
	}
	let readings = (
		def.maxSpanDays ? all.filter((r) => daysBetween(r.on, last.on) <= def.maxSpanDays!) : all
	).filter((r) => !r.comparator);
	if (def.shape === 'persistent') {
		let start = readings.length;
		while (start > 0 && pastLimit(def, readings[start - 1])) start--;
		readings = readings.slice(start);
	}
	if (readings.length === 0 || readings.length < def.minReadings) return null;
	if (daysBetween(readings[0].on, last.on) < def.minSpanDays) return null;
	const gate = medicineGate(def.medication, def.unlessMedication, taken, last.on);
	if (!gate.pass || !trendHolds(def, readings, gate.startedOn)) return null;
	return {
		id: def.id,
		kind: 'trend',
		title: def.title,
		severity: def.severity,
		says: def.says,
		on: last.on,
		values: readings.map((r) => ({ key: def.analyte, value: r.value, on: r.on })),
		medicines: gate.medicines,
		sources: def.sources
	};
}

/**
 * Everything the patterns have to say about one person.
 *
 * `measured` is every confirmed reading per test key, oldest first, each with
 * the range it is held against (printed, or typical where none was).
 */
export function findPatterns(
	compiled: CompiledPatterns,
	measured: ReadonlyMap<string, readonly Reading[]>,
	subject: PatternSubject,
	medicines: readonly TakenMedicine[]
): PatternResult {
	const derived = computeDerived(compiled.derived, measured, subject);
	const series = (key: string) => measured.get(key) ?? derived.get(key);
	const taken = medicines.map((medicine) => {
		const defs = matchMedicine(medicine.name, compiled.medications);
		return { medicine, defs, classes: new Set(defs.flatMap((d) => [d.generic, ...d.classes])) };
	});

	const findings: Finding[] = [];
	for (const rule of compiled.rules) {
		const finding = evaluateRule(rule, series, subject, taken);
		if (finding) findings.push(finding);
	}
	for (const trend of compiled.trends) {
		const finding = evaluateTrend(trend, series, taken, subject);
		if (finding) findings.push(finding);
	}
	for (const pair of compiled.pairs) {
		const finding = pairFinding(
			pair,
			series(pair.a),
			series(pair.b),
			(key) => compiled.variation[key]
		);
		if (finding) findings.push(finding);
	}
	// A value outside its range says what that side means, unless a rule that
	// read it already said something more particular.
	const ruled = new Set(
		findings.filter((f) => f.kind === 'rule').flatMap((f) => f.values.map((v) => v.key))
	);
	for (const def of compiled.outside) {
		if (ruled.has(def.key)) continue;
		const finding = outsideFinding(def, series(def.key)?.at(-1));
		if (finding) findings.push(finding);
	}
	findings.sort(
		(a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || b.on.localeCompare(a.on)
	);

	// A medicine taken when a test was last measured, known to move that test.
	const effects: MedicineEffect[] = [];
	for (const { medicine, defs } of taken) {
		for (const def of defs) {
			for (const effect of def.affects) {
				const last = series(effect.analyte)?.at(-1);
				if (!last || !takenOn(medicine, last.on)) continue;
				effects.push({
					medicine: medicine.name,
					generic: def.generic,
					analyte: effect.analyte,
					how: effect.how,
					sources: def.sources
				});
			}
		}
	}
	return { derived, findings, effects };
}
