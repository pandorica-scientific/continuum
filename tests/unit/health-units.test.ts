// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { fromCanonical, parseUnit, toCanonical, unitKey } from '#lib/health/units.ts';
import { CATALOGUE, catalogueAnalyte } from '#lib/health/catalogue.ts';

const analyte = (key: string) => {
	const found = catalogueAnalyte(key);
	if (!found) throw new Error(`no ${key}`);
	return found;
};

describe('unitKey', () => {
	it('folds the spellings labs use for one unit', () => {
		for (const raw of ['µmol/l', 'μmol/L', 'umol/L', 'mcmol/l', ' µmol / l ']) {
			expect(unitKey(raw)).toBe('umol/l');
		}
		expect(unitKey('10⁹/l')).toBe('10^9/l');
		expect(unitKey('x10E9/L')).toBe('x10^9/l');
		expect(unitKey('10*12/l')).toBe('10^12/l');
		expect(unitKey('mm/hod')).toBe('mm/h');
		expect(unitKey('ml/s/1,73 m²')).toBe('ml/s/1.73m2');
	});
});

describe('parseUnit', () => {
	it('tells giga-cells per litre from grams per litre by the capital', () => {
		expect(parseUnit('G/l')).toEqual({ dim: 'count_conc', scale: 1e9 });
		expect(parseUnit('T/l')).toEqual({ dim: 'count_conc', scale: 1e12 });
		expect(parseUnit('g/l')).toEqual({ dim: 'mass_conc', scale: 1 });
	});

	it('reads every way of writing a count', () => {
		const giga = ['10^9/l', '10⁹/L', 'x10^9/L', '/nl', 'x10^3/µl', 'k/uL', 'tis/µl', '109/l'];
		for (const raw of giga) {
			const parsed = parseUnit(raw);
			expect(parsed?.dim, raw).toBe('count_conc');
			expect(parsed?.scale, raw).toBeCloseTo(1e9, -3);
		}
	});

	it('reads arbitrary units, the antibody tests a kit scales its own way', () => {
		for (const raw of ['AU', 'AU/ml', 'arb.j.', 'arb. j.', 'a.u.', 'arb.u.']) {
			expect(parseUnit(raw)?.dim, raw).toBe('arbitrary');
		}
		expect(parseUnit('RU/ml')?.dim).toBe('arbitrary');
		expect(parseUnit('BAU/ml')?.dim).toBe('arbitrary');
		// Not units of an enzyme: U/ml stays an activity.
		expect(parseUnit('U/ml')?.dim).toBe('activity_conc');
	});

	it('reads the Czech "jedn." (units) of a calculated index as no unit', () => {
		expect(parseUnit('jedn.')?.dim).toBe('unitless');
	});

	it('refuses what it does not know rather than guessing', () => {
		expect(parseUnit('furlongs/fortnight')).toBeNull();
		expect(parseUnit('mg/stone')).toBeNull();
	});
});

