// SPDX-License-Identifier: AGPL-3.0-or-later
import { fail } from '@sveltejs/kit';
import { localToday } from '#lib/dates.ts';
import {
	advanceReading,
	dateField,
	enumField,
	healthOverview,
	healthPatterns,
	loadProfile,
	loadRegistry,
	postedPerson,
	saveProfile,
	textField
} from '#lib/server/health/index.ts';
import { BLOOD_TYPES } from '#lib/health/view.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { healthPerson } = await parent();
	await advanceReading(healthPerson.id);
	const today = localToday();
	const [overview, profile, registry, patterns] = await Promise.all([
		healthOverview(healthPerson.id, today, ''),
		loadProfile(healthPerson.id),
		loadRegistry(),
		healthPatterns(healthPerson.id)
	]);
	return {
		today,
		profile,
		findings: patterns.findings,
		overview: {
			...overview,
			// Named and rounded here, so the screen does not need the catalogue.
			outOfRange: overview.outOfRange.map((summary) => {
				const analyte = registry.get(summary.key);
				const decimals = analyte?.decimals ?? 2;
				return {
					key: summary.key,
					name: analyte?.names.en ?? summary.key,
					unit: analyte?.canonicalUnit ?? '',
					value: `${summary.latest.comparator ?? ''}${summary.latest.value.toFixed(decimals)}`,
					low: summary.latest.low,
					high: summary.latest.high,
					rangeSource: summary.latest.rangeSource,
					decimals,
					flag: summary.latest.flag,
					on: summary.latest.collectedOn
				};
			})
		}
	};
};

export const actions: Actions = {
	profile: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		if (!personId) return fail(400, { message: 'That person is not in the household.' });
		const bornOn = dateField(form, 'bornOn');
		if (bornOn && bornOn > localToday()) {
			return fail(400, { message: 'A birth date cannot be in the future.' });
		}
		const bloodType = textField(form, 'bloodType', 3);
		await saveProfile(personId, {
			sex: textField(form, 'sex') ? enumField(form, 'sex', 'health_profile.sex', 'female') : null,
			bornOn,
			bloodType: (BLOOD_TYPES as readonly string[]).includes(bloodType) ? bloodType : '',
			allergies: textField(form, 'allergies'),
			notes: textField(form, 'notes')
		});
		return { saved: true };
	}
};
