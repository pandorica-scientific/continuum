// SPDX-License-Identifier: AGPL-3.0-or-later
import { fail } from '@sveltejs/kit';
import { localToday } from '#lib/dates.ts';
import {
	boolField,
	dateField,
	deleteMedication,
	editedId,
	listConditions,
	listMedications,
	optionalId,
	postedPerson,
	saveMedication,
	stopMedication,
	textField
} from '#lib/server/health/index.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { healthPerson } = await parent();
	const [medications, conditions] = await Promise.all([
		listMedications(healthPerson.id),
		listConditions(healthPerson.id)
	]);
	return {
		today: localToday(),
		medications,
		conditions: conditions.map((c) => ({ id: c.id, name: c.name }))
	};
};

export const actions: Actions = {
	save: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		if (!personId) return fail(400, { message: 'That person is not in the household.' });
		const name = textField(form, 'name', 120);
		if (!name) return fail(400, { message: 'A medicine needs a name.' });
		const startedOn = dateField(form, 'startedOn');
		const stoppedOn = dateField(form, 'stoppedOn');
		if (startedOn && stoppedOn && stoppedOn < startedOn) {
			return fail(400, { message: 'It cannot have been stopped before it was started.' });
		}
		await saveMedication(personId, editedId(form), {
			name,
			strength: textField(form, 'strength', 60),
			dose: textField(form, 'dose', 200),
			asNeeded: boolField(form, 'asNeeded'),
			reason: textField(form, 'reason', 200),
			conditionId: optionalId(form, 'conditionId'),
			prescriber: textField(form, 'prescriber', 120),
			startedOn,
			stoppedOn,
			notes: textField(form, 'notes')
		});
		return { saved: true };
	},

	stop: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		const id = editedId(form);
		if (!personId || !id) return fail(400, { message: 'That medicine is not here.' });
		await stopMedication(personId, id, localToday());
		return { stopped: true };
	},

	remove: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		const id = editedId(form);
		if (!personId || !id) return fail(400, { message: 'That medicine is not here.' });
		await deleteMedication(personId, id);
		return { removed: true };
	}
};
