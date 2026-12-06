// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Which typical range applies to a person on the day a sample was taken.
 *
 * Only ever the fallback. A report's own printed range is that lab's, for its
 * method, and is what every comparison uses when it is there; this is what a
 * value is held against when the paper printed nothing — and it is labelled
 * "typical" wherever it is shown, because it is.
 */
import type { RangeRule, Sex } from './catalogue';

export interface RangeSubject {
	sex: Sex | null;
	/** Age in years on the sample date, or null when the household never said. */
	age: number | null;
}

/** What `typicalRange` hands back: the bounds, and how much is known about them. */
export interface TypicalRange {
	low: number | null;
	high: number | null;
	/**
	 * The person's sex is not recorded and the analyte's range depends on it,
	 * so this is the envelope of both — wide enough to never call a normal
	 * value abnormal, and therefore too wide to be sure of the opposite.
	 */
	eitherSex: boolean;
	/** No age recorded: an adult was assumed. */
	assumedAdult: boolean;
}

const ADULT_AGE = 30;

function covers(rule: RangeRule, age: number): boolean {
	return (rule.ageFrom ?? 0) <= age && age < (rule.ageTo ?? Infinity);
}

/** A rule naming a sex and a narrower band of age is the better answer. */
function specificity(rule: RangeRule): number {
	const span = (rule.ageTo ?? 130) - (rule.ageFrom ?? 0);
	return (rule.sex ? 1000 : 0) - span;
}

export function typicalRange(
	rules: readonly RangeRule[],
	subject: RangeSubject
): TypicalRange | null {
	const assumedAdult = subject.age === null;
	const age = subject.age ?? ADULT_AGE;
	const atAge = rules.filter((rule) => covers(rule, age));
	if (atAge.length === 0) return null;

	if (subject.sex) {
		const fitting = atAge
			.filter((rule) => !rule.sex || rule.sex === subject.sex)
			.sort((a, b) => specificity(b) - specificity(a));
		const best = fitting[0];
		if (!best) return null;
		return { low: best.low ?? null, high: best.high ?? null, eitherSex: false, assumedAdult };
	}

	const unsexed = atAge.filter((rule) => !rule.sex).sort((a, b) => specificity(b) - specificity(a));
	if (unsexed.length > 0) {
		const best = unsexed[0];
		return { low: best.low ?? null, high: best.high ?? null, eitherSex: false, assumedAdult };
	}

	// Only sexed rules, and nobody said which: the envelope of the two.
	const lows = atAge.map((rule) => rule.low).filter((v): v is number => v !== undefined);
	const highs = atAge.map((rule) => rule.high).filter((v): v is number => v !== undefined);
	return {
		low: lows.length === atAge.length ? Math.min(...lows) : null,
		high: highs.length === atAge.length ? Math.max(...highs) : null,
		eitherSex: true,
		assumedAdult
	};
}

/**
 * Age in years on `on` (YYYY-MM-DD), fractional — an infant's ranges change
 * by the month.
 *
 * A full birth date where the household gave one; otherwise the birth year,
 * read as its middle, which is never more than half a year out.
 */
export function ageOn(
	on: string,
	birth: { date: string | null; year: number | null }
): number | null {
	const when = Date.parse(`${on}T00:00:00Z`);
	if (Number.isNaN(when)) return null;
	let born: number;
	if (birth.date) born = Date.parse(`${birth.date}T00:00:00Z`);
	else if (birth.year) born = Date.UTC(birth.year, 6, 1);
	else return null;
	if (Number.isNaN(born) || born > when) return null;
	return (when - born) / (365.2425 * 86_400_000);
}
