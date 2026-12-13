// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The condition form's actions, posted from the list of conditions and from a
 * condition's own page alike, and the two pickers that page adds: the tests
 * that follow the condition and the imaging studies that belong to it.
 */
import { fail } from '@sveltejs/kit';
import { asRowId } from '#lib/ids.ts';
import { dateField, editedId, enumField, textField } from './form';
import { postedPerson } from './profile';
import { deleteCondition, saveCondition, setConditionTests } from './records';
import { setConditionStudies } from './imaging';

type Event = { request: Request };

export const conditionActions = {
	save: async ({ request }: Event) => {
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
		return { saved: true as const };
	},

	remove: async ({ request }: Event) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		const id = editedId(form);
		if (!personId || !id) return fail(400, { message: 'That condition is not here.' });
		await deleteCondition(personId, id);
		return { removed: true as const };
	},

	tests: async ({ request }: Event) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		const id = editedId(form);
		if (!personId || !id) return fail(400, { message: 'That condition is not here.' });
		const keys = form.getAll('key').map((key) => String(key).trim());
		if (!(await setConditionTests(personId, id, keys))) {
			return fail(404, { message: 'That condition is not here.' });
		}
		return { saved: true as const };
	},

	studies: async ({ request }: Event) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		const id = editedId(form);
		if (!personId || !id) return fail(400, { message: 'That condition is not here.' });
		const studyIds = form.getAll('studyId').map(asRowId);
		if (!(await setConditionStudies(personId, id, studyIds))) {
			return fail(404, { message: 'That condition is not here.' });
		}
		return { saved: true as const };
	}
};
