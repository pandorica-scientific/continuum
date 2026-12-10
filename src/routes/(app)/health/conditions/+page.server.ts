// SPDX-License-Identifier: AGPL-3.0-or-later
import { fail } from '@sveltejs/kit';
import {
	dateField,
	deleteCondition,
	editedId,
	enumField,
	filedPaper,
	listConditions,
	listMedications,
	listVisits,
	paperActions,
	postedPerson,
	saveCondition,
	textField
} from '#lib/server/health/index.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { healthPerson } = await parent();
	const [conditions, medications, visits] = await Promise.all([
		listConditions(healthPerson.id),
		listMedications(healthPerson.id),
		listVisits(healthPerson.id)
	]);
	const paper = await filedPaper(
		'health_condition',
		conditions.map((c) => c.id)
	);
	return {
		conditions: conditions.map((c) => ({
			...c,
			paper: paper[c.id],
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
	save: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		if (!personId) return fail(400, { message: 'That person is not in the household.' });
		const name = textField(form, 'name', 160);
		if (!name) return fail(400, { message: 'A condition needs a name.' });
		const onsetOn = dateField(form, 'onsetOn');
		const resolvedOn = dateField(form, 'resolvedOn');
		if (onsetOn && resolvedOn && resolvedOn < onsetOn) {
			return fail(400, { message: 'It cannot have resolved before it began.' });
		}
		await saveCondition(personId, editedId(form), {
			name,
			code: textField(form, 'code', 16).toUpperCase(),
			status: enumField(form, 'status', 'health_condition.status', 'active'),
			onsetOn,
			resolvedOn,
			notes: textField(form, 'notes')
		});
		return { saved: true };
	},

	remove: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		const id = editedId(form);
		if (!personId || !id) return fail(400, { message: 'That condition is not here.' });
		await deleteCondition(personId, id);
		return { removed: true };
	},

	...paperActions
};
