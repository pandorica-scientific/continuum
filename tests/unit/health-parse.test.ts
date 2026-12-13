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
		expect(parseRange('0,00 / 40,00')).toMatchObject({ low: 0, high: 40 });
		expect(parseRange('135,00/ 175,00')).toMatchObject({ low: 135, high: 175 });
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

	it('reads a range printed before the value, behind a lab code', () => {
		expect(row('13358\tB.pertussis IgG\t0,00 / 40,00\t20 arb.j.\tnegati')).toMatchObject({
			rawName: 'B.pertussis IgG',
			value: 20,
			rawUnit: 'arb.j.',
			rangeLow: 0,
			rangeHigh: 40,
			printedFlag: 'normal',
			extraValues: 0,
			hasEvidence: true
		});
		expect(row('01990\tHemoglobin\t135,00/ 175,00\t156 g/l\t|\t|*|')).toMatchObject({
			rawName: 'Hemoglobin',
			value: 156,
			rawUnit: 'g/l',
			rangeLow: 135,
			rangeHigh: 175,
			extraValues: 0
		});
		// The same row from OCR, with no cells to go by.
		expect(row('13358 B.pertussis IgG 0,00 / 40,00 20 arb.j. negati')).toMatchObject({
			rawName: 'B.pertussis IgG',
			value: 20,
			rangeHigh: 40
		});
	});

	it('reads the 1 a Czech lab prints for a ratio as the unit, not another value', () => {
		expect(row('02095\tHematokrit\t0,40 / 0,50\t0,45 1\t|\t|*|')).toMatchObject({
			rawName: 'Hematokrit',
			value: 0.45,
			rawUnit: '1',
			rangeLow: 0.4,
			rangeHigh: 0.5,
			extraValues: 0
		});
	});

	it('reads an empty range and a word result', () => {
		expect(row('52758\tHemolýza-index\t/\tnegat')).toMatchObject({
			rawName: 'Hemolýza-index',
			value: null,
			valueText: 'negat',
			rawRange: null,
			printedFlag: 'normal'
		});
		expect(row('05465\tCh. pne/IgM MIF\t/\tnegat.')).toMatchObject({
			rawName: 'Ch. pne/IgM MIF',
			valueText: 'negat.'
		});
	});

	it('reads the verdict a lab prints beside an antibody', () => {
		expect(row('00168\tB.pertussis IgA\t0,00 / 10,00\t11 arb.j.\tsporn')).toMatchObject({
			printedFlag: 'abnormal'
		});
		expect(row('16130\tAnti-B.parapertussis IgA\t0,00 / 0,90\t3,6 kU/l\tpoziti')).toMatchObject({
			value: 3.6,
			rawUnit: 'kU/l',
			printedFlag: 'abnormal'
		});
	});

	it('reads a range printed after the value with its dash at the end', () => {
		expect(row('01153\tBilirubin celkový\t!\t49\tμmol/l\tL\t|\t| | * |\t2 17\t-')).toMatchObject({
			rawName: 'Bilirubin celkový',
			value: 49,
			rawUnit: 'μmol/l',
			rangeLow: 2,
			rangeHigh: 17,
			extraValues: 0
		});
		expect(row('00581\tALT\t!\t0,56\tμkat/l\tL\t|\t|*|\t|\t0,17\t-\t0,78')).toMatchObject({
			rawName: 'ALT',
			value: 0.56,
			rangeLow: 0.17,
			rangeHigh: 0.78
		});
		expect(row('03409\tpH\t!\t6\t-\tL\t|\t| |* |\t4,5 5,5\t-')).toMatchObject({
			rawName: 'pH',
			value: 6,
			rawUnit: null,
			rangeLow: 4.5,
			rangeHigh: 5.5
		});
		expect(row('12303\tGlukóza\t!\tnegat.')).toMatchObject({
			rawName: 'Glukóza',
			valueText: 'negat.'
		});
	});

	it('does not take an address for a result', () => {
		expect(row('Nádražní 12 , 110 00 Praha 1')?.hasEvidence ?? false).toBe(false);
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
		// The urine glucose is filed as urine, never as a blood glucose.
		expect(resolved.at(-1)?.key).toBe('urine_glucose');
	});
});

