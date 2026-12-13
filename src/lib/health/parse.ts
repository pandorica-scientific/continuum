// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Reading result rows out of a lab report's lines.
 *
 * A lab report is a table whatever the lab: a name, a value, a unit, a range
 * and sometimes a flag, in an order that varies by lab and a layout that
 * varies by page. The lines come either from the PDF's own text layer — cells
 * separated by a tab, because the PDF knew where each one sat — or from OCR,
 * which knows only words and spaces. Both are read by one set of rules here,
 * which looks for the parts of a row by their shape rather than by column:
 * the value is the first figure after the name, the unit is whatever the unit
 * parser accepts, the range is two figures with a dash or a slash between them
 * or one after a `<`. Some labs print the range before the value; a range
 * standing where the value should be, with a value right after it, is read as
 * such.
 *
 * Nothing here decides what a row MEANS. Which analyte a name is, whether the
 * value is plausible, which way the flag points — `names.ts` and
 * `canonical.ts` answer those, and the review form shows every answer before
 * anything is filed. A row read wrongly here is a row somebody corrects; a row
 * this refused to read is a row somebody types.
 */
import { parseUnit } from './units';

export interface ReportLine {
	text: string;
	/** 1-based, when the reader knows it. */
	page: number | null;
}

export type Comparator = '<' | '<=' | '>' | '>=';
export type Flag = 'low' | 'high' | 'normal' | 'abnormal';

export interface ParsedRow {
	/** The line it was read from, for the review form to show beside it. */
	line: string;
	page: number | null;
	rawName: string;
	rawValue: string;
	rawUnit: string | null;
	rawRange: string | null;
	value: number | null;
	comparator: Comparator | null;
	/** A result that is a word rather than a figure: "negative", "trace". */
	valueText: string | null;
	rangeLow: number | null;
	rangeHigh: number | null;
	/** What the report itself flagged, if it flagged anything. */
	printedFlag: Flag | null;
	/** Further figures on the line — usually earlier results printed for comparison. */
	extraValues: number;
	/** A unit or a range was printed: this looks like a result, not a stray number. */
	hasEvidence: boolean;
}

export interface ParsedReport {
	collectedOn: string | null;
	/** True when the date stood beside a word like "odběr" or "collected". */
	collectedOnLabelled: boolean;
	labName: string | null;
	rows: ParsedRow[];
}

// ---- Numbers ----

const NUMBER = String.raw`\d+(?:[.,]\d+)?`;

/**
 * A figure as a lab prints it. A comma is a decimal comma — every European lab
 * — unless the figure also carries a point, in which case the first of the two
 * separates thousands.
 */
export function parseNumber(raw: string): number | null {
	let text = raw.trim().replace(/\s+/g, '');
	if (!/\d/.test(text)) return null;
	const comma = text.lastIndexOf(',');
	const point = text.lastIndexOf('.');
	if (comma !== -1 && point !== -1) {
		text = comma > point ? text.replace(/\./g, '').replace(',', '.') : text.replace(/,/g, '');
	} else if (comma !== -1) {
		text = text.replace(',', '.');
	}
	if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(text)) return null;
	const value = Number(text);
	return Number.isFinite(value) ? value : null;
}

// ---- Words ----

const COMPARATORS: Record<string, Comparator> = {
	'<': '<',
	'<=': '<=',
	'≤': '<=',
	'>': '>',
	'>=': '>=',
	'≥': '>='
};

const FLAG_WORDS: Record<string, Flag> = {
	h: 'high',
	hh: 'high',
	'+': 'high',
	'++': 'high',
	'↑': 'high',
	'⇑': 'high',
	'▲': 'high',
	high: 'high',
	hoch: 'high',
	alto: 'high',
	vys: 'high',
	l: 'low',
	ll: 'low',
	'↓': 'low',
	'⇓': 'low',
	'▼': 'low',
	low: 'low',
	niedrig: 'low',
	bajo: 'low',
	niz: 'low',
	'*': 'abnormal',
	'!': 'abnormal',
	a: 'abnormal',
	n: 'normal'
};

