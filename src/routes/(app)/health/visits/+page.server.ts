// SPDX-License-Identifier: AGPL-3.0-or-later
import { fail } from '@sveltejs/kit';
import { localToday } from '#lib/dates.ts';
import {
	dateField,
	deleteVaccination,
	deleteVisit,
	dueVaccinations,
	editedId,
	enumField,
	filedPaper,
	listConditions,
	listVaccinations,
	listVisits,
	optionalId,
	paperActions,
	postedPerson,
	saveVaccination,
	saveVisit,
	textField
} from '#lib/server/health/index.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { healthPerson } = await parent();
	const [visits, vaccinations, conditions] = await Promise.all([
		listVisits(healthPerson.id),
		listVaccinations(healthPerson.id),
		listConditions(healthPerson.id)
	]);
	const paper = await filedPaper(
		'health_visit',
		visits.map((v) => v.id)
	);
	return {
		today: localToday(),
		visits: visits.map((v) => ({ ...v, paper: paper[v.id] })),
		vaccinations,
		due: dueVaccinations(vaccinations),
		conditions: conditions.map((c) => ({ id: c.id, name: c.name }))
	};
};

async function person(form: FormData) {
	return postedPerson(form.get('personId'));
}

export const actions: Actions = {
	saveVisit: async ({ request }) => {
		const form = await request.formData();
		const personId = await person(form);
		if (!personId) return fail(400, { message: 'That person is not in the household.' });
		const visitedOn = dateField(form, 'visitedOn');
		if (!visitedOn) return fail(400, { message: 'When was it?' });
		await saveVisit(personId, editedId(form), {
			visitedOn,
			kind: enumField(form, 'kind', 'health_visit.kind', 'checkup'),
			provider: textField(form, 'provider', 160),
			specialty: textField(form, 'specialty', 80),
			reason: textField(form, 'reason', 300),
			notes: textField(form, 'notes'),
			conditionId: optionalId(form, 'conditionId')
		});
		return { saved: true };
	},

	removeVisit: async ({ request }) => {
		const form = await request.formData();
		const personId = await person(form);
		const id = editedId(form);
		if (!personId || !id) return fail(400, { message: 'That visit is not here.' });
		await deleteVisit(personId, id);
		return { removed: true };
	},

	saveVaccination: async ({ request }) => {
		const form = await request.formData();
		const personId = await person(form);
		if (!personId) return fail(400, { message: 'That person is not in the household.' });
		const vaccine = textField(form, 'vaccine', 120);
		const givenOn = dateField(form, 'givenOn');
		if (!vaccine) return fail(400, { message: 'Which vaccine?' });
		if (!givenOn) return fail(400, { message: 'When was it given?' });
		const nextDueOn = dateField(form, 'nextDueOn');
		if (nextDueOn && nextDueOn < givenOn) {
			return fail(400, { message: 'The next dose cannot be due before this one was given.' });
		}
		await saveVaccination(personId, editedId(form), {
			vaccine,
			doseLabel: textField(form, 'doseLabel', 40),
			givenOn,
			nextDueOn,
			lot: textField(form, 'lot', 60),
			givenBy: textField(form, 'givenBy', 120),
			notes: textField(form, 'notes')
		});
		return { saved: true };
	},

	removeVaccination: async ({ request }) => {
		const form = await request.formData();
		const personId = await person(form);
		const id = editedId(form);
		if (!personId || !id) return fail(400, { message: 'That vaccination is not here.' });
		await deleteVaccination(personId, id);
		return { removed: true };
	},

	...paperActions
};
