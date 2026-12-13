// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Lab units as arithmetic rather than as a table of pairs.
 *
 * Every lab prints the same measurement its own way — `µmol/l`, `umol/L`,
 * `μmol/L`, `µkat/l` against `U/L`, `G/l` against `10^9/l` against `/nl` — and a
 * table of every pair is a table that is wrong for the next lab. So a unit is
 * parsed into a dimension and a scale against that dimension's base, and two
 * units of one dimension convert by the ratio of their scales. Only the
 * conversions that are a fact about the SUBSTANCE rather than the unit —
 * mass against moles, which needs a molar mass, and the handful of
 * non-proportional ones like HbA1c's % against mmol/mol — come from the
 * analyte catalogue.
 *
 * Pure and client-safe: the review form converts as somebody types.
 */

export type Dimension =
	/** Base g/L. */
	| 'mass_conc'
	/** Base mol/L. */
	| 'molar_conc'
	/** Base U/L. IU and U are the same for the enzymes and hormones here; kat is 6e7 U. */
	| 'activity_conc'
	/** Base cells per litre. */
	| 'count_conc'
	/** Base 1: a percentage is 0.01, `l/l` is 1. */
	| 'fraction'
	/** Base mmol/mol. */
	| 'molar_ratio'
	/** Base fL. */
	| 'volume'
	/** Base pg. */
	| 'mass'
	/** Base mm/h. */
	| 'rate'
	/** Base s. */
	| 'time'
	/** Base mL/min/1.73 m². */
	| 'flow_bsa'
	/** Base mmol/kg. */
	| 'osmolality'
	/** A ratio with no unit at all: INR, pH, an index. */
	| 'unitless'
	/**
	 * A scale a test kit defines for itself, as antibody tests do: `AU/ml`,
	 * `arb.j.`, `RU/ml`. It has no base, so it converts only into the same kind
	 * of unit (see `kind`), never into another kit's or into IU.
	 */
	| 'arbitrary';

export interface ParsedUnit {
	dim: Dimension;
	/** value × scale = the value in the dimension's base unit. */
	scale: number;
	/** Which arbitrary scale, for `arbitrary` only: `au`, `ru`, `bau`. */
	kind?: string;
}

// Arbitrary units, by the spellings labs print, with dots and a per-millilitre
// dropped: kits print one scale as `AU` and `AU/ml` alike, and Czech labs as
// `arb.j.` (arbitrární jednotky). Relative units and WHO binding antibody
// units are scales of their own.
const ARBITRARY: Record<string, string> = {
	au: 'au',
	arbj: 'au',
	arbu: 'au',
	arbunits: 'au',
	ru: 'ru',
	bau: 'bau'
};

function arbitraryKind(key: string): string | undefined {
	return ARBITRARY[key.replace(/\./g, '').replace(/\/ml$/, '')];
}

const MASS: Record<string, number> = {
	kg: 1e3,
	g: 1,
	mg: 1e-3,
	ug: 1e-6,
	ng: 1e-9,
	pg: 1e-12
};
const MOLES: Record<string, number> = {
	mol: 1,
	mmol: 1e-3,
	umol: 1e-6,
	nmol: 1e-9,
	pmol: 1e-12
};
// U and IU together, and the katal, whose micro form Czech and Slovak labs
// print for every liver enzyme: 1 µkat is a micromole a second, 1 U a
// micromole a minute, so a µkat is exactly 60 U.
const ACTIVITY: Record<string, number> = {
	ku: 1e3,
	kiu: 1e3,
	u: 1,
	iu: 1,
	mu: 1e-3,
	miu: 1e-3,
	uu: 1e-6,
	uiu: 1e-6,
	kat: 6e7,
	mkat: 6e4,
	ukat: 60,
	nkat: 0.06
};
const VOLUME: Record<string, number> = {
	l: 1,
	dl: 0.1,
	cl: 0.01,
	ml: 1e-3,
	ul: 1e-6,
	mm3: 1e-6,
	nl: 1e-9
};

const SUPERSCRIPT: Record<string, string> = {
	'⁰': '0',
	'¹': '1',
	'²': '2',
	'³': '3',
	'⁴': '4',
	'⁵': '5',
	'⁶': '6',
	'⁷': '7',
	'⁸': '8',
	'⁹': '9',
	'⁻': '-'
};

/**
 * The spelling-insensitive form of a unit: lower case, one micro sign, no
 * spaces, exponents written `10^n`.
 *
 * Also the key the catalogue's analyte-specific conversions are looked up by,
 * so `%` and `mg/dL` there match whatever a lab printed.
 */