const QUALITATIVE =
	/^(negat\p{L}*|neg|pozit\p{L}*|posit\p{L}*|pos|dodatni\p{L}*|ujemn\p{L}*|nonreactive|non-reactive|reaktiv\p{L}*|nereaktiv\p{L}*|sporn\p{L}*|hrani[cč]n\p{L}*|equivocal|borderline|grenzwertig|stopy|traces?|spuren|indicios|nalezeno|nenalezeno|detected|nachweisbar|detectado)\.?$/iu;

/**
 * What a lab's verdict word says: an antibody test prints "negativní",
 * "sporný" (borderline) or "pozitivní" beside the figure, often cut short to
 * fit its column. Borderline is not normal, so it is abnormal here.
 */
export function verdictFlag(token: string): Flag | null {
	const word = fold(token).replace(/\.$/, '');
	if (/^(nereaktiv|nonreactive|non-reactive|negat|neg$|ujemn)/.test(word)) return 'normal';
	if (/^(pozit|posit|pos$|dodatn|reaktiv|reactive)/.test(word)) return 'abnormal';
	if (/^(sporn|hranic|equivoc|borderline|grenzw|dudos|watpl)/.test(word)) return 'abnormal';
	return null;
}

// A name containing one of these words is a header, an address or a label for
// the patient, not a test.
const NOT_A_TEST = new Set([
	'datum',
	'date',
	'fecha',
	'data',
	'tel',
	'telefon',
	'fax',
	'ico',
	'icp',
	'dic',
	'page',
	'strana',
	'seite',
	'pagina',
	'strona',
	'rc',
	'rodne',
	'pojistovna',
	'insurance',
	'narozen',
	'narozeni',
	'birth',
	'geburtsdatum',
	'nacimiento',
	'urodzenia',
	'pacient',
	'patient',
	'pacjent',
	'paciente',
	'lekar',
	'doctor',
	'arzt',
	'medico',
	'lekarz',
	'adresa',
	'address',
	'adres',
	'psc',
	'vek',
	'age',
	'alter',
	'edad',
	'wiek',
	'cislo',
	'nr',
	'kod',
	'vzorek',
	'sample',
	'probe',
	'muestra',
	'probka',
	'vytisteno',
	'printed',
	'odber',
	'collected',
	'received',
	'prijato',
	'ulice',
	'strasse',
	'calle',
	'ulica'
]);

