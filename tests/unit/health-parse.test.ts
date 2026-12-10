// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
	datesIn,
	linesOf,
	parseLine,
	parseNumber,
	parseRange,
	parseReport
} from '#lib/health/parse.ts';
import { CATALOGUE, catalogueAnalyte, type RangeRule } from '#lib/health/catalogue.ts';
import { buildIndex, matchName } from '#lib/health/names.ts';
import { flagAgainst, resolveRow } from '#lib/health/canonical.ts';
import { ageOn, typicalRange } from '#lib/health/ranges.ts';

const row = (text: string) => parseLine({ text, page: 1 });

describe('parseNumber', () => {
	it('reads decimal commas and points', () => {
		expect(parseNumber('5,4')).toBe(5.4);
		expect(parseNumber('5.40')).toBe(5.4);
		expect(parseNumber('1.234,5')).toBe(1234.5);
		expect(parseNumber('1,234.5')).toBe(1234.5);
		expect(parseNumber('abc')).toBeNull();
	});
});

describe('parseRange', () => {
	it('reads the ways a range is printed', () => {
		expect(parseRange('3,90 - 5,60')).toMatchObject({ low: 3.9, high: 5.6 });
		expect(parseRange('(3.9–5.6)')).toMatchObject({ low: 3.9, high: 5.6 });
		expect(parseRange('[70 - 110]')).toMatchObject({ low: 70, high: 110 });
		expect(parseRange('< 5,0')).toMatchObject({ low: null, high: 5 });
		expect(parseRange('do 34')).toMatchObject({ low: null, high: 34 });
		expect(parseRange('bis 200')).toMatchObject({ low: null, high: 200 });
		expect(parseRange('> 1,0')).toMatchObject({ low: 1, high: null });
		expect(parseRange('od 0,27 do 4,20')).toMatchObject({ low: 0.27, high: 4.2 });
	});
});

describe('parseLine', () => {
	it('reads a Czech text-layer row, cell by cell', () => {
		expect(row('S-Glukóza\t5,4\tmmol/l\t3,90 - 5,60')).toMatchObject({
			rawName: 'S-Glukóza',
			value: 5.4,
			rawUnit: 'mmol/l',
			rangeLow: 3.9,
			rangeHigh: 5.6,
			printedFlag: null,
			hasEvidence: true
		});
	});

	it('reads a flagged Czech row with a microkatal unit', () => {
		expect(row('S-ALT\t1,25\t↑\tµkat/l\t0,10 - 0,78')).toMatchObject({
			value: 1.25,
			printedFlag: 'high',
			rawUnit: 'µkat/l',
			rangeHigh: 0.78
		});
	});

	it('reads an OCR row with no cells', () => {
		expect(row('Leukocyty 6,5 10^9/l 4,0 - 10,0')).toMatchObject({
			rawName: 'Leukocyty',
			value: 6.5,
			rawUnit: '10^9/l',
			rangeLow: 4,
			rangeHigh: 10
		});
	});

	it('reads an American row with the flag before the unit', () => {
		expect(row('Glucose 105 H mg/dL 65-99')).toMatchObject({
			rawName: 'Glucose',
			value: 105,
			printedFlag: 'high',
			rawUnit: 'mg/dL',
			rangeLow: 65,
			rangeHigh: 99
		});
	});

	it('reads a German row', () => {
		expect(row('Cholesterin gesamt 212 mg/dl < 200')).toMatchObject({
			rawName: 'Cholesterin gesamt',
			value: 212,
			rawUnit: 'mg/dl',
			rangeHigh: 200
		});
	});

	it('reads a Spanish row with dotted leaders and brackets', () => {
		expect(row('Glucosa ........ 98 mg/dL [70 - 110]')).toMatchObject({
			rawName: 'Glucosa',
			value: 98,
			rawUnit: 'mg/dL',
			rangeLow: 70,
			rangeHigh: 110
		});
	});

	it('reads a Polish row with "do" ranges', () => {
		expect(row('Cholesterol całkowity 5,8 mmol/l do 5,0')).toMatchObject({
			value: 5.8,
			rawUnit: 'mmol/l',
			rangeHigh: 5
		});
	});

	it('reads a value printed with its comparator', () => {
		expect(row('CRP < 0,6 mg/l 0 - 5')).toMatchObject({ value: 0.6, comparator: '<' });
		expect(row('CRP\t<0,6\tmg/l\t0 - 5')).toMatchObject({ value: 0.6, comparator: '<' });
	});

	it('reads a range printed before the unit', () => {
		expect(row('Kreatinin 88 64 - 104 µmol/l')).toMatchObject({
			value: 88,
			rawUnit: 'µmol/l',
			rangeLow: 64,
			rangeHigh: 104
		});
	});

	it('takes the first of several values and counts the rest', () => {
		expect(row('Glukóza 5,4 5,1 4,9 mmol/l 3,9-5,6')).toMatchObject({
			value: 5.4,
			extraValues: 2,
			rangeLow: 3.9
		});
	});

	it('reads a word result', () => {
		expect(row('HBsAg negativní')).toMatchObject({ value: null, valueText: 'negativní' });
	});

	it('reads a multi-word unit', () => {
		expect(row('eGFR 1,45 ml/s/1,73 m2 > 1,5')).toMatchObject({
			value: 1.45,
			rawUnit: 'ml/s/1,73 m2',
			rangeLow: 1.5
		});
	});

	it('leaves headers, dates and addresses alone', () => {
		expect(row('Datum odběru 12.03.2025 07:45')).toBeNull();
		expect(row('Rodné číslo 850312/1234')).toBeNull();
		expect(row('Strana 1 z 2')).toBeNull();
		expect(row('Tel 222 333 444')).toBeNull();
		expect(row('Vyšetření Výsledek Jednotky Ref. meze')).toBeNull();
	});
});

