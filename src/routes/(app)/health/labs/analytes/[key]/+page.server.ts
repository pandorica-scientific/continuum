// SPDX-License-Identifier: AGPL-3.0-or-later
import { error } from '@sveltejs/kit';
import {
	analyteSeries,
	loadProfile,
	loadRegistry,
	medicationSpans,
	rangeSubjectOn
} from '$lib/server/health';
import { typicalRange } from '$lib/health/ranges';
import { localToday } from '$lib/dates';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, parent }) => {
	const { healthPerson } = await parent();
	const registry = await loadRegistry();
	const analyte = registry.get(params.key);
	if (!analyte) error(404, 'No such test');
	const [series, medications, profile] = await Promise.all([
		analyteSeries(healthPerson.id, analyte.key),
		medicationSpans(healthPerson.id),
		loadProfile(healthPerson.id)
	]);
	// The range a value would be read against today, for the caption: the
	// band on the chart is each report's own.
	const today = typicalRange(analyte.ranges, rangeSubjectOn(profile, localToday()));
	return {
		analyte: {
			key: analyte.key,
			name: analyte.names.en,
			names: analyte.names,
			aliases: analyte.aliases.slice(0, 8),
			unit: analyte.canonicalUnit,
			decimals: analyte.decimals,
			loinc: analyte.loinc ?? null,
			custom: analyte.custom
		},
		typical: today && (today.low !== null || today.high !== null) ? today : null,
		series,
		medications
	};
};