function fold(text: string): string {
	return text.replace(/[łŁ]/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function looksLikeTestName(name: string): boolean {
	const letters = name.replace(/[^\p{L}]/gu, '');
	if (letters.length < 1) return false;
	if (name.length > 70) return false;
	const words = fold(name)
		.split(/[^a-z0-9]+/)
		.filter(Boolean);
	if (words.some((word) => NOT_A_TEST.has(word))) return false;
	// A sentence, not a label.
	if (words.length > 8) return false;
	return true;
}

// ---- One line ----

interface ValueToken {
	value: number | null;
	comparator: Comparator | null;
	valueText: string | null;
	flag: Flag | null;
	raw: string;
}

function readValueToken(
	token: string,
	next: string | undefined
): (ValueToken & { used: number }) | null {
	// A comparator printed apart from its figure: "< 0,5".
	if (COMPARATORS[token] && next !== undefined) {
		const inner = readValueToken(next, undefined);
		if (inner && inner.value !== null && inner.comparator === null) {
			return { ...inner, comparator: COMPARATORS[token], raw: `${token} ${next}`, used: 2 };
		}
		return null;
	}
	const match = new RegExp(
		String.raw`^([<>≤≥]=?)?([↑↓⇑⇓▲▼*!+]{0,2})(${NUMBER}|[.,]\d+)([*!↑↓⇑⇓▲▼+]{0,2}|[HLhl]{1,2})?$`
	).exec(token);
	if (match) {
		const value = parseNumber(match[3]);
		if (value === null) return null;
		const marks = `${match[2] ?? ''}${match[4] ?? ''}`.toLowerCase();
		let flag: Flag | null = null;
		if (marks) flag = FLAG_WORDS[marks] ?? FLAG_WORDS[marks[0]] ?? 'abnormal';
		return {
			value,
			comparator: match[1] ? COMPARATORS[match[1]] : null,
			valueText: null,
			flag,
			raw: token,
			used: 1
		};
	}
	if (QUALITATIVE.test(token)) {
		return { value: null, comparator: null, valueText: token, flag: null, raw: token, used: 1 };
	}
	return null;
}

const DATE_LIKE = /^\d{1,4}[./-]\d{1,2}[./-]\d{1,4}$|^\d{1,2}:\d{2}(:\d{2})?$/;

interface RangeRead {
	low: number | null;
	high: number | null;
	text: string;
}

const SEP = String.raw`\s*(?:-|–|—|\.\.\.?|÷|\/|do|to|bis|hasta|až|az)\s*`;
const RANGE_BOTH = new RegExp(
	String.raw`[([]?\s*(?:od\s+|von\s+|de\s+|from\s+)?(-?${NUMBER})${SEP}(-?${NUMBER})\s*[)\]]?`,
	'i'
);
const RANGE_HIGH = new RegExp(
	String.raw`[([]?\s*(?:<=?|≤|do|bis|hasta|up to|max\.?|menos de|less than|pod|poniżej|ponizej)\s*(${NUMBER})\s*[)\]]?`,
	'i'
);
const RANGE_LOW = new RegExp(
	String.raw`[([]?\s*(?:>=?|≥|nad|ab|min\.?|más de|mas de|over|more than|powyżej|powyzej)\s*(${NUMBER})\s*[)\]]?`,
	'i'
);

export function parseRange(text: string): RangeRead | null {
	const both = RANGE_BOTH.exec(text);
	if (both) {
		const low = parseNumber(both[1]);
		const high = parseNumber(both[2]);
		if (low !== null && high !== null && high >= low) {
			return { low, high, text: both[0].trim() };
		}
	}
	const high = RANGE_HIGH.exec(text);
	if (high) return { low: null, high: parseNumber(high[1]), text: high[0].trim() };
	const low = RANGE_LOW.exec(text);
	if (low) return { low: parseNumber(low[1]), high: null, text: low[0].trim() };
	return null;
}

const RANGE_ONLY = new RegExp(String.raw`^(-?${NUMBER})${SEP}(-?${NUMBER})$`, 'i');

interface LeadingRange {
	range: RangeRead | null;
	used: number;
}

/**
 * A range printed where the value would be, before it: "0,00 / 40,00 20",
 * "135,00/ 175,00 156", or a lone "/" for a range the lab left empty. Only
 * when a value follows, so a value with a range after it is never taken for
 * one.
 */
function leadingRange(tokens: string[], at: number): LeadingRange | null {
	const valueAt = (i: number) =>
		tokens[i] !== undefined && readValueToken(tokens[i], tokens[i + 1]);
	if (tokens[at] === '/' && valueAt(at + 1)) return { range: null, used: 1 };
	for (let used = 1; used <= 3 && at + used <= tokens.length; used++) {
		const text = tokens.slice(at, at + used).join(' ');
		const both = RANGE_ONLY.exec(text);
		if (!both) continue;
		const low = parseNumber(both[1]);
		const high = parseNumber(both[2]);
		if (low === null || high === null || high < low) return null;
		return valueAt(at + used) ? { range: { low, high, text }, used } : null;
	}
	return null;
}

/** Whether a result starts at `tokens[at]`: a value, or a range with a value after it. */
function startsResult(tokens: string[], at: number): boolean {
	return Boolean(readValueToken(tokens[at], tokens[at + 1]) || leadingRange(tokens, at));
}

// A mark printed in a column of its own before the value: "!" or "*" for
// abnormal, or an arrow. Never a letter: "Vitamin A 1,2" is not flagged A.
const MARK = /^[!*↑↓⇑⇓▲▼]$/;

/** A result starting at `tokens[at]`, or right after a mark standing there. */
function startsMarkedResult(tokens: string[], at: number): boolean {
	return startsResult(tokens, at) || (MARK.test(tokens[at] ?? '') && startsResult(tokens, at + 1));
}

// "2 17 -": a range whose dash the PDF placed after both figures.
const RANGE_DASH_AFTER = new RegExp(String.raw`(-?${NUMBER})\s+(-?${NUMBER})\s*[-–]\s*$`);

function dashAfterRange(text: string): RangeRead | null {
	const match = RANGE_DASH_AFTER.exec(text);
	if (!match) return null;
	const low = parseNumber(match[1]);
	const high = parseNumber(match[2]);
	return low !== null && high !== null && high >= low ? { low, high, text: match[0].trim() } : null;
}

// The national code a Czech lab prints before every test (NČLP, five digits),
// and the row numbers other labs print. Never part of the name.
const LAB_CODE = /^\d{4,6}$/;

// The little bar some labs draw to show where a value sits in its range.
const RANGE_BAR = /^[|*]*\|[|*]*$/;

/** The longest run of up to four tokens the unit parser accepts, earliest first. */
function findUnit(tokens: string[]): { start: number; length: number; unit: string } | null {
	for (let start = 0; start < tokens.length; start++) {
		for (let length = Math.min(4, tokens.length - start); length >= 1; length--) {
			const candidate = tokens.slice(start, start + length).join(' ');
			// A unit has a letter, a % or a slash; a bare figure is not one.
			if (!/[\p{L}%/]/u.test(candidate)) continue;
			if (FLAG_WORDS[candidate.toLowerCase()]) continue;
			const parsed = parseUnit(candidate);
			if (parsed && parsed.dim !== 'unitless') return { start, length, unit: candidate };
		}
	}
	return null;
}

/**
 * Split a line into its name and the tokens after it. With cells from a text
 * layer the first cell is the name whenever it reads as one; otherwise the
 * name runs until the first token that is a value.
 */
function splitName(text: string): { name: string; rest: string[] } | null {
	const cells = text
		.split('\t')
		.map((cell) => cell.trim())
		.filter((cell) => cell && !RANGE_BAR.test(cell.replace(/\s+/g, '')));
	if (cells.length > 1 && LAB_CODE.test(cells[0]) && /\p{L}/u.test(cells[1])) cells.shift();
	if (cells.length === 0) return null;

	if (cells.length > 1 && /\p{L}/u.test(cells[0]) && !readValueToken(cells[0], undefined)) {
		const rest = cells.slice(1).flatMap((cell) => cell.split(/\s+/));
		// A cell layout where the name's cell also holds the value ("Glukóza 5,4").
		if (rest.length > 0 && startsMarkedResult(rest, 0)) return { name: cells[0], rest };
	}

	let tokens = cells.flatMap((cell) => cell.split(/\s+/)).filter(Boolean);
	if (tokens.length > 1 && LAB_CODE.test(tokens[0]) && /\p{L}/u.test(tokens[1])) {
		tokens = tokens.slice(1);
	}
	for (let i = 1; i < tokens.length; i++) {
		if (DATE_LIKE.test(tokens[i])) continue;
		if (startsMarkedResult(tokens, i)) {
			// Dotted leaders between name and value: "Glucosa ........ 98".
			const name = tokens
				.slice(0, i)
				.join(' ')
				.replace(/[.:_…]+$/, '')
				.replace(/\s*[.…]{2,}\s*/g, ' ')
				.trim();
			return { name, rest: tokens.slice(i) };
		}
	}
	return null;
}

/** One line read, with every token on it that could have been a flag. */
interface LineRead {
	row: ParsedRow;
	flagTokens: string[];
}

const NO_COLUMNS: ReadonlySet<string> = new Set();

export function parseLine(line: ReportLine): ParsedRow | null {
	return readLine(line, NO_COLUMNS)?.row ?? null;
}

/** Read one line, ignoring the tokens the report prints as a column (`columnMarks`). */
function readLine(line: ReportLine, columns: ReadonlySet<string>): LineRead | null {
	const split = splitName(line.text);
	if (!split) return null;
	const { name } = split;
	let rest = split.rest.filter((token) => !RANGE_BAR.test(token) && !columns.has(token));
	if (!looksLikeTestName(name) || rest.length === 0) return null;
	if (DATE_LIKE.test(rest[0])) return null;

	const flagTokens: string[] = [];
	let markFlag: Flag | null = null;
	if (MARK.test(rest[0]) && startsResult(rest, 1)) {
		flagTokens.push(rest[0]);
		markFlag = FLAG_WORDS[rest[0]] ?? 'abnormal';
		rest = rest.slice(1);
	}

	const leading = leadingRange(rest, 0);
	if (leading) rest = rest.slice(leading.used);

	const valueRead = readValueToken(rest[0], rest[1]);
	if (!valueRead) return null;
	let after = rest.slice(valueRead.used);

	// A flag word standing on its own just after the value.
	let printedFlag =
		valueRead.flag ?? markFlag ?? (valueRead.valueText ? verdictFlag(valueRead.valueText) : null);
	if (after.length > 0 && FLAG_WORDS[after[0].toLowerCase()] && !/^[-–]$/.test(after[0])) {
		const nextIsNumber = after[1] !== undefined && parseNumber(after[1]) !== null;
		// "L" before a figure could be a flag before the range; "-" before a
		// figure never is. Either way it is not part of the unit.
		if (after[0] !== '+' || !nextIsNumber) {
			flagTokens.push(after[0]);
			printedFlag = printedFlag ?? FLAG_WORDS[after[0].toLowerCase()];
			after = after.slice(1);
		}
	}

	// Czech labs print "1" as the unit of a ratio, straight after the figure.
	const unitAt =
		findUnit(after) ??
		(after[0] === '1' && !/^([-–—/]|do|to)$/.test(after[1] ?? '')
			? { start: 0, length: 1, unit: '1' }
			: null);
	let rawUnit: string | null = null;
	let remainder = after;
	if (unitAt) {
		rawUnit = unitAt.unit;
		remainder = [...after.slice(0, unitAt.start), ...after.slice(unitAt.start + unitAt.length)];
	}

	// A trailing flag after unit or range.
	const isFlag = (token: string, i: number) =>
		flagOf(token) !== null &&
		!/^[-–+]$/.test(token) &&
		!(
			i > 0 &&
			parseNumber(remainder[i - 1]) !== null &&
			parseNumber(remainder[i + 1] ?? '') !== null
		);
	flagTokens.push(...remainder.filter(isFlag));
	const flagIndex = remainder.findIndex(isFlag);
	if (flagIndex !== -1) {
		printedFlag = printedFlag ?? flagOf(remainder[flagIndex]);
		remainder = remainder.filter((_, i) => i !== flagIndex);
	}

	const remainderText = remainder.join(' ');
	const range = leading
		? leading.range
		: (parseRange(remainderText) ?? dashAfterRange(remainderText));
	const leftover = range && !leading ? remainderText.replace(range.text, ' ') : remainderText;
	const extraValues = leftover
		.split(/\s+/)
		.filter((token) => token && parseNumber(token.replace(/^[<>≤≥]=?/, '')) !== null).length;

	// An unrecognised unit is still worth keeping as text: the review form shows
	// it and the person picks the right one, rather than losing what was printed.
	if (!rawUnit) {
		const word = remainder.find(
			(token) =>
				/[\p{L}%]/u.test(token) &&
				!FLAG_WORDS[token.toLowerCase()] &&
				!verdictFlag(token) &&
				!/^(od|do|to|bis|von|hasta|de|max|min|až|az)$/i.test(token)
		);
		if (word && word.length <= 16) rawUnit = word;
	}

	const row: ParsedRow = {
		line: line.text.replace(/\t/g, '  '),
		page: line.page,
		rawName: name,
		rawValue: valueRead.raw,
		rawUnit,
		rawRange: range?.text ?? null,
		value: valueRead.value,
		comparator: valueRead.comparator,
		valueText: valueRead.valueText,
		rangeLow: range?.low ?? null,
		rangeHigh: range?.high ?? null,
		printedFlag,
		extraValues,
		// A unit the parser knows, or a range. A word kept as the unit for the
		// review form is no evidence: "Praha" after a house number is not one.
		hasEvidence: unitAt !== null || range !== null
	};
	return { row, flagTokens };
}

function flagOf(token: string): Flag | null {
	return FLAG_WORDS[token.toLowerCase()] ?? verdictFlag(token);
}

/** Where a figure sits against its own printed range, if it has one. */
function rangeFlag(row: ParsedRow): Flag | null {
	if (row.value === null || (row.rangeLow === null && row.rangeHigh === null)) return null;
	if (row.rangeHigh !== null && row.value > row.rangeHigh) return 'high';
	if (row.rangeLow !== null && row.value < row.rangeLow) return 'low';
	return 'normal';
}

/**
 * Marks a layout prints on every row whatever the value — a status column of
 * "!", a column of "L" — and so not flags. A mark is a column when nearly
 * every figure carries it and it contradicts a row's own range at least once:
 * a report on which every value really is high keeps its H.
 */
function columnMarks(reads: LineRead[]): Set<string> {
	const columns = new Set<string>();
	const figures = reads.filter((read) => read.row.value !== null);
	if (figures.length < 5) return columns;
	for (const token of new Set(figures.flatMap((read) => read.flagTokens))) {
		const carriers = figures.filter((read) => read.flagTokens.includes(token));
		if (carriers.length < 0.8 * figures.length) continue;
		const flag = flagOf(token);
		const contradicted = carriers.some((read) => {
			const actual = rangeFlag(read.row);
			return actual !== null && actual !== flag && !(flag === 'abnormal' && actual !== 'normal');
		});
		if (contradicted) columns.add(token);
	}
	return columns;
}

// ---- The whole report ----

const COLLECTED_WORDS =
	/odb[eě]r|odebr|collect|sample date|specimen date|drawn|entnahme|abnahme|probennahme|pobran|pobrani|data pobrania|toma de muestra|fecha de toma|fecha de extracci|extracci[oó]n/i;
const BIRTH_WORDS =
	/narozen|narození|nar\.|birth|dob\b|geburt|geb\.|urodzen|nacimiento|rodn[eé] [cč]íslo|r\.\s?č\./i;

const DATE_PATTERNS: RegExp[] = [
	/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g,
	/\b(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})\b/g,
	/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g,
	/\b(\d{1,2})-(\d{1,2})-(\d{4})\b/g
];

function iso(year: number, month: number, day: number): string | null {
	if (year < 100) year += year > 50 ? 1900 : 2000;
	if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) return null;
	const date = new Date(Date.UTC(year, month - 1, day));
	if (date.getUTCMonth() !== month - 1) return null;
	return date.toISOString().slice(0, 10);
}