export function unitKey(raw: string): string {
	return (
		raw
			.trim()
			// 10⁹ is 10 to the ninth, not a hundred and nine
			.replace(/10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/g, (_, exponent: string) => `10^${exponent}`)
			.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, (c) => SUPERSCRIPT[c] ?? c)
			.replace(/[µμ]/g, 'u')
			.replace(/×/g, 'x')
			.toLowerCase()
			.replace(/\s+/g, '')
			.replace(/,/g, '.')
			// mcg, mcmol: the American spelling of micro
			.replace(/mc(g|mol|l|iu|u)\b/g, 'u$1')
			// 10*9, 10e9, 10**9, 10E9 → 10^9
			.replace(/10(\*\*|\*|e)(\d+)/g, '10^$2')
			// sec, sek, s
			.replace(/^(sec|sek|sekund[a-z]*)$/, 's')
			// mm/hod (Czech), mm/1h, mm/hr, mm/godz (Polish)
			.replace(/^mm\/(1h|hod|hr|hour|h|godz|std)$/, 'mm/h')
			// "1.73m2", "1.73m^2", "1.73 m²" are all the same body-surface norm
			.replace(/1\.73m\^?2/, '1.73m2')
	);
}

function massOrMolarPerVolume(numerator: string, denominator: string): ParsedUnit | null {
	const vol = VOLUME[denominator];
	if (vol === undefined) return null;
	if (MASS[numerator] !== undefined) return { dim: 'mass_conc', scale: MASS[numerator] / vol };
	if (MOLES[numerator] !== undefined) return { dim: 'molar_conc', scale: MOLES[numerator] / vol };
	if (ACTIVITY[numerator] !== undefined) {
		return { dim: 'activity_conc', scale: ACTIVITY[numerator] / vol };
	}
	return null;
}

/**
 * Read a printed unit, or null for one nothing here understands.
 *
 * `G/l` and `T/l` are giga- and tera-cells per litre, which is how Czech labs
 * print blood counts, and they are told apart from grams per litre by the
 * capital letter alone — so they are looked at before anything is lower-cased.
 * When OCR loses that capital, `convert` below recovers it from the analyte:
 * nobody counts leukocytes in grams.
 */
export function parseUnit(raw: string | null | undefined): ParsedUnit | null {
	if (raw === null || raw === undefined) return null;
	const trimmed = raw.trim().replace(/\s+/g, '');
	if (/^G\/[lL]$/.test(trimmed)) return { dim: 'count_conc', scale: 1e9 };
	if (/^T\/[lL]$/.test(trimmed)) return { dim: 'count_conc', scale: 1e12 };

	const key = unitKey(raw);
	if (
		key === '' ||
		key === '-' ||
		key === 'ratio' ||
		key === 'r' ||
		key === 'index' ||
		key === 'inr' ||
		// Czech "jedn." (jednotky, units): a calculated index's lack of one
		key === 'jedn.' ||
		key === 'jedn'
	) {
		return { dim: 'unitless', scale: 1 };
	}
	if (key === '%') return { dim: 'fraction', scale: 0.01 };
	if (key === 'l/l' || key === '1' || key === 'fraction') return { dim: 'fraction', scale: 1 };
	if (key === 'mmol/mol') return { dim: 'molar_ratio', scale: 1 };
	if (key === 'fl' || key === 'um3' || key === 'um^3') return { dim: 'volume', scale: 1 };
	if (key === 'pg') return { dim: 'mass', scale: 1 };
	if (key === 'mm/h') return { dim: 'rate', scale: 1 };
	if (key === 's') return { dim: 'time', scale: 1 };
	if (key === 'mmol/kg' || key === 'mosm/kg') return { dim: 'osmolality', scale: 1 };
	const kind = arbitraryKind(key);
	if (kind) return { dim: 'arbitrary', scale: 1, kind };

	// Filtration rate, normalised to body surface or not.
	const flow = /^ml\/(min|s)(\/1\.73m2)?$/.exec(key);
	if (flow) return { dim: 'flow_bsa', scale: flow[1] === 's' ? 60 : 1 };

	// OCR drops a superscript onto the line: 10⁹/l arrives as "109/l".
	const flattened = /^x?10(3|6|9|12)\/(l|ul|nl)$/.exec(key);
	if (flattened) {
		return { dim: 'count_conc', scale: 10 ** Number(flattened[1]) / VOLUME[flattened[2]] };
	}

	// Counts: 10^9/l, x10^3/ul, /nl, k/ul, tis/ul, mil/ul, giga/l.
	const count = /^x?(10\^(\d+)|k|tis|mil|giga|tera)?\/(l|ul|nl|mm3|ml)$/.exec(key);
	if (count) {
		const prefix = count[1];
		let multiplier = 1;
		if (count[2] !== undefined) multiplier = 10 ** Number(count[2]);
		else if (prefix === 'k' || prefix === 'tis') multiplier = 1e3;
		else if (prefix === 'mil') multiplier = 1e6;
		else if (prefix === 'giga') multiplier = 1e9;
		else if (prefix === 'tera') multiplier = 1e12;
		return { dim: 'count_conc', scale: multiplier / VOLUME[count[3]] };
	}

	const ratio = /^([a-z]+)\/([a-z0-9]+)$/.exec(key);
	if (ratio) return massOrMolarPerVolume(ratio[1], ratio[2]);
	return null;
}

