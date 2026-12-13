// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Which analyte a printed test name means.
 *
 * Labs disagree about everything in a name except its letters: `S-Glukóza`,
 * `fS Glukosa`, `Glucose (fasting)`, `GLU`, `Glukoza` are one test, and
 * `Chol. celk.` is `Cholesterol celkový` with the vowels saved. So a name is
 * normalised before it is looked at — case, diacritics, punctuation and the
 * specimen code a Czech or German report prefixes go — and then tried, in
 * order of how much each is worth trusting:
 *
 * 1. what this household confirmed the same wording meant last time (`learned`),
 * 2. an exact name or alias from the catalogue or the household's own analytes,
 * 3. an abbreviation: as many words, each the start of a known name's word,
 * 4. a one- or two-letter slip in a long name — what OCR does to a good scan.
 *
 * When more than one analyte answers, the printed unit decides: neutrophils as
 * a percentage and neutrophils as a count are printed under the same word, and
 * only the `%` beside the figure says which. Blood and urine share words too —
 * glucose, protein, bilirubin — and a name printed without its `U-` is blood
 * unless its result is a word: blood glucose is a figure, urine glucose is
 * "negat.". Whatever cannot be decided is left for the review form rather than
 * guessed.
 */
import type { AnalyteNames } from './catalogue';
import { convertible, type ConversionFacts } from './units';

/** The parts of an analyte that naming needs; custom analytes have them too. */
export interface NamedAnalyte extends ConversionFacts {
	key: string;
	names: AnalyteNames;
	aliases: readonly string[];
	specimen?: 'urine';
}

export type MatchedBy = 'learned' | 'exact' | 'abbreviation' | 'fuzzy';

export interface NameMatch {
	key: string;
	by: MatchedBy;
	/** More than one analyte answered and the unit could not choose. */
	ambiguous: boolean;
}

// Specimen codes and words a report puts before (or after) a name. Never the
// whole name: "P" alone is phosphorus, so a token is only dropped while
// another one is left standing.
const SPECIMEN = new Set([
	's',
	'p',
	'b',
	'fs',
	'fp',
	'fb',
	'sp',
	'se',
	'ser',
	'serum',
	'plasma',
	'plazma',
	'krev',
	'blood',
	'vollblut',
	'sangre',
	'suero',
	'surowica',
	'osocze',
	'krew',
	'cb',
	'kb',
	'vb',
	'ab'
]);
// Urine. A urine glucose is not a blood glucose, and charting one as the other
// is worse than not charting it, so these names are matched only to urine
// tests, the catalogue's and the household's own.
const URINE = new Set(['u', 'du', 'mu', 'moc', 'urine', 'urin', 'harn', 'mocz', 'orina', 'spu']);

// How or when the sample was taken, not what was measured: "TSH basal",
// "Glukose nüchtern", "Glukóza nalačno" are the plain analyte. Dropped like a
// specimen code — only while another word is left.
const QUALIFIERS = new Set([
	'basal',
	'nuchtern',
	'nuechtern',
	'nalacno',
	'fasting',
	'ayunas',
	'naczczo',
	'quant',
	'quantitativ',
	'quantitative',
	'kvantitativne'
]);
const dropped = (token: string) => SPECIMEN.has(token) || URINE.has(token) || QUALIFIERS.has(token);

const PERCENT_WORDS = new Set([
	'pct',
	'rel',
	'relat',
	'relativ',
	'relativni',
	'relative',
	'relativo'
]);
const ABSOLUTE_WORDS = new Set([
	'abs',
	'absol',
	'absolut',
	'absolutni',
	'absolute',
	'absolutny',
	'absoluto',
	'absolutne'
]);

/** What `normalizeName` found besides the words. */
export interface NormalizedName {
	/** Space-joined lower-case ASCII words. */
	text: string;
	tokens: string[];
	urine: boolean;
}

function asciiFold(raw: string): string {
	return raw
		.replace(/[łŁ]/g, 'l')
		.replace(/ß/g, 'ss')
		.replace(/[æÆ]/g, 'ae')
		.replace(/[øØ]/g, 'o')
		.replace(/[đĐ]/g, 'd')
		.replace(/[γΓ]/g, 'gamma')
		.replace(/[αΑ]/g, 'alfa')
		.replace(/[µμ]/g, 'u')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '');
}

