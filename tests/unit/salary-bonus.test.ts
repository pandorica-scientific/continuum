// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
	bonusLabelSubset,
	detectBonus,
	extractCandidates,
	mergeSalaryYears,
	salaryStats
} from '#lib/salary.ts';

const czech = [
	'Hrubá mzda 62 000,00',
	'Prémie 8 000,00',
	'Zdravotní pojištění 2 790,00',
	'Sociální pojištění 4 340,00',
	'Záloha na daň 6 150,00',
	'K výplatě 45 231,00'
];

const english = [
	'Basic pay 4,200.00',
	'Performance bonus 1,150.00',
	'Income tax 812.00',
	'Net pay 3,538.00'
];

describe('detectBonus', () => {
	it('finds a Czech bonus line', () => {
		expect(detectBonus(extractCandidates(czech, 'CZK'))).toBe(800000n);
	});

	it('finds an English bonus line', () => {
		expect(detectBonus(extractCandidates(english, 'EUR'))).toBe(115000n);
	});

	it('sums several bonus lines on one slip', () => {
		// A slip can carry a monthly premium and a one-off award separately.
		const lines = ['Hrubá mzda 62 000,00', 'Prémie 8 000,00', 'Mimořádná odměna 12 000,00'];
		expect(detectBonus(extractCandidates(lines, 'CZK'))).toBe(2000000n);
	});

	it('matches with or without diacritics, the way the pay reader does', () => {
		expect(detectBonus(extractCandidates(['Odmena 5 000,00'], 'CZK'))).toBe(500000n);
		expect(detectBonus(extractCandidates(['Odměna 5 000,00'], 'CZK'))).toBe(500000n);
	});

	it('recognises a thirteenth salary', () => {
		expect(detectBonus(extractCandidates(['13. plat 40 000,00'], 'CZK'))).toBe(4000000n);
	});

	it('is null when the slip has no bonus, rather than zero', () => {
		// Null means "this slip did not say"; zero would claim it said none.
		const plain = ['Hrubá mzda 62 000,00', 'K výplatě 45 231,00'];
		expect(detectBonus(extractCandidates(plain, 'CZK'))).toBeNull();
	});

	it('does not mistake a bonus-shaped word inside a longer one', () => {
		expect(detectBonus(extractCandidates(['Bonusový program poplatek 100,00'], 'CZK'))).toBeNull();
	});

	it('prefers a learned label over the keywords', () => {
		// The same mechanism the pay amount already uses: a correction teaches it.
		const lines = ['Hrubá mzda 62 000,00', 'Pohyblivá složka 9 000,00'];
		expect(detectBonus(extractCandidates(lines, 'CZK'), ['pohyblivá složka'])).toBe(900000n);
	});
});

describe('salaryStats with bonuses', () => {
	const month = (periodMonth: string, gross: bigint, net: bigint, bonus?: bigint) => ({
		periodMonth,
		grossMinor: gross,
		netMinor: net,
		bonusMinor: bonus ?? null
	});

	it('separates base from bonus in the yearly gross', () => {
		const rows = salaryStats(
			[month('2025-01', 7000000n, 5000000n, 1000000n), month('2025-02', 6000000n, 4500000n)],
			null
		);
		expect(rows[0].grossTotalMinor).toBe(13000000n);
		expect(rows[0].bonusTotalMinor).toBe(1000000n);
		expect(rows[0].baseTotalMinor).toBe(12000000n);
	});

	it('totals the year’s net separately from its gross', () => {
		const rows = salaryStats(
			[month('2025-01', 7000000n, 5000000n), month('2025-02', 6000000n, 4500000n)],
			null
		);
		expect(rows[0].netTotalMinor).toBe(9500000n);
	});

	it('marks a year that does not have twelve net months', () => {
		// A partial year must not read as a pay cut beside a complete one.
		const rows = salaryStats([month('2025-01', 7000000n, 5000000n)], null);
		expect(rows[0].netMonths).toBe(1);
		expect(rows[0].netComplete).toBe(false);
	});

	it('calls a full twelve months complete', () => {
		const months = Array.from({ length: 12 }, (_, i) =>
			month(`2025-${String(i + 1).padStart(2, '0')}`, 6000000n, 4500000n)
		);
		expect(salaryStats(months, null)[0].netComplete).toBe(true);
	});

	it('reports base change apart from total change, so a bonus is not a raise', () => {
		// Base is flat across years; only the bonus year's total should move.
		const rows = salaryStats(
			[
				month('2024-01', 7000000n, 5000000n),
				month('2025-01', 8000000n, 5600000n, 1000000n),
				month('2026-01', 7000000n, 5000000n)
			],
			null
		);
		expect(rows[1].deltaPct).toBeGreaterThan(0);
		expect(rows[1].baseDeltaPct).toBe(0);
		expect(rows[2].baseDeltaPct).toBe(0);
	});

	it('carries a null bonus through as no bonus rather than as zero base', () => {
		const rows = salaryStats([month('2025-01', 7000000n, 5000000n)], null);
		expect(rows[0].bonusTotalMinor).toBe(0n);
		expect(rows[0].baseTotalMinor).toBe(7000000n);
	});

	it('never reports a negative base when a bonus exceeds the stated gross', () => {
		// Clamped to zero rather than going negative.
		const rows = salaryStats([month('2025-01', 500000n, 400000n, 900000n)], null);
		expect(rows[0].baseTotalMinor).toBe(0n);
	});
});

