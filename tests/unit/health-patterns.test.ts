// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
	compile,
	findPatterns,
	matchMedicine,
	medicineKey,
	type PatternData,
	type PatternSubject,
	type Reading,
	type TakenMedicine
} from '#lib/health/patterns.ts';

const KNOWN = new Set(['tsh', 'ft4', 'calcium', 'albumin', 'creatinine', 'egfr', 'ferritin']);

const DATA: PatternData = {
	derived: [
		{
			key: 'calcium_corrected',
			name: 'Calcium, albumin-adjusted',
			unit: 'mmol/L',
			decimals: 2,
			inputs: ['calcium', 'albumin'],
			windowDays: 0,
			formula: 'calcium + 0.02 * (40 - albumin)',
			ranges: [{ low: 2.15, high: 2.55 }],
			sources: ['test']
		},
		{
			key: 'egfr_calc',
			name: 'eGFR',
			unit: 'mL/min/1.73m²',
			decimals: 0,
			inputs: ['creatinine'],
			windowDays: 0,
			formula:
				'142 * pow(min(creatinine / 88.4 / (0.7 * female + 0.9 * male), 1), -0.241 * female - 0.302 * male) * pow(max(creatinine / 88.4 / (0.7 * female + 0.9 * male), 1), -1.2) * pow(0.9938, age) * (1 + 0.012 * female)',
			sources: ['test']
		}
	],
	rules: [
		{
			id: 'hypo',
			title: 'TSH high with FT4 low',
			severity: 'attention',
			inputs: ['tsh', 'ft4'],
			when: 'tsh > tsh.high AND ft4 < ft4.low',
			windowDays: 30,
			unlessMedication: ['thyroid_hormone'],
			says: 'Often an underactive thyroid.',
			sources: ['test']
		},
		{
			id: 'levo_absorption',
			title: 'TSH up while taking levothyroxine with calcium',
			severity: 'info',
			inputs: ['tsh'],
			when: 'tsh > tsh.high',
			windowDays: 0,
			medication: { allOf: ['thyroid_hormone', 'calcium_supplement'] },
			says: 'Calcium near levothyroxine lowers its absorption.',
			sources: ['test']
		},
		{
			id: 'high_corrected_calcium',
			title: 'Corrected calcium high',
			severity: 'prompt',
			inputs: ['calcium_corrected'],
			when: 'calcium_corrected > 3.0',
			windowDays: 0,
			says: 'Worth contacting a doctor soon.',
			sources: ['test']
		}
	],
	medications: [
		{
			generic: 'levothyroxine',
			classes: ['thyroid_hormone'],
			names: ['levothyroxine', 'Euthyrox', 'L-Thyroxin Henning', 'Letrox'],
			affects: [{ analyte: 'tsh', how: 'Lowers TSH; the dose is set by it.' }],
			sources: ['test']
		},
		{
			generic: 'calcium carbonate',
			classes: ['calcium_supplement'],
			names: ['calcium carbonate', 'Vitacalcin', 'Calcium Sandoz'],
			affects: [],
			sources: ['test']
		}
	],
	trends: [
		{
			id: 'egfr_falling',
			analyte: 'egfr',
			title: 'eGFR falling',
			severity: 'attention',
			shape: 'slope_per_year',
			below: -5,
			minReadings: 3,
			minSpanDays: 365,
			says: 'Falling faster than ageing explains.',
			sources: ['test']
		},
		{
			id: 'ferritin_dropping',
			analyte: 'ferritin',
			title: 'Ferritin dropping',
			severity: 'info',
			shape: 'consecutive',
			count: 3,
			direction: 'down',
			minReadings: 4,
			minSpanDays: 0,
			says: 'Down three times running.',
			sources: ['test']
		}
	]
};

const compiled = compile(DATA, KNOWN);
const r = (on: string, value: number, low: number | null = null, high: number | null = null) =>
	({ on, value, low, high }) satisfies Reading;
const woman = { sex: 'female' as const, ageOn: () => 40 };