/** Every date on a line, as ISO strings. Day first, unless the day cannot be. */
export function datesIn(text: string): string[] {
	const found: string[] = [];
	for (const pattern of DATE_PATTERNS) {
		pattern.lastIndex = 0;
		for (const match of text.matchAll(pattern)) {
			const [a, b, c] = [Number(match[1]), Number(match[2]), Number(match[3])];
			let date: string | null;
			if (match[1].length === 4) date = iso(a, b, c);
			else if (pattern.source.includes('\\/') && b > 12 && a <= 12) date = iso(c, a, b);
			else date = iso(c, b, a);
			if (date) found.push(date);
		}
	}
	return found;
}

function findCollectedOn(lines: ReportLine[]): { date: string | null; labelled: boolean } {
	for (let i = 0; i < lines.length; i++) {
		const text = lines[i].text;
		if (!COLLECTED_WORDS.test(text) || BIRTH_WORDS.test(text)) continue;
		const here = datesIn(text);
		if (here.length > 0) return { date: here[0], labelled: true };
		const next = lines[i + 1] ? datesIn(lines[i + 1].text) : [];
		if (next.length > 0) return { date: next[0], labelled: true };
	}
	// No label: the date the page repeats most, which is the day of the sample
	// on every report a lab prints the same day — and not a birth date.
	const counts = new Map<string, number>();
	for (const line of lines) {
		if (BIRTH_WORDS.test(line.text)) continue;
		for (const date of datesIn(line.text)) counts.set(date, (counts.get(date) ?? 0) + 1);
	}
	const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]));
	return { date: ranked[0]?.[0] ?? null, labelled: false };
}