describe('datesIn', () => {
	it('reads day-first dates, and month-first only when the day cannot be', () => {
		expect(datesIn('12.03.2025')).toEqual(['2025-03-12']);
		expect(datesIn('2. 3. 2025')).toEqual(['2025-03-02']);
		expect(datesIn('2025-03-12')).toEqual(['2025-03-12']);
		expect(datesIn('03/25/2025')).toEqual(['2025-03-25']);
		expect(datesIn('31.02.2025')).toEqual([]);
	});
});

const CZECH_REPORT = `Laboratoř klinické biochemie a hematologie
Pacient: Jan Novák  Datum narození: 14.06.1985
Datum odběru: 12.03.2025 07:45   Vytištěno: 13.03.2025
Vyšetření	Výsledek	Jednotky	Ref. meze
B-Leukocyty	6,5	10^9/l	4,0 - 10,0
B-Erytrocyty	4,92	10^12/l	4,00 - 5,80
B-Hemoglobin	151	g/l	135 - 175
B-Hematokrit	0,442		0,400 - 0,500
Neutrofily %	58,1	%	45,0 - 70,0
Neutrofily abs.	3,78	10^9/l	2,00 - 7,00
S-Glukóza	5,9	↑	mmol/l	3,90 - 5,60
S-Kreatinin	91	µmol/l	64 - 104
S-ALT	0,62	µkat/l	0,10 - 0,78
S-Cholesterol	5,8	mmol/l	2,90 - 5,00
S-HDL cholesterol	1,32	mmol/l	1,00 - 2,10
S-TSH	2,15	mIU/l	0,27 - 4,20
U-Glukóza	negativní`;

describe('parseReport', () => {
	const lines = CZECH_REPORT.split('\n').map((text) => ({ text, page: 1 }));
	const report = parseReport(lines);

	it('finds the collection date by its label, not the birth date', () => {
		expect(report.collectedOn).toBe('2025-03-12');
		expect(report.collectedOnLabelled).toBe(true);
	});

	it('names the lab', () => {
		expect(report.labName).toMatch(/Laboratoř/);
	});

	it('reads every result row and nothing else', () => {
		expect(report.rows.map((r) => r.rawName)).toEqual([
			'B-Leukocyty',
			'B-Erytrocyty',
			'B-Hemoglobin',
			'B-Hematokrit',
			'Neutrofily %',
			'Neutrofily abs.',
			'S-Glukóza',
			'S-Kreatinin',
			'S-ALT',
			'S-Cholesterol',
			'S-HDL cholesterol',
			'S-TSH',
			'U-Glukóza'
		]);
	});

	it('matches and converts the whole panel end to end', () => {
		const index = buildIndex(CATALOGUE);
		const subject = { sex: 'male' as const, age: 39 };
		const resolved = report.rows.map((r) => {
			const match = matchName(r.rawName, index, { unit: r.rawUnit });
			const analyte = match ? catalogueAnalyte(match.key)! : null;
			return {
				key: match?.key ?? null,
				...resolveRow(
					{
						value: r.value,
						comparator: r.comparator,
						valueText: r.valueText,
						unit: r.rawUnit,
						rangeLow: r.rangeLow,
						rangeHigh: r.rangeHigh,
						printedFlag: r.printedFlag
					},
					analyte,
					subject
				)
			};
		});
		const byKey = Object.fromEntries(resolved.map((r) => [r.key ?? 'none', r]));
		expect(byKey.alt.canonicalValue).toBeCloseTo(37.2, 6);
		expect(byKey.alt.canonicalHigh).toBeCloseTo(46.8, 6);
		expect(byKey.alt.flag).toBe('normal');
		expect(byKey.hct.canonicalValue).toBeCloseTo(44.2, 6);
		expect(byKey.hct.flag).toBe('normal');
		expect(byKey.glucose.flag).toBe('high');
		expect(byKey.cholesterol.flag).toBe('high');
		expect(byKey.neut_pct.canonicalValue).toBe(58.1);
		expect(byKey.neut_abs.canonicalValue).toBe(3.78);
		// The urine glucose stays unmatched rather than becoming a blood glucose.
		expect(resolved.at(-1)?.key).toBeNull();
	});
});