describe('health patterns', () => {
	it('fires a rule only when every value it needs was measured close together', () => {
		const together = new Map([
			['tsh', [r('2025-03-01', 8.1, 0.27, 4.2)]],
			['ft4', [r('2025-03-10', 9, 12, 22)]]
		]);
		expect(findPatterns(compiled, together, woman, []).findings.map((f) => f.id)).toEqual(['hypo']);

		const apart = new Map([
			['tsh', [r('2025-03-01', 8.1, 0.27, 4.2)]],
			['ft4', [r('2024-01-10', 9, 12, 22)]]
		]);
		expect(findPatterns(compiled, apart, woman, []).findings).toEqual([]);

		const half = new Map([['tsh', [r('2025-03-01', 8.1, 0.27, 4.2)]]]);
		expect(findPatterns(compiled, half, woman, []).findings).toEqual([]);
	});

	it('says nothing for a rule of optional values when none was measured', () => {
		const optional = compile(
			{
				...DATA,
				rules: [
					{
						...DATA.rules[0],
						id: 'either',
						inputs: [],
						optionalInputs: ['tsh', 'ft4'],
						when: 'tsh > 10 OR ft4 < 5'
					}
				]
			},
			KNOWN
		);
		expect(findPatterns(optional, new Map(), woman, []).findings).toEqual([]);
		const one = new Map([['tsh', [r('2025-03-01', 12)]]]);
		expect(findPatterns(optional, one, woman, []).findings.map((f) => f.id)).toEqual(['either']);
	});

	it('uses only the latest reading of each test', () => {
		const resolved = new Map([
			['tsh', [r('2024-01-01', 9, 0.27, 4.2), r('2025-03-01', 2, 0.27, 4.2)]],
			['ft4', [r('2024-01-01', 9, 12, 22), r('2025-03-01', 15, 12, 22)]]
		]);
		expect(findPatterns(compiled, resolved, woman, []).findings).toEqual([]);
	});

	it('stands a rule down when a medicine taken that day explains it, and needs one when it says so', () => {
		const readings = new Map([
			['tsh', [r('2025-03-01', 8.1, 0.27, 4.2)]],
			['ft4', [r('2025-03-01', 9, 12, 22)]]
		]);
		const levo: TakenMedicine = {
			name: 'Euthyrox 75 µg',
			startedOn: '2024-01-01',
			stoppedOn: null
		};
		const calcium = { name: 'Vitacalcin 500 mg', startedOn: '2025-01-01', stoppedOn: null };
		const ids = (meds: TakenMedicine[]) =>
			findPatterns(compiled, readings, woman, meds).findings.map((f) => f.id);

		expect(ids([levo])).toEqual([]);
		expect(ids([levo, calcium])).toEqual(['levo_absorption']);
		expect(findPatterns(compiled, readings, woman, [levo, calcium]).findings[0].medicines).toEqual([
			'Euthyrox 75 µg',
			'Vitacalcin 500 mg'
		]);
		// Stopped before the sample: neither explains it nor counts.
		expect(ids([{ ...levo, stoppedOn: '2024-12-01' }])).toEqual(['hypo']);
	});

	it('derives values from readings taken the same day', () => {
		const readings = new Map([
			['calcium', [r('2025-03-01', 2.9), r('2025-04-01', 2.3)]],
			['albumin', [r('2025-03-01', 25), r('2025-05-01', 40)]]
		]);
		const result = findPatterns(compiled, readings, woman, []);
		expect(result.derived.get('calcium_corrected')).toEqual([
			{ on: '2025-03-01', value: 3.2, low: 2.15, high: 2.55 }
		]);
		expect(result.findings.map((f) => f.id)).toEqual(['high_corrected_calcium']);
	});

	it('computes CKD-EPI 2021 to the published worked example', () => {
		// A 50-year-old woman with creatinine 1.0 mg/dL (88.4 µmol/L): about 69.
		const readings = new Map([['creatinine', [r('2025-03-01', 88.4)]]]);
		const fifty = { sex: 'female' as const, ageOn: () => 50 };
		expect(findPatterns(compiled, readings, fifty, []).derived.get('egfr_calc')?.[0].value).toBe(
			69
		);
		// Nobody said which sex: no answer rather than the wrong one.
		const unknown = { sex: null, ageOn: () => 50 };
		expect(findPatterns(compiled, readings, unknown, []).derived.has('egfr_calc')).toBe(false);
	});

	it('finds trends across readings', () => {
		const falling = new Map([
			['egfr', [r('2022-01-01', 90), r('2023-01-01', 82), r('2024-01-01', 74)]],
			[
				'ferritin',
				[r('2024-01-01', 80), r('2024-04-01', 60), r('2024-07-01', 40), r('2024-10-01', 25)]
			]
		]);
		const ids = findPatterns(compiled, falling, woman, []).findings.map((f) => f.id);
		expect(ids).toEqual(['egfr_falling', 'ferritin_dropping']);

		const steady = new Map([
			['egfr', [r('2022-01-01', 90), r('2023-01-01', 88), r('2024-01-01', 87)]]
		]);
		expect(findPatterns(compiled, steady, woman, []).findings).toEqual([]);
	});

	it('measures a change on a medicine from the last reading before it started', () => {
		const onCalcium = compile(
			{
				...DATA,
				trends: [
					{
						id: 'creatinine_up_on_calcium',
						analyte: 'creatinine',
						title: 'Creatinine up',
						severity: 'attention',
						shape: 'relative_change',
						from: 'baseline',
						above: 0.3,
						minReadings: 2,
						minSpanDays: 0,
						medication: { anyOf: ['calcium_supplement'] },
						says: 'Up since starting.',
						sources: ['test']
					}
				]
			},
			KNOWN
		);
		const calcium = { name: 'Vitacalcin', startedOn: '2025-01-01', stoppedOn: null };
		const ids = (values: [string, number][]) =>
			findPatterns(onCalcium, new Map([['creatinine', values.map(([on, v]) => r(on, v))]]), woman, [
				calcium
			]).findings.map((f) => f.id);
		// 60 long before, 70 just before starting, 95 after: +36 % from 70.
		expect(
			ids([
				['2023-01-01', 60],
				['2024-12-01', 70],
				['2025-03-01', 95]
			])
		).toEqual(['creatinine_up_on_calcium']);
		// 75 just before, 95 after: +27 %, though +58 % from the very first.
		expect(
			ids([
				['2023-01-01', 60],
				['2024-12-01', 75],
				['2025-03-01', 95]
			])
		).toEqual([]);
		// Nothing before the start: measured from the first reading after it.
		expect(
			ids([
				['2025-02-01', 70],
				['2025-03-01', 95]
			])
		).toEqual(['creatinine_up_on_calcium']);
	});

	it('counts a crossing only between the last two readings', () => {
		const crossing = compile(
			{
				...DATA,
				trends: [
					{
						id: 'tsh_crossed',
						analyte: 'tsh',
						title: 'TSH crossed 4',
						severity: 'info',
						shape: 'crosses',
						threshold: 4,
						direction: 'up',
						minReadings: 2,
						minSpanDays: 0,
						says: 'Crossed.',
						sources: ['test']
					}
				]
			},
			KNOWN
		);
		const ids = (values: number[]) =>
			findPatterns(
				crossing,
				new Map([['tsh', values.map((v, i) => r(`202${i}-01-01`, v))]]),
				woman,
				[]
			).findings.map((f) => f.id);
		expect(ids([5, 3, 4.5])).toEqual(['tsh_crossed']);
		expect(ids([3, 5, 6])).toEqual([]);
	});

	it('needs every latest reading past a limit for a persistent trend', () => {
		const trend = (shape: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
			compile(
				{
					...DATA,
					trends: [
						{
							id: 'stays',
							analyte: 'egfr',
							title: 'Stays',
							severity: 'attention',
							shape: 'persistent',
							...shape,
							minReadings: 2,
							minSpanDays: 90,
							says: 'Stays.',
							sources: ['test'],
							...extra
						} as PatternData['trends'][number]
					]
				},
				KNOWN
			);
		const ids = (
			compiled: ReturnType<typeof compile>,
			values: [string, number, number?][],
			subject: PatternSubject = woman
		) =>
			findPatterns(
				compiled,
				new Map([['egfr', values.map(([on, v, high]) => r(on, v, null, high ?? null))]]),
				subject,
				[]
			).findings.map((f) => f.id);
		const below60 = trend({ below: 60 });
		expect(
			ids(below60, [
				['2024-01-01', 70],
				['2024-03-01', 55],
				['2024-07-01', 52]
			])
		).toEqual(['stays']);
		// One back above 60 starts the run again: 52 alone is not 90 days.
		expect(
			ids(below60, [
				['2024-01-01', 55],
				['2024-03-01', 65],
				['2024-07-01', 52]
			])
		).toEqual([]);
		// Latest back above 60: not persistent now.
		expect(
			ids(below60, [
				['2024-01-01', 55],
				['2024-07-01', 58],
				['2024-09-01', 61]
			])
		).toEqual([]);
		// Too close together.
		expect(
			ids(below60, [
				['2024-06-01', 55],
				['2024-07-01', 52]
			])
		).toEqual([]);

		const atLeast = trend({ atLeast: 60 });
		expect(
			ids(atLeast, [
				['2024-01-01', 60],
				['2024-07-01', 60]
			])
		).toEqual(['stays']);

		// Against each reading's own range, not a figure.
		const outside = trend({ outside: 'high' });
		expect(
			ids(outside, [
				['2024-01-01', 50, 45],
				['2024-07-01', 40, 35]
			])
		).toEqual(['stays']);
		expect(
			ids(outside, [
				['2024-01-01', 50, 45],
				['2024-07-01', 40, 45]
			])
		).toEqual([]);

		// Only from an age.
		const adults = trend({ below: 60 }, { ageFrom: 18 });
		const values: [string, number][] = [
			['2024-01-01', 55],
			['2024-07-01', 52]
		];
		expect(ids(adults, values)).toEqual(['stays']);
		expect(ids(adults, values, { sex: 'female', ageOn: () => 12 })).toEqual([]);
		expect(ids(adults, values, { sex: 'female', ageOn: () => null })).toEqual([]);
	});

	it('measures an absolute change from before a medicine started', () => {
		const rise = compile(
			{
				...DATA,
				trends: [
					{
						id: 'up_on_calcium',
						analyte: 'creatinine',
						title: 'Up',
						severity: 'attention',
						shape: 'change',
						from: 'baseline',
						above: 14,
						minReadings: 2,
						minSpanDays: 0,
						medication: { anyOf: ['calcium_supplement'] },
						says: 'Up.',
						sources: ['test']
					}
				]
			},
			KNOWN
		);
		const ids = (values: [string, number][]) =>
			findPatterns(rise, new Map([['creatinine', values.map(([on, v]) => r(on, v))]]), woman, [
				{ name: 'Vitacalcin', startedOn: '2025-01-01', stoppedOn: null }
			]).findings.map((f) => f.id);
		expect(
			ids([
				['2024-12-01', 70],
				['2025-06-01', 85]
			])
		).toEqual(['up_on_calcium']);
		expect(
			ids([
				['2024-12-01', 72],
				['2025-06-01', 85]
			])
		).toEqual([]);
	});

	it('says which results a medicine taken at the time is known to move', () => {
		const readings = new Map([['tsh', [r('2025-03-01', 1.2, 0.27, 4.2)]]]);
		const effects = findPatterns(compiled, readings, woman, [
			{ name: 'Euthyrox 75 µg', startedOn: '2024-01-01', stoppedOn: null }
		]).effects;
		expect(effects).toMatchObject([
			{ medicine: 'Euthyrox 75 µg', generic: 'levothyroxine', analyte: 'tsh' }
		]);
	});

	it('matches a typed medicine name by whole words, without its strength', () => {
		expect(medicineKey('L-Thyroxin Henning 50 µg')).toBe('l thyroxin henning');
		expect(matchMedicine('L-Thyroxin Henning 50', DATA.medications).map((m) => m.generic)).toEqual([
			'levothyroxine'
		]);
		expect(matchMedicine('euthyrox', DATA.medications)).toHaveLength(1);
		expect(matchMedicine('Letrozole 2.5 mg', DATA.medications)).toEqual([]);
	});

	it('refuses a rule that reads a name nothing defines', () => {
		expect(() =>
			compile({ ...DATA, rules: [{ ...DATA.rules[0], when: 'tshh > 4' }] }, KNOWN)
		).toThrow(/tshh/);
	});
});
