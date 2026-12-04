// SPDX-License-Identifier: AGPL-3.0-or-later
import { fail, redirect } from '@sveltejs/kit';
import { localToday } from '$lib/dates';
import { runCpuQueue } from '$lib/server/jobs';
import { MAX_UPLOAD_BYTES } from '$lib/server/import/safety';
import {
	advanceReading,
	analyteSummaries,
	createManualReport,
	healthPatterns,
	listReports,
	loadRegistry,
	postedPerson,
	uploadReport,
	type SeriesPoint
} from '$lib/server/health';
import { CATEGORY_ORDER } from '$lib/health/analytes';
import type { Actions, PageServerLoad } from './$types';

/** What a lab report can arrive as: its PDF, or a photograph or scan of the paper. */
const REPORT_EXTENSIONS = new Set([
	'.pdf',
	'.png',
	'.jpg',
	'.jpeg',
	'.webp',
	'.heic',
	'.heif',
	'.tif',
	'.tiff'
]);

export const load: PageServerLoad = async ({ parent }) => {
	const { healthPerson } = await parent();
	await advanceReading(healthPerson.id);
	const [reports, summaries, registry, patterns] = await Promise.all([
		listReports(healthPerson.id),
		analyteSummaries(healthPerson.id),
		loadRegistry(),
		healthPatterns(healthPerson.id)
	]);

	const order = [...registry.keys()];
	const analytes = summaries
		.map((summary) => {
			const analyte = registry.get(summary.key);
			return {
				key: summary.key,
				name: analyte?.names.en ?? summary.key,
				category: analyte?.category ?? 'other',
				unit: analyte?.canonicalUnit ?? '',
				decimals: analyte?.decimals ?? 2,
				count: summary.count,
				latest: summary.latest,
				previous: summary.previous?.value ?? null,
				recent: summary.recent
			};
		})
		.sort(
			(a, b) =>
				CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) ||
				order.indexOf(a.key) - order.indexOf(b.key)
		);

	// Worked out from the readings above, never typed or read: a panel of their own, last.
	const calculated = patterns.derived.map((d) => {
		const { low, high, value } = d.latest;
		const flag: SeriesPoint['flag'] =
			high !== null && value > high
				? 'high'
				: low !== null && value < low
					? 'low'
					: low !== null || high !== null
						? 'normal'
						: null;
		return {
			key: d.key,
			name: d.name,
			category: 'calculated' as const,
			unit: d.unit,
			decimals: d.decimals,
			count: d.recent.length,
			latest: {
				reportId: '',
				collectedOn: d.latest.on,
				value,
				comparator: null,
				low,
				high,
				rangeSource: low !== null || high !== null ? ('typical' as const) : null,
				flag,
				labName: 'calculated'
			} satisfies SeriesPoint,
			previous: d.previous?.value ?? null,
			recent: d.recent
		};
	});

	return { reports, analytes: [...analytes, ...calculated] };
};

export const actions: Actions = {
	upload: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		if (!personId) return fail(400, { message: 'That person is not in the household.' });
		const files = form.getAll('reports').filter((f): f is File => f instanceof File && f.size > 0);
		if (files.length === 0) return fail(400, { message: 'Choose a report to upload.' });

		const problems: string[] = [];
		const added: string[] = [];
		for (const file of files) {
			const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
			if (!REPORT_EXTENSIONS.has(ext)) {
				problems.push(`${file.name}: a PDF or a photograph of the report, please.`);
				continue;
			}
			if (file.size > MAX_UPLOAD_BYTES) {
				problems.push(`${file.name} is larger than the upload limit.`);
				continue;
			}
			const outcome = await uploadReport({
				personId,
				bytes: new Uint8Array(await file.arrayBuffer()),
				fileName: file.name,
				today: localToday()
			});
			if (outcome.ok) added.push(outcome.reportId);
			else problems.push(`${file.name}: ${outcome.message}`);
		}
		// A scan waits for OCR, which runs on the CPU queue after the response.
		void runCpuQueue().catch(() => undefined);

		if (problems.length > 0) return fail(400, { message: problems.join(' ') });
		// One report goes straight to its review; several land on the list.
		if (added.length === 1) redirect(303, `/health/labs/${added[0]}`);
		return { uploaded: added.length };
	},

	manual: async ({ request }) => {
		const form = await request.formData();
		const personId = await postedPerson(form.get('personId'));
		if (!personId) return fail(400, { message: 'That person is not in the household.' });
		const id = await createManualReport({ personId, collectedOn: localToday(), labName: '' });
		redirect(303, `/health/labs/${id}`);
	}
};