/** What a substance contributes to converting between units of different dimensions. */
export interface ConversionFacts {
	canonicalUnit: string;
	/** g/mol — mass and moles convert through it, and through nothing else. */
	molarMass?: number;
	/**
	 * Conversions that are not proportional or not dimensional: canonical =
	 * value × factor + offset. Keyed by `unitKey` of the printed unit.
	 */
	conversions?: readonly { unit: string; factor: number; offset?: number }[];
}

function toBase(value: number, from: ParsedUnit, to: ParsedUnit, facts: ConversionFacts) {
	if (from.dim === 'arbitrary' || to.dim === 'arbitrary') {
		return from.dim === to.dim && from.kind === to.kind ? value : null;
	}
	if (from.dim === to.dim) return (value * from.scale) / to.scale;
	const molarMass = facts.molarMass;
	if (molarMass) {
		if (from.dim === 'mass_conc' && to.dim === 'molar_conc') {
			return (value * from.scale) / molarMass / to.scale;
		}
		if (from.dim === 'molar_conc' && to.dim === 'mass_conc') {
			return (value * from.scale * molarMass) / to.scale;
		}
	}
	return null;
}

/**
 * Convert a printed value into the analyte's canonical unit, or null when it
 * cannot be done honestly.
 *
 * Null is the answer for a unit nobody here understands and for a pair the
 * catalogue gives no bridge for, rather than a guess: a cholesterol filed in
 * the wrong unit is a line on a chart that is wrong by a factor of 38.
 */
export function toCanonical(
	value: number,
	unit: string | null | undefined,
	facts: ConversionFacts
): number | null {
	const key = unitKey(unit ?? '');
	if (key === unitKey(facts.canonicalUnit)) return value;

	const special = facts.conversions?.find((c) => unitKey(c.unit) === key);
	if (special) return value * special.factor + (special.offset ?? 0);

	const target = parseUnit(facts.canonicalUnit);
	let from = parseUnit(unit);
	if (!target || !from) return null;
	// A ratio printed with the unit "1" is a ratio all the same.
	if (target.dim === 'unitless' && from.dim === 'fraction' && from.scale === 1) return value;

	// OCR, or a lab with a lower-case habit, turned G/l into g/l. A blood count
	// in grams is not a thing, so read it as the count it was.
	if (target.dim === 'count_conc' && from.dim === 'mass_conc') {
		if (key === 'g/l') from = { dim: 'count_conc', scale: 1e9 };
		else if (key === 't/l') from = { dim: 'count_conc', scale: 1e12 };
	}
	return toBase(value, from, target, facts);
}

/**
 * The reverse: a canonical value shown in another unit somebody prefers.
 * Null when the unit cannot be reached from the canonical one.
 */
export function fromCanonical(value: number, unit: string, facts: ConversionFacts): number | null {
	const key = unitKey(unit);
	if (key === unitKey(facts.canonicalUnit)) return value;
	const special = facts.conversions?.find((c) => unitKey(c.unit) === key);
	if (special) return (value - (special.offset ?? 0)) / special.factor;
	const source = parseUnit(facts.canonicalUnit);
	const target = parseUnit(unit);
	if (!source || !target) return null;
	return toBase(value, source, target, facts);
}

/** Whether a printed unit converts into the canonical one at all. */
export function convertible(unit: string | null | undefined, facts: ConversionFacts): boolean {
	return toCanonical(1, unit, facts) !== null;
}