const LAB_WORDS =
	/laborato|labor\b|labormedizin|diagnosti|synlab|unilabs|medila|spadia|alab\b|cerba|eurofins|bioscientia|limbach|labcorp|quest diagnostics|agel|biolab|laboratorio|analizy|analisis|análisis/i;

// "Laboratorní výsledky pacienta", "Laboratory report": the page's title or a
// section heading, which says "laboratory" without naming one.
const TITLE_WORDS =
	/v[yý]sledk|\bresults?\b|\breport\b|befund|wyniki|resultados|n[aá]lez|pozn[aá]mk|protokol|[zž][aá]dank/i;

// A company's legal form: the practice or lab that printed the page, when no
// line says "laboratory".
const COMPANY =
	/(^|\s)(s\.\s?r\.\s?o\.|spol\.\s?s\s?r\.\s?o\.|a\.\s?s\.|gmbh|sp\.\s?z\s?o\.\s?o\.|s\.\s?a\.|ltd\.?|inc\.?|llc)(?=\s|,|$)/i;

function findLabName(lines: ReportLine[]): string | null {
	const head = lines.slice(0, 40).map((line) => line.text.replace(/\s+/g, ' ').trim());
	const found =
		head.find((text) => LAB_WORDS.test(text) && !TITLE_WORDS.test(text)) ??
		head.find((text) => COMPANY.test(text));
	return found && found.length >= 3 ? found.slice(0, 80) : null;
}