describe('toCanonical', () => {
	it('converts a microkatal to units exactly — the Czech liver panel', () => {
		expect(toCanonical(0.5, 'µkat/l', analyte('alt'))).toBeCloseTo(30, 10);
		expect(toCanonical(1, 'ukat/L', analyte('ggt'))).toBeCloseTo(60, 10);
	});

	it('converts mass and moles through the molar mass', () => {
		// 100 mg/dL glucose ≈ 5.55 mmol/L
		expect(toCanonical(100, 'mg/dL', analyte('glucose'))).toBeCloseTo(5.551, 2);
		// 200 mg/dL cholesterol ≈ 5.17 mmol/L
		expect(toCanonical(200, 'mg/dl', analyte('cholesterol'))).toBeCloseTo(5.17, 2);
		// 1 mg/dL creatinine ≈ 88.4 µmol/L
		expect(toCanonical(1, 'mg/dL', analyte('creatinine'))).toBeCloseTo(88.4, 0);
		// 30 ng/mL vitamin D ≈ 74.9 nmol/L
		expect(toCanonical(30, 'ng/ml', analyte('vitamin_d'))).toBeCloseTo(74.9, 0);
		// 1 ng/dL free T4 ≈ 12.87 pmol/L
		expect(toCanonical(1, 'ng/dL', analyte('ft4'))).toBeCloseTo(12.87, 1);
	});

	it('converts within a dimension without needing a molar mass', () => {
		expect(toCanonical(14, 'g/dL', analyte('hgb'))).toBeCloseTo(140, 10);
		expect(toCanonical(0.42, 'l/l', analyte('hct'))).toBeCloseTo(42, 10);
		expect(toCanonical(6.5, 'G/l', analyte('wbc'))).toBeCloseTo(6.5, 10);
		expect(toCanonical(6500, '/µl', analyte('wbc'))).toBeCloseTo(6.5, 10);
		expect(toCanonical(1.5, 'ml/s/1,73m2', analyte('egfr'))).toBeCloseTo(90, 10);
		expect(toCanonical(2.1, 'µIU/mL', analyte('tsh'))).toBeCloseTo(2.1, 10);
		expect(toCanonical(0.8, 'mg/dl', analyte('crp'))).toBeCloseTo(8, 10);
	});

	it('recovers a blood count whose capital G was lost', () => {
		expect(toCanonical(6.5, 'g/l', analyte('wbc'))).toBeCloseTo(6.5, 10);
	});

	it('uses the master equation for HbA1c, which has an offset', () => {
		// 6.5 % NGSP is 48 mmol/mol IFCC
		expect(toCanonical(6.5, '%', analyte('hba1c'))).toBeCloseTo(47.5, 0);
		expect(fromCanonical(48, '%', analyte('hba1c'))).toBeCloseTo(6.54, 1);
	});

	it('will not convert across dimensions it has no bridge for', () => {
		expect(toCanonical(5, 'mmol/l', analyte('alt'))).toBeNull();
		expect(toCanonical(5, 'mg/dL', analyte('sodium'))).toBeNull();
	});

	it('converts an arbitrary unit only into the same kind of unit', () => {
		const facts = { canonicalUnit: 'AU/ml' };
		expect(toCanonical(20, 'arb.j.', facts)).toBe(20);
		expect(toCanonical(20, 'AU', facts)).toBe(20);
		// Another kit's scale, or an international unit, is a different number.
		expect(toCanonical(20, 'RU/ml', facts)).toBeNull();
		expect(toCanonical(20, 'IU/ml', facts)).toBeNull();
		expect(toCanonical(20, 'AU', { canonicalUnit: 'IU/ml' })).toBeNull();
	});

	it('reads the units a lab prints for a test in its own way', () => {
		// ESR as "mm", the millimetres in the first hour.
		expect(toCanonical(8, 'mm', analyte('esr'))).toBe(8);
		// Urine specific gravity printed as if it were a density.
		expect(toCanonical(1.011, 'g/l', analyte('urine_sg'))).toBe(1.011);
	});

	it('round-trips through fromCanonical', () => {
		const glucose = analyte('glucose');
		const mmol = toCanonical(99, 'mg/dL', glucose)!;
		expect(fromCanonical(mmol, 'mg/dL', glucose)).toBeCloseTo(99, 8);
	});
});

describe('the catalogue', () => {
	it('has unique keys', () => {
		const keys = CATALOGUE.map((a) => a.key);
		expect(new Set(keys).size).toBe(keys.length);
	});

	it('names every analyte in all five languages', () => {
		for (const a of CATALOGUE) {
			for (const lang of ['en', 'cs', 'pl', 'de', 'es'] as const) {
				expect(a.names[lang], `${a.key}.${lang}`).toBeTruthy();
			}
		}
	});

	it('gives every analyte a canonical unit the unit parser understands', () => {
		for (const a of CATALOGUE) expect(parseUnit(a.canonicalUnit), a.key).not.toBeNull();
	});

	it('keeps every typical range inside what is plausible', () => {
		for (const a of CATALOGUE) {
			const [min, max] = a.plausible;
			for (const rule of a.ranges) {
				// A low of 0 is "no lower bound", the way a lab prints "< 5.0".
				if (rule.low !== undefined && rule.low > 0) {
					expect(rule.low, a.key).toBeGreaterThanOrEqual(min - 1e-9);
				}
				if (rule.high !== undefined) expect(rule.high, a.key).toBeLessThanOrEqual(max);
				if (rule.low !== undefined && rule.high !== undefined) {
					expect(rule.high, a.key).toBeGreaterThan(rule.low);
				}
			}
		}
	});

	it('covers every age from childhood on for the analytes with paediatric bands', () => {
		for (const key of ['wbc', 'hgb', 'creatinine', 'alp', 'tsh']) {
			const a = analyte(key);
			for (const age of [2, 7, 13, 17, 30, 80]) {
				const matches = a.ranges.filter(
					(rule) => (rule.ageFrom ?? 0) <= age && age < (rule.ageTo ?? Infinity)
				);
				expect(matches.length, `${key} at ${age}`).toBeGreaterThan(0);
			}
		}
	});
});
