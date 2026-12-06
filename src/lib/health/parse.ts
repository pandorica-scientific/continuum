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
 * parser accepts, the range is two figures with a dash between them or one
 * after a `<`.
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
	/^(negat\p{L}*|neg\.?|pozit\p{L}*|posit\p{L}*|pos\.?|dodatni\p{L}*|ujemn\p{L}*|nonreactive|non-reactive|reaktiv\p{L}*|nereaktiv\p{L}*|stopy|traces?|spuren|indicios|nalezeno|nenalezeno|detected|nachweisbar|detectado)$/iu;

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

const SEP = String.raw`\s*(?:-|–|—|\.\.\.?|÷|do|to|bis|hasta|až|az)\s*`;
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
		.filter(Boolean);
	if (cells.length === 0) return null;

	if (cells.length > 1 && /\p{L}/u.test(cells[0]) && !readValueToken(cells[0], undefined)) {
		const rest = cells.slice(1).flatMap((cell) => cell.split(/\s+/));
		const firstRest = rest[0];
		// A cell layout where the name's cell also holds the value ("Glukóza 5,4").
		if (firstRest !== undefined && readValueToken(firstRest, rest[1])) {
			return { name: cells[0], rest };
		}
	}

	const tokens = cells.flatMap((cell) => cell.split(/\s+/)).filter(Boolean);
	for (let i = 1; i < tokens.length; i++) {
		if (DATE_LIKE.test(tokens[i])) continue;
		if (readValueToken(tokens[i], tokens[i + 1])) {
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

export function parseLine(line: ReportLine): ParsedRow | null {
	const split = splitName(line.text);
	if (!split) return null;
	const { name, rest } = split;
	if (!looksLikeTestName(name) || rest.length === 0) return null;
	if (DATE_LIKE.test(rest[0])) return null;

	const valueRead = readValueToken(rest[0], rest[1]);
	if (!valueRead) return null;
	let after = rest.slice(valueRead.used);

	// A flag word standing on its own just after the value.
	let printedFlag = valueRead.flag;
	if (after.length > 0 && FLAG_WORDS[after[0].toLowerCase()] && !/^[-–]$/.test(after[0])) {
		const nextIsNumber = after[1] !== undefined && parseNumber(after[1]) !== null;
		// "L" before a figure could be a flag before the range; "-" before a
		// figure never is. Either way it is not part of the unit.
		if (after[0] !== '+' || !nextIsNumber) {
			printedFlag = printedFlag ?? FLAG_WORDS[after[0].toLowerCase()];
			after = after.slice(1);
		}
	}

	const unitAt = findUnit(after);
	let rawUnit: string | null = null;
	let remainder = after;
	if (unitAt) {
		rawUnit = unitAt.unit;
		remainder = [...after.slice(0, unitAt.start), ...after.slice(unitAt.start + unitAt.length)];
	}

	// A trailing flag after unit or range.
	const flagIndex = remainder.findIndex(
		(token, i) =>
			FLAG_WORDS[token.toLowerCase()] !== undefined &&
			!/^[-–+]$/.test(token) &&
			!(
				i > 0 &&
				parseNumber(remainder[i - 1]) !== null &&
				parseNumber(remainder[i + 1] ?? '') !== null
			)
	);
	if (flagIndex !== -1) {
		printedFlag = printedFlag ?? FLAG_WORDS[remainder[flagIndex].toLowerCase()];
		remainder = remainder.filter((_, i) => i !== flagIndex);
	}

	const remainderText = remainder.join(' ');
	const range = parseRange(remainderText);
	const leftover = range ? remainderText.replace(range.text, ' ') : remainderText;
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
				!/^(od|do|to|bis|von|hasta|de|max|min|až|az)$/i.test(token)
		);
		if (word && word.length <= 16) rawUnit = word;
	}

	return {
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
		hasEvidence: rawUnit !== null || range !== null
	};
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

function findLabName(lines: ReportLine[]): string | null {
	for (const line of lines.slice(0, 40)) {
		if (!LAB_WORDS.test(line.text)) continue;
		const text = line.text.replace(/\t+/g, ' ').replace(/\s+/g, ' ').trim();
		if (text.length >= 3) return text.slice(0, 80);
	}
	return null;
}

export function parseReport(lines: ReportLine[]): ParsedReport {
	const rows: ParsedRow[] = [];
	for (const line of lines) {
		const row = parseLine(line);
		if (row) rows.push(row);
	}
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
