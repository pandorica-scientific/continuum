// SPDX-License-Identifier: AGPL-3.0-or-later
import { error, fail, redirect } from '@sveltejs/kit';
import { asRowId, NO_SUCH_ROW } from '#lib/ids.ts';
import { localToday } from '#lib/dates.ts';
import { runCpuQueue } from '#lib/server/jobs/index.ts';
import {
	confirmReport,
	createCustomAnalyte,
	deleteReport,
	listCustomAnalytes,
	loadProfile,
	loadReport,
	rangeSubjectOn,
	readReport,
	reopenReport,
	rereadReport,
	saveReview,
	textField,
	type RowEdit
} from '#lib/server/health/index.ts';
import { ANALYTE_CATEGORIES } from '#lib/health/catalogue.ts';
import { parseUnit } from '#lib/health/units.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const id = asRowId(params.id);
	let report = await loadReport(id);
	if (!report) error(404, 'No such report');
	if (report.status === 'reading') {
		await readReport(id);
		report = (await loadReport(id))!;
	}
	const [customs, profile] = await Promise.all([
		listCustomAnalytes(),
		loadProfile(report.personId)
	]);
	return {
		report,
		customs,
		subject: rangeSubjectOn(profile, report.collectedOn ?? localToday()),
		hasSex: Boolean(profile?.sex)
	};
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The review form's JSON, checked field by field: nothing the browser says is trusted as typed. */
function readPayload(raw: FormDataEntryValue | null) {
	let parsed: unknown;
	try {
		parsed = JSON.parse(String(raw ?? ''));
	} catch {
		return null;
	}
	if (!parsed || typeof parsed !== 'object') return null;
	const body = parsed as Record<string, unknown>;
	const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
	const rows: RowEdit[] = Array.isArray(body.rows)
		? body.rows.slice(0, 400).map((value) => {
				const row = (value ?? {}) as Record<string, unknown>;
				const id = asRowId(row.id);
				return {
					id: id === NO_SUCH_ROW ? null : id,
					included: row.included === true,
					analyteKey: str(row.analyteKey, 64) || null,
					rawName: str(row.rawName),
					value: str(row.value, 40),
					unit: str(row.unit, 40),
					range: str(row.range, 80)
				};
			})
		: [];
	const removed = Array.isArray(body.removed)
		? body.removed.map(asRowId).filter((id) => id !== NO_SUCH_ROW)
		: [];
	const collectedOn = str(body.collectedOn, 10);
	return {
		collectedOn: ISO_DATE.test(collectedOn) ? collectedOn : null,
		labName: str(body.labName),
		note: str(body.note, 2000),
		rows,
		removed
	};
}

async function save(id: string, form: FormData) {
	const report = await loadReport(id);
	if (!report) return { ok: false as const, message: 'That report is not there.' };
	if (report.status === 'confirmed') {
		return { ok: false as const, message: 'Reopen the report to change it.' };
	}
	const payload = readPayload(form.get('payload'));
	if (!payload)
		return { ok: false as const, message: 'The form could not be read. Reload and try again.' };
	if (payload.collectedOn && payload.collectedOn > localToday()) {
		return { ok: false as const, message: 'The sample cannot have been taken in the future.' };
	}
	await saveReview(id, { personId: report.personId, ...payload });
	return { ok: true as const };
}

export const actions: Actions = {
	save: async ({ params, request }) => {
		const saved = await save(asRowId(params.id), await request.formData());
		if (!saved.ok) return fail(400, { message: saved.message });
		return { saved: true };
	},

	confirm: async ({ params, request }) => {
		const id = asRowId(params.id);
		const saved = await save(id, await request.formData());
		if (!saved.ok) return fail(400, { message: saved.message });
		const confirmed = await confirmReport(id);
		if (!confirmed.ok) return fail(400, { message: confirmed.message });
		redirect(303, '/health/labs');
	},

	reopen: async ({ params }) => {
		await reopenReport(asRowId(params.id));
		return { reopened: true };
	},

	reread: async ({ params }) => {
		const status = await rereadReport(asRowId(params.id));
		if (status === null)
			return fail(400, { message: 'Only a report not yet confirmed can be read again.' });
		void runCpuQueue().catch(() => undefined);
		return { reread: true };
	},

	remove: async ({ params }) => {
		await deleteReport(asRowId(params.id));
		redirect(303, '/health/labs');
	},

	newAnalyte: async ({ request }) => {
		const form = await request.formData();
		const name = textField(form, 'name', 80);
		const unit = textField(form, 'unit', 30);
		const category = textField(form, 'category', 30);
		if (!name) return fail(400, { on: 'analyte', message: 'A test needs a name.' });
		if (!unit) {
			return fail(400, { on: 'analyte', message: 'Say which unit to keep it in, e.g. µmol/l.' });
		}
		if (!parseUnit(unit)) {
			return fail(400, {
				on: 'analyte',
				message: `“${unit}” is not a unit this can convert. Try a form like mmol/l, µg/l, U/l, AU/ml or %.`
			});
		}
		const key = await createCustomAnalyte({
			name,
			canonicalUnit: unit,
			category: category in ANALYTE_CATEGORIES ? category : 'other',
			decimals: Number.isFinite(Number(form.get('decimals'))) ? Number(form.get('decimals')) : 1
		});
		return { on: 'analyte', created: key, rowIndex: Number(form.get('rowIndex')) };
	}
};