// The layout of a Czech GP's lab printout: the national lab code, the name, the
// range BEFORE the value, value and unit in one cell, then the lab's verdict or
// a little bar showing where the value sits. Values are made up.
const RANGE_FIRST_REPORT: [number, string][] = [
	[1, 'Ordinace Příklad s.r.o.'],
	[1, 'Nádražní 12 , 110 00 Praha 1'],
	[1, 'Laboratorní výsledky pacienta'],
	[1, 'Pacient:\tJan Novák\tč. pojištěnce: 850101/0000\tPoj: 111'],
	[1, 'Datum odběru: 03.02.2026 0 Datum zpracování:\t04.02.2026\tČíslo vzorku:'],
	[1, 'Kód\tNázev\tRef. meze\tHodnota\tHodn'],
	[1, '52758\tHemolýza-index\t/\tnegat'],
	[1, '52770\tChylóza-index\t/\tnegat'],
	[1, '52764\tIkterita-index\t/\tnegat'],
	[1, '05465\tCh. pne/IgM MIF\t/\tnegat.'],
	[1, '05459\tCh. pne/IgG MIF\t/\tnegat.'],
	[1, '13358\tB.pertussis IgG\t0,00 / 40,00\t12 arb.j.\tnegati'],
	[1, '00168\tB.pertussis IgA\t0,00 / 10,00\t14 arb.j.\tpoziti'],
	[1, '16132\tAnti-B.parapertussis IgG\t0,00 / 0,90\t0,4 kU/l\tnegati'],
	[1, '05886\tMycoplasma p. IgG\t0,00 / 16,00\t9,5 arb.j.\t|\t| |'],
	[1, '05890\tMycoplasma p. IgM\t0,00 / 0,80\t0,3 arb.j.\t|\t|*|'],
	[1, '01673\tErytrocyty\t4,00 / 5,80\t5,01 10^12/l |\t|*|'],
	[1, '01990\tHemoglobin\t135,00/ 175,00\t149 g/l\t|\t|*|'],
	[1, '02095\tHematokrit\t0,40 / 0,50\t0,44 1\t|\t|*|'],
	[1, '1 / 2\tVytištěno:\t05.02.2026\t08:00'],
	[2, 'Ordinace Příklad s.r.o.'],
	[2, 'Nádražní 12 , 110 00 Praha 1'],
	[2, 'Laboratorní výsledky pacienta'],
	[2, '04768\tRDW\t10,00/ 15,20\t13,1 1\t|\t|*|'],
	[2, '13808\tLeukocyty-abs\t4,00 / 10,00\t6,20 10^9/l\t|\t|*|'],
	[2, '03616\tNeutrofily-abs\t2,00 / 7,00\t3,90 10^9/l\t|\t|*|'],
	[2, '03620\tNeutrofily\t45,00/ 70,00\t62,9 1\t|\t|*|'],
	[2, '03503\tEozinofily\t0,00 / 5,00\t0,7 1\t|\t|*|'],
	[2, '20502\tLaboratorní nález obecný\t/'],
	[2, '2 / 2\tVytištěno:\t05.02.2026\t08:00']
];

