// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * One printed result, put into its analyte's own unit and held against a range.
 *
 * The parser read what the paper says; this works out what it means, and what
 * about it looks wrong. Every judgement here is shown to a person before a row
 * is filed, as a warning beside the row, so the rules can afford to be strict:
 * a warning nobody needed costs a glance, and a misread value charted as fact
 * costs a wrong conclusion about somebody's kidneys.
 */
import type { Analyte } from './catalogue';
import type { Comparator, Flag } from './parse';
import { typicalRange, type RangeSubject } from './ranges';
import { parseUnit, toCanonical, unitKey } from './units';

/** What resolving a row needs to know about its analyte. */
export type AnalyteFacts = Pick<
	Analyte,
	'key' | 'canonicalUnit' | 'molarMass' | 'conversions' | 'decimals'
> & {
	ranges?: Analyte['ranges'];
	plausible?: Analyte['plausible'];
};

export interface RowInput {
	value: number | null;
	comparator: Comparator | null;
	valueText: string | null;
	unit: string | null;
	rangeLow: number | null;
	rangeHigh: number | null;
	printedFlag: Flag | null;
}

export interface ResolvedRow {
	canonicalValue: number | null;
	canonicalUnit: string | null;
	/** The printed range in the canonical unit. */
	canonicalLow: number | null;
	canonicalHigh: number | null;
	/** Which range the flag was decided against. */
	rangeSource: 'printed' | 'typical' | null;
	flag: Flag | null;
	warnings: string[];
}

function round(value: number, decimals: number): number {
	const factor = 10 ** Math.max(decimals + 2, 2);
	return Math.round(value * factor) / factor;
}

/** Where a value sits against a range. A `<0.5` under a range starting at 0 is normal. */
export function flagAgainst(
	value: number,
	comparator: Comparator | null,
	low: number | null,
	high: number | null
): Flag | null {
	if (low === null && high === null) return null;
	const below = comparator === '<' || comparator === '<=';
	const above = comparator === '>' || comparator === '>=';
	if (high !== null && value > high && !below) return 'high';
	if (low !== null && value < low && !above) return 'low';
	if (high !== null && above && value >= high) return 'high';
	if (low !== null && below && value <= low) return 'low';
	return 'normal';
}

export function resolveRow(
	row: RowInput,
	analyte: AnalyteFacts | null,
	subject: RangeSubject
): ResolvedRow {
	const warnings: string[] = [];
	const empty: ResolvedRow = {
		canonicalValue: null,
		canonicalUnit: null,
		canonicalLow: null,
		canonicalHigh: null,
		rangeSource: null,
		flag: row.printedFlag,
		warnings
	};

	if (!analyte) {
		warnings.push('Not matched to a test — pick one, or it will not be charted.');
		return empty;
	}
	if (row.value === null) {
		if (!row.valueText) warnings.push('No value.');
		return { ...empty, canonicalUnit: analyte.canonicalUnit };
	}

	let unit = row.unit;
	let value = row.value;
	let low = row.rangeLow;
	let high = row.rangeHigh;
	const canonical = parseUnit(analyte.canonicalUnit);

	const blank = !unit || unit.trim() === '';
	if ((blank || unitKey(unit ?? '') === '1') && unitKey(analyte.canonicalUnit) === '%') {
		// "Hematokrit 0,42" is a fraction, "RDW 12,6" a percentage, and a Czech
		// lab prints both with no unit or with "1". The printed range says which;
		// without one, the value does.
		const fraction = high !== null ? high <= 1 : value <= 1;
		unit = fraction ? 'l/l' : '%';
		if (blank) {
			warnings.push(
				fraction ? 'No unit printed; read as a fraction (l/l).' : 'No unit printed; assumed %.'
			);
		} else if (!fraction) {
			warnings.push('Printed with the unit 1, but the range is a percentage; read as %.');
		}
	} else if (blank) {
		if (canonical?.dim !== 'unitless') {
			unit = analyte.canonicalUnit;
			warnings.push(`No unit printed; assumed ${analyte.canonicalUnit}.`);
		}
	}

	const converted = toCanonical(value, unit, analyte);
	if (converted === null) {
		warnings.push(
			parseUnit(unit)
				? `${unit} does not convert to ${analyte.canonicalUnit} for this test.`
				: `Unit "${unit}" not recognised.`
		);
		return { ...empty, canonicalUnit: analyte.canonicalUnit };
	}
	value = converted;
	low = low === null ? null : toCanonical(low, unit, analyte);
	high = high === null ? null : toCanonical(high, unit, analyte);

	const decimals = analyte.decimals;
	const canonicalValue = round(value, decimals);
	const canonicalLow = low === null ? null : round(low, decimals);
	const canonicalHigh = high === null ? null : round(high, decimals);

	if (analyte.plausible) {
		const [min, max] = analyte.plausible;
		if (canonicalValue < min || canonicalValue > max) {
			warnings.push(
				`${canonicalValue} ${analyte.canonicalUnit} is outside what anyone measures — check the decimal point and the unit.`
			);
		}
	}

	let flag: Flag | null = null;
	let rangeSource: ResolvedRow['rangeSource'] = null;
	if (canonicalLow !== null || canonicalHigh !== null) {
		flag = flagAgainst(canonicalValue, row.comparator, canonicalLow, canonicalHigh);
		rangeSource = 'printed';
	} else if (analyte.ranges) {
		const typical = typicalRange(analyte.ranges, subject);
		if (typical && (typical.low !== null || typical.high !== null)) {
			flag = flagAgainst(canonicalValue, row.comparator, typical.low, typical.high);
			rangeSource = 'typical';
		}
	}

	// The paper's own flag disagreeing with the arithmetic is worth a look: one
	// of the two figures was read wrong, or the range belongs to another row.
	if (
		row.printedFlag &&
		(row.printedFlag === 'high' || row.printedFlag === 'low') &&
		flag &&
		flag !== row.printedFlag &&
		rangeSource === 'printed'
	) {
		warnings.push(
			`The report flags this ${row.printedFlag}, but the value is ${flag} against its range.`
		);
	}

	return {
		canonicalValue,
		canonicalUnit: analyte.canonicalUnit,
		canonicalLow,
		canonicalHigh,
		rangeSource,
		flag: flag ?? row.printedFlag,
		warnings
	};
}

/** A canonical value for display, at the analyte's precision. */
export function formatValue(value: number, decimals: number): string {
	return value.toFixed(decimals);
}
