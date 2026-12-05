// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '$lib/health/catalogue';
import { PATTERN_DATA } from '$lib/health/pattern-data';
import { compile } from '$lib/health/patterns';

const known = new Set(CATALOGUE.map((analyte) => analyte.key));
const derivedKeys = new Set(PATTERN_DATA.derived.map((d) => d.key));
const classes = new Set(PATTERN_DATA.medications.flatMap((m) => [m.generic, ...m.classes]));

describe('the pattern data', () => {
	it('parses every formula and rule, reading only tests and derived values that exist', () => {
		expect(() => compile(PATTERN_DATA, known)).not.toThrow();
	});

	it('names each thing once', () => {
		const ids = [
			...PATTERN_DATA.derived.map((d) => d.key),
			...PATTERN_DATA.rules.map((r) => r.id),
			...PATTERN_DATA.trends.map((t) => t.id)
		];
		expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
		for (const key of derivedKeys) expect(known.has(key), key).toBe(false);
	});

	it('only requires or excuses medicine classes some medicine belongs to', () => {
		const used = [...PATTERN_DATA.rules, ...PATTERN_DATA.trends].flatMap((r) => [
			...(r.medication?.allOf ?? []),
			...(r.medication?.anyOf ?? []),
			...(r.unlessMedication ?? [])
		]);
		expect(used.filter((cls) => !classes.has(cls))).toEqual([]);
	});

	it('points every trend and medicine effect at a test or derived value', () => {
		const exists = (key: string) => known.has(key) || derivedKeys.has(key);
		expect(PATTERN_DATA.trends.map((t) => t.analyte).filter((k) => !exists(k))).toEqual([]);
		expect(
			PATTERN_DATA.medications
				.flatMap((m) => m.affects.map((a) => a.analyte))
				.filter((k) => !exists(k))
		).toEqual([]);
	});

	it('gives every persistent trend a limit to stay past', () => {
		const limitless = PATTERN_DATA.trends.filter(
			(t) =>
				t.shape === 'persistent' &&
				[t.above, t.atLeast, t.below, t.atMost, t.outside].every((v) => v === undefined)
		);
		expect(limitless.map((t) => t.id)).toEqual([]);
	});

	it('gives every item a source', () => {
		const unsourced = [
			...PATTERN_DATA.derived.filter((d) => d.sources.length === 0).map((d) => d.key),
			...PATTERN_DATA.rules.filter((r) => r.sources.length === 0).map((r) => r.id),
			...PATTERN_DATA.trends.filter((t) => t.sources.length === 0).map((t) => t.id),
			...PATTERN_DATA.medications.filter((m) => m.sources.length === 0).map((m) => m.generic)
		];
		expect(unsourced).toEqual([]);
	});

	it('never words a finding as a diagnosis', () => {
		const diagnostic =
			/\byou have (diabetes|anaemia|anemia|hypo|hyper|kidney disease|liver disease|cancer|gout)|\byou are (diabetic|anaemic|hypothyroid)\b|\bdiagnos(is|ed) (of|with)\b/i;
		expect(PATTERN_DATA.rules.filter((r) => diagnostic.test(r.says)).map((r) => r.id)).toEqual([]);
		expect(PATTERN_DATA.trends.filter((t) => diagnostic.test(t.says)).map((t) => t.id)).toEqual([]);
	});
});