describe('bonusLabelSubset', () => {
	const twoLines = extractCandidates(
		['Hrubá mzda 62 000,00', 'Prémie 8 000,00', 'Mimořádná odměna 12 000,00'],
		'CZK'
	);

	it('finds the two labels behind a summed total', () => {
		// Regression: subset-sum label matching used to return nothing here.
		expect(bonusLabelSubset(twoLines, 2000000n)?.sort()).toEqual(
			['mimořádná odměna', 'prémie'].sort()
		);
	});

	it('prefers a single line when one matches exactly', () => {
		expect(bonusLabelSubset(twoLines, 800000n)).toEqual(['prémie']);
	});

	it('returns null when no subset of bonus lines sums to the total', () => {
		expect(bonusLabelSubset(twoLines, 999n)).toBeNull();
	});

	it('never reaches outside the bonus lines to reach the total', () => {
		// 62 000 is gross, not a bonus, so it must stay out of the subset search.
		expect(bonusLabelSubset(twoLines, 6200000n)).toBeNull();
	});
});

describe('detectBonus with learned labels', () => {
	it('sums every learned label present on the slip', () => {
		const c = extractCandidates(['Roční odměna 5 000,00', 'Cílová složka 3 000,00'], 'CZK');
		expect(detectBonus(c, ['roční odměna', 'cílová složka'])).toBe(800000n);
	});

	it('falls back to the keywords when no learned label is on this slip', () => {
		const c = extractCandidates(['Prémie 8 000,00'], 'CZK');
		expect(detectBonus(c, ['cílová složka'])).toBe(800000n);
	});
});

describe('detectBonus on tabular slips', () => {
	// Regression: summing every match on the row added the tax columns to the bonus.
	const row = 'AIP bonus 65 251 65 251 Calculated advance tax 202 441 34 823';

	it('reports the award once, not the whole row', () => {
		expect(detectBonus(extractCandidates([row], 'CZK'))).toBe(6525100n);
	});

	it('leaves the bonus at or below gross, which is what made the month recordable', () => {
		const c = extractCandidates(
			['(1) Empl. rel. 01.10.2025 Gross salary 201 019 AIP bonus 65 251', row],
			'CZK'
		);
		expect(detectBonus(c)!).toBeLessThanOrEqual(20101900n);
	});

	it('still sums a genuine two-line bonus, where each label ends at its keyword', () => {
		const lines = ['Prémie 8 000,00', 'Mimořádná odměna 12 000,00'];
		expect(detectBonus(extractCandidates(lines, 'CZK'))).toBe(2000000n);
	});
});

describe('salaryStats with equity', () => {
	it('adds vested equity to its year without touching base or gross', () => {
		const years = salaryStats(
			[
				{ periodMonth: '2026-01', grossMinor: 100_000n },
				{ periodMonth: '2026-02', grossMinor: 100_000n }
			],
			null,
			[
				{ year: 2026, valueMinor: 300_000n, onPayslip: false, vested: true },
				{ year: 2026, valueMinor: 50_000n, onPayslip: true, vested: true }
			]
		);
		expect(years[0].grossTotalMinor).toBe(200_000n);
		expect(years[0].baseTotalMinor).toBe(200_000n);
		expect(years[0].equityTotalMinor).toBe(350_000n);
		expect(years[0].equityOnPayslipMinor).toBe(50_000n);
	});
	it('lists a year that has only equity, with no monthly figure', () => {
		const years = salaryStats([], null, [
			{ year: 2027, valueMinor: 1n, onPayslip: false, vested: true }
		]);
		expect(years.map((y) => y.year)).toEqual([2027]);
		expect(years[0].grossMonths).toBe(0);
		expect(years[0].avgMonthlyMinor).toBe(0n);
	});
	it('keeps the unvested half of a year nameable, and counts it in the total', () => {
		// Both halves land in the same year (vestValues decides which), but a
		// screen has to be able to say which part is settled and which is a
		// quote that moves — so the unvested half is carried separately too.
		const years = salaryStats([{ periodMonth: '2026-01', grossMinor: 100_000n }], null, [
			{ year: 2026, valueMinor: 300_000n, onPayslip: false, vested: true },
			{ year: 2026, valueMinor: 500_000n, onPayslip: false, vested: false }
		]);
		expect(years[0].equityTotalMinor).toBe(800_000n);
		expect(years[0].equityUnvestedMinor).toBe(500_000n);
	});

	it('counts equity in the change line without letting it touch base or pay', () => {
		// 2025 pays 100k a month and grants nothing; 2026 pays the same and
		// grants 1 200 000. Pay did not move, so deltaPct is 0 — but the offer
		// did, and compDeltaPct is what says so.
		const months = (year: number) =>
			Array.from({ length: 12 }, (_, i) => ({
				periodMonth: `${year}-${String(i + 1).padStart(2, '0')}`,
				grossMinor: 100_000n
			}));
		const years = salaryStats([...months(2025), ...months(2026)], null, [
			{ year: 2026, valueMinor: 1_200_000n, onPayslip: false, vested: false }
		]);
		const [, latest] = years;
		expect(latest.deltaPct).toBe(0);
		expect(latest.baseDeltaPct).toBe(0);
		// 100 000 a month becomes 200 000 with the grant spread over the year.
		expect(latest.compDeltaPct).toBe(100);
	});

	it('sums equity across people in the household view', () => {
		const a = salaryStats([], null, [
			{ year: 2026, valueMinor: 10n, onPayslip: false, vested: true }
		]);
		const b = salaryStats([], null, [
			{ year: 2026, valueMinor: 5n, onPayslip: true, vested: true }
		]);
		const merged = mergeSalaryYears([a, b]);
		expect(merged[0].equityTotalMinor).toBe(15n);
		expect(merged[0].equityOnPayslipMinor).toBe(5n);
	});
});
