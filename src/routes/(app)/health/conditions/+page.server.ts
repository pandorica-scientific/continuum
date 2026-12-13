// SPDX-License-Identifier: AGPL-3.0-or-later
import {
	conditionActions,
	filedPaper,
	listConditions,
	listMedications,
	listStudies,
	listVisits,
	loadRegistry,
	paperActions
} from '#lib/server/health/index.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { healthPerson } = await parent();
	const [conditions, medications, visits, studies, registry] = await Promise.all([
		listConditions(healthPerson.id),
		listMedications(healthPerson.id),
		listVisits(healthPerson.id),
		listStudies(healthPerson.id),
		loadRegistry()
	]);
	const paper = await filedPaper(
		'health_condition',
		conditions.map((c) => c.id)
	);
	return {
		conditions: conditions.map((c) => ({
			...c,
			paper: paper[c.id],
			tests: c.analyteKeys.flatMap((key) => {
				const analyte = registry.get(key);
				return analyte ? [analyte.names.en] : [];
			}),
			studies: studies.filter((s) => s.conditionId === c.id).length,
			medications: medications
				.filter((m) => m.conditionId === c.id)
				.map((m) => ({
					id: m.id,
					name: [m.name, m.strength].filter(Boolean).join(' '),
					stoppedOn: m.stoppedOn
				})),
			visits: visits
				.filter((v) => v.conditionId === c.id)
				.map((v) => ({
					id: v.id,
					visitedOn: v.visitedOn,
					label: v.specialty || v.provider || v.kind
				}))
		}))
	};
};

export const actions: Actions = {
	save: conditionActions.save,
	remove: conditionActions.remove,
	...paperActions
};