export function normalizeName(raw: string): NormalizedName {
	const folded = asciiFold(raw)
		.toLowerCase()
		.replace(/%/g, ' pct ')
		.replace(/#/g, ' abs ')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
	let tokens = folded === '' ? [] : folded.split(' ');
	tokens = tokens.map((token) => {
		if (PERCENT_WORDS.has(token)) return 'pct';
		if (ABSOLUTE_WORDS.has(token)) return 'abs';
		return token;
	});

	let urine = false;
	// Leading specimen codes, then trailing ones ("Glukóza (S)").
	while (tokens.length > 1 && dropped(tokens[0])) {
		if (URINE.has(tokens[0])) urine = true;
		tokens = tokens.slice(1);
	}
	while (tokens.length > 1 && dropped(tokens[tokens.length - 1])) {
		if (URINE.has(tokens[tokens.length - 1])) urine = true;
		tokens = tokens.slice(0, -1);
	}
	return { text: tokens.join(' '), tokens, urine };
}

/**
 * The key a learned wording is stored under: the normalised words, with urine
 * kept apart so a household teaching "U-glukóza" does not teach "glukóza".
 * A urine test chosen for a name printed without its `U-` is kept apart too
 * (`urine`), so "Glukóza" filed as urine never turns the blood glucose
 * printed under the same word into urine.
 */
export function learnedKey(raw: string, urine = false): string {
	const normalized = normalizeName(raw);
	return normalized.urine || urine ? `urine:${normalized.text}` : normalized.text;
}

/** The name with any parenthetical removed: `Glukóza (enzymaticky)` → `Glukóza`. */
function withoutParentheses(raw: string): string {
	return raw
		.replace(/\([^)]*\)/g, ' ')
		.replace(/\[[^\]]*\]/g, ' ')
		.trim();
}

interface IndexEntry {
	key: string;
	text: string;
	tokens: string[];
}

export interface NameIndex {
	exact: Map<string, Set<string>>;
	entries: IndexEntry[];
	analytes: Map<string, NamedAnalyte>;
}

export function buildIndex(analytes: readonly NamedAnalyte[]): NameIndex {
	const exact = new Map<string, Set<string>>();
	const entries: IndexEntry[] = [];
	const byKey = new Map<string, NamedAnalyte>();
	for (const analyte of analytes) {
		byKey.set(analyte.key, analyte);
		const spellings = [...Object.values(analyte.names), ...analyte.aliases].filter(
			(name): name is string => typeof name === 'string' && name.trim() !== ''
		);
		for (const spelling of spellings) {
			for (const variant of new Set([spelling, withoutParentheses(spelling)])) {
				const { text, tokens } = normalizeName(variant);
				if (!text) continue;
				const keys = exact.get(text) ?? new Set<string>();
				keys.add(analyte.key);
				exact.set(text, keys);
				entries.push({ key: analyte.key, text, tokens });
			}
		}
	}
	return { exact, entries, analytes: byKey };
}

/** Damerau–Levenshtein (optimal string alignment), stopping early past `limit`. */
export function editDistance(a: string, b: string, limit = Infinity): number {
	if (Math.abs(a.length - b.length) > limit) return limit + 1;
	const rows = a.length + 1;
	const cols = b.length + 1;
	const d: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
	for (let i = 0; i < rows; i++) d[i][0] = i;
	for (let j = 0; j < cols; j++) d[0][j] = j;
	for (let i = 1; i < rows; i++) {
		let best = Infinity;
		for (let j = 1; j < cols; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
				d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
			}
			best = Math.min(best, d[i][j]);
		}
		if (best > limit) return limit + 1;
	}
	return d[rows - 1][cols - 1];
}

/** Every word of the printed name starts the matching word of a known name. */
function isAbbreviationOf(printed: string[], known: string[]): boolean {
	if (printed.length !== known.length || printed.length === 0) return false;
	// One short token alone is too little to go on: "ch" starts chloride and
	// cholesterol both, and "k" is potassium only when it is exactly "k".
	if (printed.length === 1 && printed[0].length < 3) return false;
	let shortened = false;
	for (let i = 0; i < printed.length; i++) {
		if (!known[i].startsWith(printed[i])) return false;
		if (printed[i] !== known[i]) shortened = true;
	}
	return shortened;
}

const isUrine = (key: string, index: NameIndex) => index.analytes.get(key)?.specimen === 'urine';