export function parseReport(lines: ReportLine[]): ParsedReport {
	// A line every page repeats word for word is the page's header or footer —
	// the lab's address, say — and never a result.
	const pagesOf = new Map<string, Set<number>>();
	for (const line of lines) {
		if (line.page === null) continue;
		const pages = pagesOf.get(line.text) ?? new Set<number>();
		pages.add(line.page);
		pagesOf.set(line.text, pages);
	}
	const body = lines.filter((line) => (pagesOf.get(line.text)?.size ?? 0) <= 1);
	const readAll = (columns: ReadonlySet<string>) =>
		body.flatMap((line) => readLine(line, columns) ?? []);
	const first = readAll(NO_COLUMNS);
	const columns = columnMarks(first);
	const rows = (columns.size > 0 ? readAll(columns) : first).map((read) => read.row);
	const collected = findCollectedOn(lines);
	return {
		collectedOn: collected.date,
		collectedOnLabelled: collected.labelled,
		labName: findLabName(lines),
		rows
	};
}

/** Lines out of plain text (OCR, a text layer read as prose). */
export function linesOf(text: string, page: number | null = null): ReportLine[] {
	return text
		.split(/\r?\n/)
		.map((line) => line.replace(/\s+$/, ''))
		.filter((line) => line.trim() !== '')
		.map((line) => ({ text: line, page }));
}

