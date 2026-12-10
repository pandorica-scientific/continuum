// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
	moved,
	outsideFinding,
	pairFinding,
	type OutsideDef,
	type PairDef,
	type Variation
} from '#lib/health/movement.ts';
import { compile, findPatterns, type PatternData, type Reading } from '#lib/health/patterns.ts';

const r = (on: string, value: number, low: number | null = null, high: number | null = null) =>
	({ on, value, low, high }) satisfies Reading;

const potassium: OutsideDef = {
	key: 'potassium',
	low: { title: 'Potassium below range', says: 'Low.', severity: 'attention', sources: ['t'] },
	high: {
		title: 'Potassium above range',
		says: 'High.',
		severity: 'attention',
		critical: { from: 6.0, to: 6.5 },
		sources: ['t']
	}
};

describe('outside', () => {
	it('says what the side of the range means, and marks a value past where critical lists begin', () => {
		expect(outsideFinding(potassium, r('2025-01-01', 4.2, 3.5, 5.1))).toBeNull();
		const high = outsideFinding(potassium, r('2025-01-01', 5.5, 3.5, 5.1))!;
		expect([high.id, high.severity, high.says]).toEqual(['potassium_high', 'attention', 'High.']);
		const critical = outsideFinding(potassium, r('2025-01-01', 6.3, 3.5, 5.1))!;
		expect([critical.severity, critical.says]).toEqual(['prompt', 'High.']);
		expect(critical.critical).toEqual({ side: 'high', from: 6.0, to: 6.5 });
		expect(high.critical).toBeUndefined();
		expect(outsideFinding(potassium, r('2025-01-01', 3.1, 3.5, 5.1))?.id).toBe('potassium_low');
	});

	it('stays quiet on a side with no text', () => {
		const crp: OutsideDef = { ...potassium, key: 'crp', low: null };
		expect(outsideFinding(crp, r('2025-01-01', 0.1, 0.5, 5))).toBeNull();
	});
});

describe('moved', () => {
	const v: Variation = { rcvUp: 20, rcvDown: 16 };
	it('counts only a change beyond the reference change value', () => {
		expect(moved(100, 119, v)).toBeNull();
		expect(moved(100, 121, v)).toBe('up');
		expect(moved(100, 85, v)).toBeNull();
		expect(moved(100, 83, v)).toBe('down');
		expect(moved(100, 150, undefined)).toBeNull();
		expect(moved(0, 5, v)).toBeNull();
	});
});

describe('pairs', () => {
	const variation: Record<string, Variation> = {
		alt: { rcvUp: 30, rcvDown: 25 },
		bilirubin: { rcvUp: 40, rcvDown: 30 },
		tsh: { rcvUp: 60, rcvDown: 40 },
		ft4: { rcvUp: 15, rcvDown: 13 }
	};
	const liver: PairDef = {
		id: 'alt_bilirubin',
		a: 'alt',
		b: 'bilirubin',
		relation: 'positive',
		why: 'Both rise in liver injury.',
		windowDays: 0,
		together: { require: 'one_outside', title: 'Together', says: 'T.', severity: 'attention' },
		bAlone: { direction: 'up', title: 'Bilirubin alone', says: 'B.', severity: 'info' },
		strength: 'moderate',
		sources: ['t']
	};
	const thyroid: PairDef = {
		id: 'tsh_ft4',
		a: 'tsh',
		b: 'ft4',
		relation: 'negative',
		why: 'Feedback.',
		windowDays: 7,
		opposite: { title: 'Both up', says: 'O.', severity: 'attention' },
		strength: 'strong',
		sources: ['t']
	};
	const ids = (def: PairDef, a: Reading[], b: Reading[]) =>
		pairFinding(def, a, b, (key) => variation[key])?.id ?? null;

	it('flags partners moving together only once one is outside its range', () => {
		const alt = [r('2025-01-01', 30, 0, 40), r('2025-06-01', 60, 0, 40)];
		const bili = [r('2025-01-01', 10, 0, 21), r('2025-06-01', 16, 0, 21)];
		expect(ids(liver, alt, bili)).toBe('alt_bilirubin_together');
		// Both up, both still in range: ordinary fluctuation.
		const altIn = [r('2025-01-01', 20, 0, 40), r('2025-06-01', 35, 0, 40)];
		expect(ids(liver, altIn, bili)).toBeNull();
	});

	it('flags one moving while its partner stays put, in the stated direction', () => {
		const alt = [r('2025-01-01', 30, 0, 40), r('2025-06-01', 32, 0, 40)];
		const up = [r('2025-01-01', 10, 0, 21), r('2025-06-01', 25, 0, 21)];
		expect(ids(liver, alt, up)).toBe('alt_bilirubin_bilirubin_alone');
		const down = [r('2025-01-01', 20, 0, 21), r('2025-06-01', 8, 0, 21)];
		expect(ids(liver, alt, down)).toBeNull();
		// Moved clearly but still inside its range: drift, unless the split is the point.
		const within = [r('2025-01-01', 8, 0, 21), r('2025-06-01', 15, 0, 21)];
		expect(ids(liver, alt, within)).toBeNull();
		const anyway = { ...liver, bAlone: { ...liver.bAlone!, require: 'none' as const } };
		expect(ids(anyway, alt, within)).toBe('alt_bilirubin_bilirubin_alone');
	});

	it('flags partners moving against their relation', () => {
		const tsh = [r('2025-01-01', 2, 0.27, 4.2), r('2025-06-01', 5, 0.27, 4.2)];
		const ft4 = [r('2025-01-03', 14, 12, 22), r('2025-06-02', 19, 12, 22)];
		const tshIn = [r('2025-01-01', 1, 0.27, 4.2), r('2025-06-01', 2.5, 0.27, 4.2)];
		expect(ids(thyroid, tshIn, ft4)).toBeNull();
		const found = pairFinding(thyroid, tsh, ft4, (key) => variation[key])!;
		expect(found.id).toBe('tsh_ft4_opposite');
		expect(found.values[0]).toMatchObject({ key: 'tsh', change: 1.5, since: '2025-01-01' });
	});

	it('reads only days both were measured, and only when those are the newest', () => {
		const tsh = [r('2025-01-01', 2), r('2025-06-01', 5), r('2025-09-01', 5.1)];
		const ft4 = [r('2025-01-01', 14), r('2025-06-01', 19)];
		// TSH was measured again alone since: the pair is not about now.
		expect(ids(thyroid, tsh, ft4)).toBeNull();
		// Only one day in common: nothing to compare.
		expect(ids(thyroid, [r('2025-01-01', 2), r('2025-06-01', 5)], [r('2025-06-01', 19)])).toBe(
			null
		);
	});
});

