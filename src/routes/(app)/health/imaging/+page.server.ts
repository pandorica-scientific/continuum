// SPDX-License-Identifier: AGPL-3.0-or-later
import { fail } from '@sveltejs/kit';
import { localToday } from '#lib/dates.ts';
import { MAX_UPLOAD_BYTES } from '#lib/server/import/safety.ts';
import {
	addImage,
	captionImage,
	dateField,
	deleteImage,
	deleteStudy,
	editedId,
	enumField,
	filedPaper,
	listConditions,
	listStudies,
	listVisits,
	optionalId,
	paperActions,
	postedPerson,
	saveStudy,
	textField
} from '#lib/server/health/index.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { healthPerson } = await parent();
	const [studies, visits, conditions] = await Promise.all([
		listStudies(healthPerson.id),
		listVisits(healthPerson.id),
		listConditions(healthPerson.id)
	]);
	const paper = await filedPaper(
		'imaging_study',
		studies.map((s) => s.id)
	);
	return {
		today: localToday(),
		studies: studies.map((s) => ({ ...s, paper: paper[s.id] })),
		visits: visits.map((v) => ({
			id: v.id,
			label: `${v.visitedOn} · ${v.specialty || v.provider || v.kind}`
		})),
		conditions: conditions.map((c) => ({ id: c.id, name: c.name }))
	};
};

export const actions: Actions = {
	saveStudy: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		if (!personId) return fail(400, { message: 'That person is not in the household.' });
		const title = textField(form, 'title', 160);
		if (!title) return fail(400, { message: 'Name the study — “Chest X-ray” is enough.' });
		const id = await saveStudy(personId, editedId(form), {
			title,
			takenOn: dateField(form, 'takenOn'),
			modality: enumField(form, 'modality', 'imaging_study.modality', 'xray'),
			bodyPart: textField(form, 'bodyPart', 80),
			findings: textField(form, 'findings', 8000),
			visitId: optionalId(form, 'visitId'),
			conditionId: optionalId(form, 'conditionId')
		});
		return { saved: true, studyId: id };
	},

	removeStudy: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		const id = editedId(form);
		if (!personId || !id) return fail(400, { message: 'That study is not here.' });
		await deleteStudy(personId, id);
		return { removed: true };
	},

	addImages: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		const studyId = optionalId(form, 'studyId');
		if (!personId || !studyId) return fail(400, { message: 'That study is not here.' });
		const files = form.getAll('images').filter((f): f is File => f instanceof File && f.size > 0);
		if (files.length === 0) return fail(400, { message: 'Choose a picture.' });
		const problems: string[] = [];
		for (const file of files) {
			if (file.size > MAX_UPLOAD_BYTES) {
				problems.push(`${file.name} is larger than the upload limit.`);
				continue;
			}
			const outcome = await addImage({
				personId,
				studyId,
				bytes: new Uint8Array(await file.arrayBuffer()),
				fileName: file.name
			});
			if (!outcome.ok) problems.push(outcome.message);
		}
		if (problems.length) return fail(400, { message: problems.join(' ') });
		return { added: files.length };
	},

	caption: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		const imageId = optionalId(form, 'imageId');
		if (!personId || !imageId) return fail(400, { message: 'That picture is not here.' });
		await captionImage(personId, imageId, textField(form, 'caption', 300));
		return { captioned: true };
	},

	removeImage: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		const imageId = optionalId(form, 'imageId');
		if (!personId || !imageId) return fail(400, { message: 'That picture is not here.' });
		await deleteImage(personId, imageId);
		return { removed: true };
	},

	...paperActions
};