/**
 * One text-layer line as the parser wants it: cells far apart separated by a
 * tab, fragments pdf.js split out of one word joined back together.
 *
 * pdf.js hands over runs of glyphs, not words or cells, and a run can stop
 * mid-word wherever the PDF changed font or kerning — "S-" and "Glukóza", or
 * "3,9" and "0". The gap between one run's end and the next one's start says
 * which: none is one word, a space's width is one cell, more is a column.
 */
export function joinCells(cells: string[], xs?: number[], xEnds?: number[]): string {
	if (!xs || !xEnds || xs.length !== cells.length) return cells.join('\t');
	let text = cells[0] ?? '';
	for (let i = 1; i < cells.length; i++) {
		const gap = xs[i] - xEnds[i - 1];
		text += gap < 1 ? '' : gap < 6 ? ' ' : '\t';
		text += cells[i];
	}
	return text;
}

/** "<0,5" into a figure and its bound; a word stays a word. */
export function readValue(text: string): {
	value: number | null;
	comparator: Comparator | null;
	valueText: string | null;
} {
	const trimmed = text.trim();
	if (trimmed === '') return { value: null, comparator: null, valueText: null };
	const match = /^(<=|>=|≤|≥|<|>)?\s*(.+)$/.exec(trimmed)!;
	const number = parseNumber(match[2]);
	if (number === null) return { value: null, comparator: null, valueText: trimmed };
	const comparators = { '<': '<', '<=': '<=', '≤': '<=', '>': '>', '>=': '>=', '≥': '>=' } as const;
	return {
		value: number,
		comparator: match[1] ? comparators[match[1] as keyof typeof comparators] : null,
		valueText: null
	};
}
