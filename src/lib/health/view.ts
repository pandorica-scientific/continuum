// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Words and hues the Health screens agree on. Client-safe.
 */
import type { EnumValue } from '#lib/enums.ts';
import type { Hue } from '#lib/ui/hue.ts';
import { ANALYTE_CATEGORIES, type AnalyteCategory } from './catalogue';

type LabFlag = EnumValue<'lab_result.flag'>;

/** A flag's pill. Low and high are both "look at this"; abnormal is a word that says so. */
export const FLAG_PILL: Record<LabFlag, { hue: Hue; label: string }> = {
	low: { hue: 'yellow', label: 'low' },
	high: { hue: 'red', label: 'high' },
	abnormal: { hue: 'red', label: 'abnormal' },
	normal: { hue: 'green', label: 'in range' }
};

/** How soon a pattern is worth raising, as a pill. */
export const SEVERITY_PILL: Record<'info' | 'attention' | 'prompt', { hue: Hue; label: string }> = {
	// Descriptive, not instructions: how far the picture is from the usual one.
	prompt: { hue: 'red', label: 'marked' },
	attention: { hue: 'yellow', label: 'notable' },
	info: { hue: 'blue', label: 'context' }
};

export const REPORT_STATUS: Record<EnumValue<'lab_report.status'>, { hue: Hue; label: string }> = {
	reading: { hue: 'blue', label: 'reading' },
	draft: { hue: 'yellow', label: 'to check' },
	confirmed: { hue: 'green', label: 'confirmed' },
	failed: { hue: 'red', label: 'unreadable' }
};

export const CONDITION_STATUS: Record<
	EnumValue<'health_condition.status'>,
	{ hue: Hue; label: string }
> = {
	active: { hue: 'yellow', label: 'active' },
	chronic: { hue: 'blue', label: 'chronic' },
	resolved: { hue: 'grey', label: 'resolved' }
};

export const VISIT_KIND: Record<EnumValue<'health_visit.kind'>, string> = {
	checkup: 'Check-up',
	specialist: 'Specialist',
	emergency: 'Emergency',
	hospital: 'Hospital stay',
	dental: 'Dentist',
	other: 'Other'
};

export const MODALITY: Record<EnumValue<'imaging_study.modality'>, string> = {
	xray: 'X-ray',
	ct: 'CT',
	mri: 'MRI',
	ultrasound: 'Ultrasound',
	photo: 'Photograph',
	other: 'Other'
};

export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-'] as const;

export function categoryLabel(category: AnalyteCategory): string {
	return ANALYTE_CATEGORIES[category];
}

/** A value as printed: the bound, the figure at the analyte's decimals, or the word. */
export function printedValue(
	value: number | null,
	decimals: number,
	comparator: string | null = null,
	text: string | null = null
): string {
	if (value === null) return text ?? '—';
	return `${comparator ?? ''}${value.toFixed(decimals)}`;
}

/** "3.90–5.60", "< 50", "> 1.0", or nothing. */
export function printedRange(low: number | null, high: number | null, decimals: number): string {
	if (low !== null && high !== null) return `${low.toFixed(decimals)}–${high.toFixed(decimals)}`;
	if (high !== null) return `< ${high.toFixed(decimals)}`;
	if (low !== null) return `> ${low.toFixed(decimals)}`;
	return '';
}

/**
 * A range as shown beside a value, marked "typical" when it is the catalogue's
 * for the person's sex and age rather than one the report printed.
 */
export function rangeLabel(
	low: number | null,
	high: number | null,
	decimals: number,
	source: 'printed' | 'typical' | null
): string {
	const range = printedRange(low, high, decimals);
	return range && source === 'typical' ? `${range} typical` : range;
}

/** "+0.4" / "−1.2" against the previous reading, at the analyte's decimals. */
export function change(latest: number, previous: number | null, decimals: number): string | null {
	if (previous === null) return null;
	const delta = latest - previous;
	const rounded = delta.toFixed(decimals);
	if (Number(rounded) === 0) return '±0';
	return delta > 0 ? `+${rounded}` : `−${rounded.slice(1)}`;
}

/** A sparkline's path in a `w` × `h` box, or '' for fewer than two values. */
export function sparkPath(values: readonly number[], w: number, h: number): string {
	if (values.length < 2) return '';
	const lo = Math.min(...values);
	const hi = Math.max(...values);
	const span = hi - lo || 1;
	return values
		.map((v, i) => {
			const x = (i / (values.length - 1)) * w;
			const y = h - 1 - ((v - lo) / span) * (h - 2);
			return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
		})
		.join(' ');
}

export interface SpanBar {
	id: string;
	/** Percent of the track from its left edge. */
	left: number;
	width: number;
	/** Still going today: the bar runs to the right edge and is drawn open. */
	ongoing: boolean;
}

/**
 * Medication (or any dated span) as bars on one shared track, from the
 * earliest start to today. A span with no start is left out — there is
 * nowhere honest to begin its bar — and a bar is never thinner than a sliver,
 * so a three-day course is still a mark.
 */
export function spanBars(
	spans: readonly { id: string; startedOn: string | null; stoppedOn: string | null }[],
	today: string
): { bars: SpanBar[]; from: string | null; years: { year: number; left: number }[] } {
	const dated = spans.filter((s) => s.startedOn && s.startedOn <= today);
	if (dated.length === 0) return { bars: [], from: null, years: [] };
	const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;
	const from = dated.reduce((min, s) => (s.startedOn! < min ? s.startedOn! : min), today);
	const start = day(from);
	const span = Math.max(30, day(today) - start);
	const at = (iso: string) => Math.min(100, Math.max(0, ((day(iso) - start) / span) * 100));
	const bars = dated.map((s) => {
		const ongoing = !s.stoppedOn || s.stoppedOn > today;
		const left = at(s.startedOn!);
		const right = ongoing ? 100 : at(s.stoppedOn!);
		return { id: s.id, left, width: Math.max(0.8, right - left), ongoing };
	});
	const years: { year: number; left: number }[] = [];
	for (let y = Number(from.slice(0, 4)) + 1; y <= Number(today.slice(0, 4)); y++) {
		years.push({ year: y, left: at(`${y}-01-01`) });
	}
	// Too many years to label each one: every other, then every fifth.
	const step = years.length > 16 ? 5 : years.length > 8 ? 2 : 1;
	return { bars, from, years: years.filter((y) => y.year % step === 0) };
}

/**
 * The warnings about how a row was matched, written when the report was read:
 * an ambiguous name, a near spelling, several figures on one line. They hold
 * for the match they were written about, so a row keeps them until the person
 * picks another test (the figures one, about the line itself, always).
 */
export const MATCH_NOTES = {
	ambiguous: 'More than one test has this name — check which.',
	several: 'Several figures on this line; the first was taken as the result.'
} as const;

export function matchNotesFor(stored: readonly string[], keptMatch: boolean): string[] {
	return stored.filter(
		(w) =>
			w === MATCH_NOTES.several ||
			(keptMatch && (w === MATCH_NOTES.ambiguous || w.startsWith('Read as ')))
	);
}
