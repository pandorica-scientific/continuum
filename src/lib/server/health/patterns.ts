// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * One person's results run through `#lib/health/patterns.ts`: the combinations,
 * trends and medicine effects worth a look, and the values derived from what
 * was measured.
 *
 * Worked out on every load from confirmed readings — each with the range it is
 * held against, printed or typical — the medicine list and the profile.
 * Nothing here is stored, so a corrected report or a medicine added later
 * changes the answer at once.
 */
import { db, type Queryable } from '#lib/server/db/index.ts';
import { CATALOGUE } from '#lib/health/catalogue.ts';
import { PATTERN_DATA } from '#lib/health/pattern-data.ts';
import {
	compile,
	findPatterns,
	type CompiledPatterns,
	type DerivedDef,
	type Finding,
	type MedicineEffect,
	type Reading
} from '#lib/health/patterns.ts';
import { ageOn } from '#lib/health/ranges.ts';
import { formatValue } from '#lib/health/canonical.ts';
import type { CriticalSpan } from '#lib/health/movement.ts';
import { allSeries } from './labs';
import { listMedications } from './records';
import { loadProfile } from './profile';
import { loadRegistry } from './analytes';

let compiled: CompiledPatterns | null = null;

/** Parsed on first use; a broken rule is a test failure, not a slow page. */
export function patternRules(): CompiledPatterns {
	compiled ??= compile(PATTERN_DATA, new Set(CATALOGUE.map((analyte) => analyte.key)));
	return compiled;
}

export function derivedDef(key: string): DerivedDef | undefined {
	return PATTERN_DATA.derived.find((def) => def.key === key);
}

/** Where published critical-value lists put a test's limits, either side. */
export function criticalOf(key: string): { low: CriticalSpan | null; high: CriticalSpan | null } {
	const def = PATTERN_DATA.outside?.find((d) => d.key === key);
	return { low: def?.low?.critical ?? null, high: def?.high?.critical ?? null };
}

/** The tests a test usually moves with, and why. */
export function partnersOf(
	key: string
): { key: string; relation: 'positive' | 'negative'; why: string; strength: string }[] {
	return (PATTERN_DATA.pairs ?? [])
		.filter((pair) => pair.a === key || pair.b === key)
		.map((pair) => ({
			key: pair.a === key ? pair.b : pair.a,
			relation: pair.relation,
			why: pair.why,
			strength: pair.strength
		}));
}

/** A value in a finding, named and formatted for the screen. */
export interface ShownValue {
	key: string;
	name: string;
	text: string;
	unit: string;
	on: string;
	href: string;
	/** For a pair: how far it moved, and since when, e.g. "+50 % since 2025-01-01". */
	change: string | null;
}

export interface ShownFinding extends Omit<Finding, 'values'> {
	values: ShownValue[];
	keys: string[];
	/** For a value past where critical-value lists begin, their span in words. */
	criticalText: string | null;
}

function placesOf(value: number): number {
	const text = String(value);
	return text.includes('.') ? text.split('.')[1].length : 0;
}

/** "below 2.5–2.8 mmol/L", "above 100 mIU/L": low to high, whichever side. */
export function criticalSpanText(
	side: 'low' | 'high',
	from: number,
	to: number,
	unit: string,
	decimals: number
): string {
	const [lo, hi] = from < to ? [from, to] : [to, from];
	// A limit is a round figure a list chose; 100 is not "100.00".
	const shown = (v: number) => formatValue(v, Math.min(decimals, placesOf(v)));
	const span = lo === hi ? shown(lo) : `${shown(lo)}–${shown(hi)}`;
	return `${side === 'low' ? 'below' : 'above'} ${span}${unit ? ` ${unit}` : ''}`;
}

export interface ShownDerived {
	key: string;
	name: string;
	unit: string;
	decimals: number;
	latest: Reading;
	previous: Reading | null;
	recent: number[];
	note: string | null;
}

export interface HealthPatterns {
	findings: ShownFinding[];
	effects: MedicineEffect[];
	derived: ShownDerived[];
	derivedSeries: Map<string, Reading[]>;
	/** Every series the patterns read, measured and derived, oldest first. */
	series: Map<string, Reading[]>;
}

export async function healthPatterns(
	personId: string,
	handle: Queryable = db
): Promise<HealthPatterns> {
	const [series, medicines, profile, registry] = await Promise.all([
		allSeries(personId, handle),
		listMedications(personId, handle),
		loadProfile(personId, handle),
		loadRegistry(handle)
	]);
	const measured = new Map<string, Reading[]>(
		[...series].map(([key, points]) => [
			key,
			points.map((p) => ({
				on: p.collectedOn,
				value: p.value,
				low: p.low,
				high: p.high,
				comparator: p.comparator
			}))
		])
	);
	const result = findPatterns(
		patternRules(),
		measured,
		{
			sex: profile?.sex ?? null,
			ageOn: (day) =>
				profile ? ageOn(day, { date: profile.bornOn, year: profile.birthYear }) : null
		},
		medicines.map((m) => ({ name: m.name, startedOn: m.startedOn, stoppedOn: m.stoppedOn }))
	);

	const describe = (key: string) => {
		const analyte = registry.get(key);
		if (analyte) {
			return { name: analyte.names.en, unit: analyte.canonicalUnit, decimals: analyte.decimals };
		}
		const def = derivedDef(key);
		return { name: def?.name ?? key, unit: def?.unit ?? '', decimals: def?.decimals ?? 2 };
	};

	const findings = result.findings.map((finding): ShownFinding => {
		// A trend shows its first and last reading; a rule every value it read.
		const values =
			finding.kind === 'trend' && finding.values.length > 2
				? [finding.values[0], finding.values[finding.values.length - 1]]
				: finding.values;
		const c = finding.critical;
		const first = describe(finding.values[0]?.key ?? '');
		return {
			...finding,
			criticalText: c
				? `Published critical-value lists, the levels at which laboratories phone a doctor, put this ${criticalSpanText(c.side, c.from, c.to, first.unit, first.decimals)}.`
				: null,
			keys: [...new Set(finding.values.map((v) => v.key))],
			values: values.map((v) => {
				const d = describe(v.key);
				return {
					key: v.key,
					name: d.name,
					text: formatValue(v.value, d.decimals),
					unit: d.unit,
					on: v.on,
					href: `/health/labs/analytes/${v.key}`,
					change:
						v.change === undefined || !Number.isFinite(v.change)
							? null
							: `${v.change >= 0 ? '+' : '−'}${Math.round(Math.abs(v.change) * 100)} % since ${v.since}`
				};
			})
		};
	});

	const derived = [...result.derived].map(([key, readings]): ShownDerived => {
		const def = derivedDef(key)!;
		return {
			key,
			name: def.name,
			unit: def.unit,
			decimals: def.decimals,
			latest: readings[readings.length - 1],
			previous: readings.length > 1 ? readings[readings.length - 2] : null,
			recent: readings.slice(-12).map((r) => r.value),
			note: def.note ?? null
		};
	});

	return {
		findings,
		effects: result.effects,
		derived,
		derivedSeries: result.derived,
		series: new Map([...measured, ...result.derived])
	};
}