describe('parseReport, range before value', () => {
	const report = parseReport(RANGE_FIRST_REPORT.map(([page, text]) => ({ text, page })));

	it('names the practice, not the title of the page', () => {
		expect(report.labName).toBe('Ordinace Příklad s.r.o.');
		expect(report.collectedOn).toBe('2026-02-03');
	});

	it('reads every result row, and not the address the pages repeat', () => {
		expect(report.rows.map((r) => r.rawName)).toEqual([
			'Hemolýza-index',
			'Chylóza-index',
			'Ikterita-index',
			'Ch. pne/IgM MIF',
			'Ch. pne/IgG MIF',
			'B.pertussis IgG',
			'B.pertussis IgA',
			'Anti-B.parapertussis IgG',
			'Mycoplasma p. IgG',
			'Mycoplasma p. IgM',
			'Erytrocyty',
			'Hemoglobin',
			'Hematokrit',
			'RDW',
			'Leukocyty-abs',
			'Neutrofily-abs',
			'Neutrofily',
			'Eozinofily'
		]);
	});

	it('matches and converts every row', () => {
		const index = buildIndex(CATALOGUE);
		const subject = { sex: 'male' as const, age: 34 };
		const resolved = Object.fromEntries(
			report.rows.map((r) => {
				const match = matchName(r.rawName, index, { unit: r.rawUnit });
				const analyte = match ? catalogueAnalyte(match.key)! : null;
				const result = resolveRow(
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
				);
				return [r.rawName, { key: match?.key ?? null, ...result }];
			})
		);
		const keys = Object.fromEntries(Object.entries(resolved).map(([name, r]) => [name, r.key]));
		expect(keys).toEqual({
			'Hemolýza-index': 'hemolysis_index',
			'Chylóza-index': 'lipemia_index',
			'Ikterita-index': 'icterus_index',
			'Ch. pne/IgM MIF': 'chlamydia_pneumoniae_igm',
			'Ch. pne/IgG MIF': 'chlamydia_pneumoniae_igg',
			'B.pertussis IgG': 'pertussis_igg',
			'B.pertussis IgA': 'pertussis_iga',
			'Anti-B.parapertussis IgG': 'parapertussis_igg',
			'Mycoplasma p. IgG': 'mycoplasma_igg',
			'Mycoplasma p. IgM': 'mycoplasma_igm',
			Erytrocyty: 'rbc',
			Hemoglobin: 'hgb',
			Hematokrit: 'hct',
			RDW: 'rdw',
			'Leukocyty-abs': 'wbc',
			'Neutrofily-abs': 'neut_abs',
			Neutrofily: 'neut_pct',
			Eozinofily: 'eos_pct'
		});
		expect(resolved['B.pertussis IgG']).toMatchObject({ canonicalValue: 12, flag: 'normal' });
		expect(resolved['B.pertussis IgA']).toMatchObject({ canonicalValue: 14, flag: 'high' });
		expect(resolved['Anti-B.parapertussis IgG']).toMatchObject({ canonicalValue: 0.4 });
		expect(resolved.Hemoglobin).toMatchObject({ canonicalValue: 149, flag: 'normal' });
		// "1" is a fraction for the haematocrit and a percentage for the rest,
		// and the printed range says which.
		expect(resolved.Hematokrit.canonicalValue).toBeCloseTo(44, 6);
		expect(resolved.Hematokrit.canonicalHigh).toBeCloseTo(50, 6);
		expect(resolved.RDW).toMatchObject({ canonicalValue: 13.1, canonicalHigh: 15.2 });
		expect(resolved.Neutrofily).toMatchObject({ canonicalValue: 62.9, flag: 'normal' });
		expect(resolved.Eozinofily).toMatchObject({ canonicalValue: 0.7, flag: 'normal' });
		expect(resolved['Hemolýza-index'].flag).toBe('normal');
	});
});

// The older layout of the same practice ("Výsledkový list"): a "!" column after
// every name and an "L" column after every figure, neither of them a flag, and
// the range's dash printed after both its figures. Values are made up.
const STATUS_COLUMN_REPORT: string[] = [
	'Ordinace Příklad s.r.o.',
	'Výsledkový list',
	'Datum odběru:\t26.08.2024 09:00',
	'Skup.\tKód\tNázev\tS\tNumVýs.\tHodn.\tRef. meze',
	'52758\tHemolýza-index\t!\tnegat.',
	'01153\tBilirubin celkový\t!\t21\tμmol/l\tL\t|\t| | * |\t2 17\t-',
	'00581\tALT\t!\t0,56\tμkat/l\tL\t|\t|*|\t|\t0,17\t-\t0,78',
	'01898\tGlukóza\t!\t4,5 mmol/l\tL\t|\t|*|\t|\t3,6 5,6\t-',
	'13358\tB.pertussis IgG\t!\t37 arb.j.\tL\tnegativní\t0 40\t-',
	'01678\tSedimentace\t!\t8 mm\tL\t|\t|*|\t|\t2 38\t-',
	'03503\tEozinofily\t!\t0,7 1\tL\t|\t|*|\t|\t0 5\t-',
	'03409\tpH\t!\t6 -\tL\t|\t| |* |\t4,5 5,5\t-',
	'12314\tBílkovina\t!\tnegat.',
	'03371\tKrev\t!\tnegat.',
	'12303\tGlukóza\t!\tnegat.',
	'12320\tUrobilinogen\t!\t3,2 μmol/l\tL\t|\t|*|\t|\t3,2 16\t-',
	'03280\tBilirubin\t!\tnegat.',
	'12309\tKetolátky\t!\tnegat.',
	'30275\tSpecif.hustota\t!\t1,011 g/l\tL\t|\t|*|\t|\t1 1,05\t-',
	'09144\tBakterie\t!\t20 10^6/l\tL\t|\t|*|\t|\t0 130\t-',
	'12334\tHlen\t!\t102 arb.j.\tL\t|\t|*|\t|\t0 264\t-'
];

