// SPDX-License-Identifier: AGPL-3.0-or-later
import { error } from '@sveltejs/kit';
import {
	analyteSeries,
	criticalOf,
	derivedDef,
	partnersOf,
	healthPatterns,
	loadProfile,
	loadRegistry,
	medicationSpans,
	rangeSubjectOn,
	type SeriesPoint
} from '#lib/server/health/index.ts';
import { typicalRange } from '#lib/health/ranges.ts';
import type { AnalyteNames } from '#lib/health/catalogue.ts';
import { REFERENCE } from '#lib/health/reference.ts';
import { localToday } from '#lib/dates.ts';
import { criticalSpanText } from '#lib/server/health/patterns.ts';
import { formatValue } from '#lib/health/canonical.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, parent }) => {
	const { healthPerson } = await parent();
	const registry = await loadRegistry();
	const analyte = registry.get(params.key);
	// A derived value — a corrected calcium, an eGFR worked out here — has a
	// page like a test, drawn from the readings it is computed from.
	const derived = analyte ? undefined : derivedDef(params.key);
	if (!analyte && !derived) error(404, 'No such test');

	const [measured, medications, profile, patterns] = await Promise.all([
		analyte ? analyteSeries(healthPerson.id, analyte.key) : Promise.resolve([]),
		medicationSpans(healthPerson.id),
		loadProfile(healthPerson.id),
		healthPatterns(healthPerson.id)
	]);
	const series: SeriesPoint[] = analyte
		? measured
		: (patterns.derivedSeries.get(params.key) ?? []).map((r) => ({
				reportId: '',
				collectedOn: r.on,
				value: r.value,
				comparator: null,
				low: r.low,
				high: r.high,
				rangeSource: r.low !== null || r.high !== null ? 'typical' : null,
				flag:
					r.high !== null && r.value > r.high
						? 'high'
						: r.low !== null && r.value < r.low
							? 'low'
							: r.low !== null || r.high !== null
								? 'normal'
								: null,
				labName: 'calculated'
			}));

	const unit = analyte?.canonicalUnit ?? derived!.unit;
	const decimals = analyte?.decimals ?? derived!.decimals;
	const spans = criticalOf(params.key);
	const critical = (['low', 'high'] as const).flatMap((side) => {
		const span = spans[side];
		return span
			? [{ side, ...span, text: criticalSpanText(side, span.from, span.to, unit, decimals) }]
			: [];
	});
	const partners = partnersOf(params.key)
		.map((p) => {
			const known = registry.get(p.key);
			const def = known ? undefined : derivedDef(p.key);
			const last = patterns.series.get(p.key)?.at(-1) ?? null;
			const side =
				last && last.low !== null && last.value < last.low
					? ('low' as const)
					: last && last.high !== null && last.value > last.high
						? ('high' as const)
						: null;
			return {
				...p,
				name: known?.names.en ?? def?.name ?? p.key,
				latest: last
					? {
							text: formatValue(last.value, known?.decimals ?? def?.decimals ?? 2),
							unit: known?.canonicalUnit ?? def?.unit ?? '',
							on: last.on,
							side
						}
					: null
			};
		})
		// What this person has measured first; the rest is still worth knowing.
		.sort((x, y) => Number(!x.latest) - Number(!y.latest));

	const ranges = analyte?.ranges ?? derived?.ranges ?? [];
	// The range a value would be read against today, for the caption.
	const today = typicalRange(ranges, rangeSubjectOn(profile, localToday()));
	return {
		analyte: analyte
			? {
					key: analyte.key,
					name: analyte.names.en,
					names: analyte.names,
					aliases: analyte.aliases.slice(0, 8),
					unit: analyte.canonicalUnit,
					decimals: analyte.decimals,
					loinc: analyte.loinc ?? null,
					custom: analyte.custom,
					derived: null
				}
			: {
					key: derived!.key,
					name: derived!.name,
					names: { en: derived!.name } as AnalyteNames,
					aliases: [],
					unit: derived!.unit,
					decimals: derived!.decimals,
					loinc: null,
					custom: false,
					derived: {
						formula: derived!.formula,
						inputs: derived!.inputs.map((key) => registry.get(key)?.names.en ?? key),
						note: derived!.note ?? null,
						sources: derived!.sources
					}
				},
		typical: today && (today.low !== null || today.high !== null) ? today : null,
		reference: analyte && REFERENCE[analyte.key] ? REFERENCE[analyte.key] : null,
		series,
		critical,
		partners,
		medications,
		findings: patterns.findings.filter((f) => f.keys.includes(params.key)),
		effects: patterns.effects.filter((e) => e.analyte === params.key)
	};
};
