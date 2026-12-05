// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * One person's results run through `$lib/health/patterns`: the combinations,
 * trends and medicine effects worth a look, and the values derived from what
 * was measured.
 *
 * Worked out on every load from confirmed readings — each with the range it is
 * held against, printed or typical — the medicine list and the profile.
 * Nothing here is stored, so a corrected report or a medicine added later
 * changes the answer at once.
 */
import { db, type Queryable } from '$lib/server/db';
import { CATALOGUE } from '$lib/health/catalogue';
import { PATTERN_DATA } from '$lib/health/pattern-data';
import {
	compile,
	findPatterns,
	type CompiledPatterns,
	type DerivedDef,
	type Finding,
	type MedicineEffect,
	type Reading
} from '$lib/health/patterns';
import { ageOn } from '$lib/health/ranges';
import { formatValue } from '$lib/health/canonical';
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
			points.map((p) => ({ on: p.collectedOn, value: p.value, low: p.low, high: p.high }))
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
		return {
			...finding,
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
						v.change === undefined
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

	return { findings, effects: result.effects, derived, derivedSeries: result.derived };
}