describe('parseReport, status columns and an unprefixed urine section', () => {
	const report = parseReport(STATUS_COLUMN_REPORT.map((text) => ({ text, page: 1 })));
	const index = buildIndex(CATALOGUE);
	const read = report.rows.map((r) => {
		const match = matchName(r.rawName, index, {
			unit: r.rawUnit,
			word: r.value === null && r.valueText !== null
		});
		const analyte = match ? catalogueAnalyte(match.key)! : null;
		return {
			name: r.rawName,
			key: match?.key ?? null,
			printedFlag: r.printedFlag,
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
				{ sex: 'male', age: 32 }
			)
		};
	});

	it('takes neither column for a flag', () => {
		expect(read.map((r) => [r.name, r.printedFlag])).toEqual([
			['Hemolýza-index', 'normal'],
			['Bilirubin celkový', null],
			['ALT', null],
			['Glukóza', null],
			['B.pertussis IgG', 'normal'],
			['Sedimentace', null],
			['Eozinofily', null],
			['pH', null],
			['Bílkovina', 'normal'],
			['Krev', 'normal'],
			['Glukóza', 'normal'],
			['Urobilinogen', null],
			['Bilirubin', 'normal'],
			['Ketolátky', 'normal'],
			['Specif.hustota', null],
			['Bakterie', null],
			['Hlen', null]
		]);
		expect(read.flatMap((r) => r.warnings.filter((w) => /flags this/.test(w)))).toEqual([]);
	});

	it('files blood as blood and urine as urine, and flags by the range', () => {
		expect(read.map((r) => [r.name, r.key, r.canonicalValue, r.flag])).toEqual([
			['Hemolýza-index', 'hemolysis_index', null, 'normal'],
			['Bilirubin celkový', 'bilirubin', 21, 'high'],
			['ALT', 'alt', 33.6, 'normal'],
			['Glukóza', 'glucose', 4.5, 'normal'],
			['B.pertussis IgG', 'pertussis_igg', 37, 'normal'],
			['Sedimentace', 'esr', 8, 'normal'],
			['Eozinofily', 'eos_pct', 0.7, 'normal'],
			['pH', 'urine_ph', 6, 'high'],
			['Bílkovina', 'urine_protein', null, 'normal'],
			['Krev', 'urine_blood', null, 'normal'],
			['Glukóza', 'urine_glucose', null, 'normal'],
			['Urobilinogen', 'urine_urobilinogen', 3.2, 'normal'],
			['Bilirubin', 'urine_bilirubin', null, 'normal'],
			['Ketolátky', 'urine_ketones', null, 'normal'],
			['Specif.hustota', 'urine_sg', 1.011, 'normal'],
			['Bakterie', 'urine_bacteria', 20, 'normal'],
			['Hlen', 'urine_mucus', 102, 'normal']
		]);
	});
});

describe('a column every row carries', () => {
	it('is still a flag when it agrees with the ranges', () => {
		const lines = [
			'Glukóza\t7,1\tH\tmmol/l\t3,9 - 5,6',
			'Cholesterol\t6,2\tH\tmmol/l\t2,9 - 5,0',
			'LDL\t4,4\tH\tmmol/l\t1,2 - 3,0',
			'Triglyceridy\t2,9\tH\tmmol/l\t0,45 - 1,7',
			'Kyselina močová\t520\tH\tµmol/l\t200 - 420'
		].map((text) => ({ text, page: 1 }));
		expect(parseReport(lines).rows.map((r) => r.printedFlag)).toEqual([
			'high',
			'high',
			'high',
			'high',
			'high'
		]);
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