describe('outside and pairs in findPatterns', () => {
	const data: PatternData = {
		derived: [],
		rules: [
			{
				id: 'k_and_creatinine',
				title: 'Both',
				severity: 'attention',
				inputs: ['potassium', 'creatinine'],
				when: 'potassium > potassium.high AND creatinine > creatinine.high',
				windowDays: 0,
				says: 'Rule.',
				sources: ['t']
			}
		],
		medications: [],
		trends: [],
		outside: [potassium],
		variation: {},
		pairs: []
	};
	const compiled = compile(data, new Set(['potassium', 'creatinine']));
	const woman = { sex: 'female' as const, ageOn: () => 40 };

	it('leaves a value outside its range to a rule that already read it', () => {
		const alone = new Map([['potassium', [r('2025-01-01', 5.6, 3.5, 5.1)]]]);
		expect(findPatterns(compiled, alone, woman, []).findings.map((f) => f.id)).toEqual([
			'potassium_high'
		]);
		const both = new Map([
			['potassium', [r('2025-01-01', 5.6, 3.5, 5.1)]],
			['creatinine', [r('2025-01-01', 150, 45, 90)]]
		]);
		expect(findPatterns(compiled, both, woman, []).findings.map((f) => f.id)).toEqual([
			'k_and_creatinine'
		]);
	});

	it('refuses a pair naming a test nobody defines', () => {
		expect(() =>
			compile(
				{ ...data, rules: [], pairs: [{ ...({} as PairDef), id: 'x', a: 'potassium', b: 'nope' }] },
				new Set(['potassium'])
			)
		).toThrow(/nope/);
	});
});

describe('critical span text', () => {
	it('names the span low to high, without padding a round limit', async () => {
		const { criticalSpanText } = await import('#lib/server/health/patterns.ts');
		expect(criticalSpanText('high', 100, 100, 'mIU/L', 2)).toBe('above 100 mIU/L');
		expect(criticalSpanText('low', 2.8, 2.5, 'mmol/L', 1)).toBe('below 2.5–2.8 mmol/L');
		expect(criticalSpanText('high', 20, 27.8, 'mmol/L', 1)).toBe('above 20–27.8 mmol/L');
		expect(criticalSpanText('high', 1.25, 1.25, '', 1)).toBe('above 1.3');
	});
});

describe('a value printed as a bound', () => {
	it('is low or high only where the bound proves it', () => {
		const under = { ...r('2025-01-01', 20, 0, 15), comparator: '<' as const };
		expect(outsideFinding(potassium, under)).toBeNull();
		const over = { ...r('2025-01-01', 6.5, 3.5, 5.1), comparator: '>' as const };
		expect(outsideFinding(potassium, over)?.id).toBe('potassium_high');
		const lowBound = { ...r('2025-01-01', 3.0, 3.5, 5.1), comparator: '<' as const };
		expect(outsideFinding(potassium, lowBound)?.id).toBe('potassium_low');
	});

	it('never counts as a change for a pair, and a zero gives no percentage', () => {
		const def: PairDef = {
			id: 'k_cr',
			a: 'potassium',
			b: 'creatinine',
			relation: 'positive',
			why: 'Kidneys.',
			windowDays: 0,
			together: { require: 'one_outside', title: 'T', says: 'T.', severity: 'info' },
			aAlone: { title: 'A', says: 'A.', severity: 'info', require: 'none' },
			strength: 'moderate',
			sources: ['t']
		};
		const v = (key: string): Variation | undefined =>
			({ potassium: { rcvUp: 10, rcvDown: 10 }, creatinine: { rcvUp: 10, rcvDown: 10 } })[key];
		const k = [r('2025-01-01', 4), { ...r('2025-06-01', 6), comparator: '>' as const }];
		const cr = [r('2025-01-01', 80, 45, 90), r('2025-06-01', 81, 45, 90)];
		expect(pairFinding(def, k, cr, v)).toBeNull();
		const zero = [r('2025-01-01', 0), r('2025-06-01', 0)];
		const kUp = [r('2025-01-01', 4), r('2025-06-01', 6)];
		const found = pairFinding({ ...def, b: 'creatinine' }, kUp, zero, v)!;
		expect(found.values[1].change).toBeUndefined();
	});
});