describe('linesOf', () => {
	it('splits OCR text into non-empty lines', () => {
		expect(linesOf('a\n\n b \r\nc', 2)).toEqual([
			{ text: 'a', page: 2 },
			{ text: ' b', page: 2 },
			{ text: 'c', page: 2 }
		]);
	});
});

describe('resolveRow', () => {
	const glucose = catalogueAnalyte('glucose')!;
	const subject = { sex: null, age: null };
	const input = {
		value: 5.4,
		comparator: null,
		valueText: null,
		unit: 'mmol/l',
		rangeLow: null,
		rangeHigh: null,
		printedFlag: null
	};

	it('falls back to the typical range, and says so', () => {
		expect(resolveRow({ ...input, value: 6.2 }, glucose, subject)).toMatchObject({
			flag: 'high',
			rangeSource: 'typical'
		});
	});

	it('warns about a value no living person has', () => {
		const resolved = resolveRow({ ...input, value: 540 }, glucose, subject);
		expect(resolved.warnings.join(' ')).toMatch(/decimal point/);
	});

	it('warns when the report flag disagrees with the arithmetic', () => {
		const resolved = resolveRow(
			{ ...input, value: 5, rangeLow: 3.9, rangeHigh: 5.6, printedFlag: 'high' },
			glucose,
			subject
		);
		expect(resolved.warnings.join(' ')).toMatch(/flags this high/);
	});

	it('refuses a unit it cannot convert rather than charting it', () => {
		const resolved = resolveRow({ ...input, unit: 'U/l' }, glucose, subject);
		expect(resolved.canonicalValue).toBeNull();
		expect(resolved.warnings.join(' ')).toMatch(/does not convert/);
	});
});

describe('flagAgainst', () => {
	it('treats a below-detection value under the range as normal', () => {
		expect(flagAgainst(0.6, '<', 0, 5)).toBe('normal');
		expect(flagAgainst(6, null, 0, 5)).toBe('high');
		expect(flagAgainst(3, null, 3.9, 5.6)).toBe('low');
		expect(flagAgainst(1, null, null, null)).toBeNull();
	});
});

describe('typicalRange', () => {
	// Fixed bands, so the test is of the picking and not of today's data.
	const hgb: RangeRule[] = [
		{ ageFrom: 0.5, ageTo: 6, low: 105, high: 140 },
		{ ageFrom: 6, ageTo: 12, low: 115, high: 155 },
		{ ageFrom: 12, ageTo: 18, sex: 'female', low: 120, high: 160 },
		{ ageFrom: 12, ageTo: 18, sex: 'male', low: 130, high: 160 },
		{ ageFrom: 18, sex: 'female', low: 120, high: 160 },
		{ ageFrom: 18, sex: 'male', low: 135, high: 175 }
	];

	it('picks the band for the sex and age', () => {
		expect(typicalRange(hgb, { sex: 'female', age: 40 })).toMatchObject({ low: 120, high: 160 });
		expect(typicalRange(hgb, { sex: 'male', age: 40 })).toMatchObject({ low: 135, high: 175 });
		expect(typicalRange(hgb, { sex: 'male', age: 8 })).toMatchObject({ low: 115, high: 155 });
	});

	it('takes the envelope of both sexes when nobody said which', () => {
		expect(typicalRange(hgb, { sex: null, age: 40 })).toMatchObject({
			low: 120,
			high: 175,
			eitherSex: true
		});
	});

	it('assumes an adult when nobody said how old', () => {
		expect(typicalRange(hgb, { sex: 'female', age: null })).toMatchObject({
			low: 120,
			assumedAdult: true
		});
	});
});

describe('ageOn', () => {
	it('uses a birth date where there is one, the middle of the year where not', () => {
		expect(ageOn('2025-06-14', { date: '1985-06-14', year: null })).toBeCloseTo(40, 2);
		expect(ageOn('2025-07-01', { date: null, year: 1985 })).toBeCloseTo(40, 2);
		expect(ageOn('2025-07-01', { date: null, year: null })).toBeNull();
	});
});