function choose(
	keys: Set<string>,
	by: MatchedBy,
	normalized: NormalizedName,
	options: { unit?: string | null; word?: boolean },
	index: NameIndex
): NameMatch | null {
	const unit = options.unit;
	let candidates = [...keys];
	if (normalized.urine) candidates = candidates.filter((key) => isUrine(key, index));
	if (candidates.length === 0) return null;
	// One word for a blood test and a urine one: a word result is urine.
	const urine = candidates.filter((key) => isUrine(key, index));
	if (urine.length > 0 && urine.length < candidates.length) {
		const wanted = options.word === true;
		candidates = candidates.filter((key) => isUrine(key, index) === wanted);
	}
	// A unit left out (undefined) says nothing; a line read with none printed
	// (null or empty) fits only a test that has none, such as aPTT as a ratio.
	if (candidates.length > 1 && unit !== undefined) {
		const fitting = candidates.filter((key) => {
			const analyte = index.analytes.get(key);
			return analyte ? convertible(unit, analyte) : false;
		});
		if (fitting.length > 0) candidates = fitting;
	}
	if (candidates.length > 1) {
		// The words themselves may still say which: `pct` and `abs`.
		const wantsPct = normalized.tokens.includes('pct');
		const wantsAbs = normalized.tokens.includes('abs');
		if (wantsPct !== wantsAbs) {
			const suffix = wantsPct ? '_pct' : '_abs';
			const narrowed = candidates.filter((key) => key.endsWith(suffix));
			if (narrowed.length > 0) candidates = narrowed;
		}
	}
	return { key: candidates[0], by, ambiguous: candidates.length > 1 };
}

/**
 * The analyte a printed name means, or null.
 *
 * `learned` maps `learnedKey(raw)` to an analyte key, scoped to the lab first
 * and the household second — the caller decides that order by what it passes.
 */
export function matchName(
	raw: string,
	index: NameIndex,
	options: {
		unit?: string | null;
		learned?: ReadonlyMap<string, string>;
		/** The result is a word ("negat.", "1+") rather than a figure. */
		word?: boolean;
	} = {}
): NameMatch | null {
	const learned = options.learned?.get(learnedKey(raw));
	if (learned && index.analytes.has(learned)) {
		return { key: learned, by: 'learned', ambiguous: false };
	}

	for (const variant of new Set([raw, withoutParentheses(raw)])) {
		const normalized = normalizeName(variant);
		if (!normalized.text) continue;
		const entries = normalized.urine
			? index.entries.filter((entry) => isUrine(entry.key, index))
			: index.entries;

		const exact = [...(index.exact.get(normalized.text) ?? [])].filter(
			(key) => !normalized.urine || isUrine(key, index)
		);
		if (exact.length > 0) return choose(new Set(exact), 'exact', normalized, options, index);

		const abbreviated = new Set<string>();
		for (const entry of entries) {
			if (isAbbreviationOf(normalized.tokens, entry.tokens)) abbreviated.add(entry.key);
		}
		if (abbreviated.size > 0) {
			return choose(abbreviated, 'abbreviation', normalized, options, index);
		}

		// A slip, only in a name long enough that one wrong letter cannot turn
		// it into another test: "TSH" and "FSH" are one letter apart.
		const length = normalized.text.length;
		if (length >= 6) {
			const limit = length >= 10 ? 2 : 1;
			let best = limit + 1;
			let fuzzy = new Set<string>();
			for (const entry of entries) {
				if (entry.text.length < 6) continue;
				const distance = editDistance(normalized.text, entry.text, limit);
				if (distance < best) {
					best = distance;
					fuzzy = new Set([entry.key]);
				} else if (distance === best && distance <= limit) {
					fuzzy.add(entry.key);
				}
			}
			if (best <= limit) return choose(fuzzy, 'fuzzy', normalized, options, index);
		}
	}

	// "Leukocyty-abs": a count marked absolute though it has no percentage to
	// tell it from. Without the marker the name may still be known, and the
	// unit then decides as it does for any name.
	const marked = normalizeName(raw);
	const bare = marked.tokens.filter((token) => token !== 'pct' && token !== 'abs');
	if (!marked.urine && bare.length > 0 && bare.length < marked.tokens.length) {
		return matchName(bare.join(' '), index, { unit: options.unit, word: options.word });
	}
	return null;
}

/**
 * Rank analytes for a picker's search box: every name in every language and
 * every alias is searched, so typing "glyk", "a1c" or "gly. hb" all find
 * HbA1c.
 */
export function searchAnalytes(query: string, index: NameIndex, limit = 12): string[] {
	const { text, tokens } = normalizeName(query);
	if (!text) return [];
	const scores = new Map<string, number>();
	for (const entry of index.entries) {
		let score = 0;
		if (entry.text === text) score = 100;
		else if (entry.text.startsWith(text)) score = 80;
		else if (isAbbreviationOf(tokens, entry.tokens)) score = 70;
		else if (tokens.every((token) => entry.tokens.some((word) => word.startsWith(token)))) {
			score = 50;
		} else if (entry.text.includes(text)) score = 30;
		if (score > (scores.get(entry.key) ?? 0)) scores.set(entry.key, score);
	}
	return [...scores.entries()]
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
		.slice(0, limit)
		.map(([key]) => key);
}
