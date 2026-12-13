// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { CATALOGUE, type Sex } from '#lib/health/catalogue.ts';
import { REFERENCE } from '#lib/health/reference.ts';
import { typicalRange } from '#lib/health/ranges.ts';

// Antibody tests and sample indices have no typical range: the kit sets the cut-off.
const TYPICAL = CATALOGUE.filter((a) => !a.printedRangeOnly);

describe('the typical reference ranges', () => {
	it('cover every test in the catalogue that has one, and nothing else', () => {
		expect(Object.keys(REFERENCE).sort()).toEqual(TYPICAL.map((a) => a.key).sort());
	});

	it('never give one person two bands at once', () => {
		const clashes: string[] = [];
		for (const [key, ref] of Object.entries(REFERENCE)) {
			for (const sex of ['female', 'male'] as Sex[]) {
				const bands = ref.ranges
					.filter((r) => !r.sex || r.sex === sex)
					.sort((a, b) => (a.ageFrom ?? 0) - (b.ageFrom ?? 0));
				for (let i = 1; i < bands.length; i++) {
					if ((bands[i].ageFrom ?? 0) < (bands[i - 1].ageTo ?? Infinity)) {
						clashes.push(`${key} ${sex} at ${bands[i].ageFrom ?? 0}`);
					}
				}
			}
		}
		expect(clashes).toEqual([]);
	});

	it('keep every bound in order and inside what a living person can have', () => {
		const wrong: string[] = [];
		for (const analyte of CATALOGUE) {
			const [min, max] = analyte.plausible;
			for (const r of analyte.ranges) {
				if (r.low !== undefined && r.high !== undefined && r.low >= r.high) {
					wrong.push(`${analyte.key}: ${r.low} ≥ ${r.high}`);
				}
				for (const bound of [r.low, r.high]) {
					if (bound !== undefined && (bound < min || bound > max)) {
						wrong.push(`${analyte.key}: ${bound} outside ${min}–${max}`);
					}
				}
			}
		}
		expect(wrong).toEqual([]);
	});

	it('have an adult range for both sexes for every test but PSA', () => {
		const missing = TYPICAL.flatMap((analyte) =>
			(['female', 'male'] as Sex[])
				.filter((sex) => !(analyte.key === 'psa' && sex === 'female'))
				.filter((sex) => {
					const range = typicalRange(analyte.ranges, { sex, age: 40 });
					return !range || (range.low === null && range.high === null);
				})
				.map((sex) => `${analyte.key} ${sex}`)
		);
		expect(missing).toEqual([]);
	});

	it('name their sources', () => {
		expect(
			Object.entries(REFERENCE)
				.filter(([, ref]) => ref.sources.length === 0)
				.map(([key]) => key)
		).toEqual([]);
	});
});
