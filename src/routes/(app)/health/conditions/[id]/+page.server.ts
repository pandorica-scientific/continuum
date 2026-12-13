// SPDX-License-Identifier: AGPL-3.0-or-later
import { error, redirect } from '@sveltejs/kit';
import {
	allSeries,
	conditionActions,
	filedPaper,
	listMedications,
	listStudies,
	listVisits,
	loadCondition,
	loadRegistry,
	measuredTests,
	paperActions,
	wordReadings
} from '#lib/server/health/index.ts';
import { CATEGORY_ORDER } from '#lib/health/analytes.ts';
import { asRowId } from '#lib/ids.ts';
import type { Actions, PageServerLoad } from './$types';

/**
 * One condition and everything that goes with it: the tests chosen to follow
 * it, each over time with the condition's own dates shaded; its imaging; the
 * medicines and visits that name it; and the paper filed against it.
 */
export const load: PageServerLoad = async ({ params, parent }) => {
	const { healthPerson } = await parent();
	const condition = await loadCondition(healthPerson.id, asRowId(params.id));
	if (!condition) error(404, `No such condition for ${healthPerson.name}`);

	const [registry, series, words, measured, medications, visits, studies, paper] =
		await Promise.all([
			loadRegistry(),
			allSeries(healthPerson.id),
			wordReadings(healthPerson.id, condition.analyteKeys),
			measuredTests(healthPerson.id),
			listMedications(healthPerson.id),
			listVisits(healthPerson.id),
			listStudies(healthPerson.id),
			filedPaper('health_condition', [condition.id])
		]);

	const tests = condition.analyteKeys.flatMap((key) => {
		const analyte = registry.get(key);
		if (!analyte) return [];
		return [
			{
				key,
				name: analyte.names.en,
				unit: analyte.canonicalUnit,
				decimals: analyte.decimals,
				series: series.get(key) ?? [],
				words: words.get(key) ?? []
			}
		];
	});

	// What may be chosen: every test this person has a result for, and any
	// chosen before its first result came in. By category, then by name.
	const counts = new Map(measured.map((m) => [m.key, m]));
	const choices = [...new Set([...measured.map((m) => m.key), ...condition.analyteKeys])]
		.flatMap((key) => {
			const analyte = registry.get(key);
			if (!analyte) return [];
			return [
				{
					key,
					name: analyte.names.en,
					category: analyte.category,
					count: counts.get(key)?.count ?? 0,
					lastOn: counts.get(key)?.lastOn ?? null
				}
			];
		})
		.sort(
			(a, b) =>
				CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) ||
				a.name.localeCompare(b.name)
		);

	return {
		condition,
		tests,
		choices,
		studies: studies.filter((s) => s.conditionId === condition.id),
		allStudies: studies.map((s) => ({
			id: s.id,
			title: s.title,
			takenOn: s.takenOn,
			modality: s.modality,
			conditionId: s.conditionId,
			conditionName: s.conditionName
		})),
		medications: medications
			.filter((m) => m.conditionId === condition.id)
			.map((m) => ({
				id: m.id,
				name: [m.name, m.strength].filter(Boolean).join(' '),
				dose: m.dose,
				startedOn: m.startedOn,
				stoppedOn: m.stoppedOn
			})),
		visits: visits
			.filter((v) => v.conditionId === condition.id)
			.map((v) => ({
				id: v.id,
				visitedOn: v.visitedOn,
				kind: v.kind,
				who: [v.specialty, v.provider].filter(Boolean).join(' · '),
				reason: v.reason
			})),
		paper: paper[condition.id]
	};
};

export const actions: Actions = {
	save: conditionActions.save,
	tests: conditionActions.tests,
	studies: conditionActions.studies,
	// Its page is gone with it: back to the list.
	remove: async (event) => {
		const result = await conditionActions.remove(event);
		if ('removed' in result) redirect(303, '/health/conditions');
		return result;
	},
	...paperActions
};
