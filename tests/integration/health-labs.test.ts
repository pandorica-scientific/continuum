// SPDX-License-Identifier: AGPL-3.0-or-later
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { and, eq } from 'drizzle-orm';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import {
	documentLink,
	documentText,
	documentTextChunk,
	labAlias,
	labReport,
	labResult
} from '#lib/server/db/schema/index.ts';
import {
	analyteSeries,
	analyteSummaries,
	confirmReport,
	createManualReport,
	loadReport,
	listMedications,
	listStudies,
	loadCondition,
	measuredTests,
	readReport,
	saveCondition,
	saveMedication,
	saveStudy,
	setConditionStudies,
	setConditionTests,
	wordReadings,
	saveProfile,
	saveReview,
	uploadReport,
	type RowEdit
} from '#lib/server/health/index.ts';
import { catalogueAnalyte } from '#lib/health/catalogue.ts';
import { typicalRange } from '#lib/health/ranges.ts';
import { ALL_MIGRATIONS, startPostgres, type Harness, type TestDb } from './harness';
import { makeDocument, makePerson } from './fixtures';

/**
 * A lab report from paper to chart, against a real database: the text layer of
 * a PDF read straight away, a scan read off what the OCR job left behind, the
 * review form's edits recomputed on the server, and a confirmed report teaching
 * the next one from the same lab.
 */
let harness: Harness;
let testDb: TestDb;
let previousUrl: string | undefined;
let previousUploadDir: string | undefined;
let personId: string;

beforeAll(async () => {
	previousUrl = process.env.DATABASE_URL;
	previousUploadDir = process.env.UPLOAD_DIR;
	harness = await startPostgres('health-labs', { max: 1 });
	process.env.DATABASE_URL = harness.url;
	process.env.UPLOAD_DIR = resolve('scratch-workspace/health-labs-uploads');
	await harness.applyMigrations(ALL_MIGRATIONS);
	testDb = harness.db;
}, 180_000);

afterAll(async () => {
	await harness?.stop();
	if (previousUrl === undefined) delete process.env.DATABASE_URL;
	else process.env.DATABASE_URL = previousUrl;
	if (previousUploadDir === undefined) delete process.env.UPLOAD_DIR;
	else process.env.UPLOAD_DIR = previousUploadDir;
});

beforeEach(async () => {
	await harness.sql`truncate lab_report, lab_alias, lab_analyte, document, person cascade`;
	personId = (await makePerson(testDb, { name: 'Jan Novák', birthYear: 1985 })).id;
	await saveProfile(
		personId,
		{ sex: 'male', bornOn: '1985-06-14', bloodType: '', allergies: '', notes: '' },
		testDb
	);
});

/** A one-page PDF with a real text layer, laid out in columns like a lab's. */
async function reportPdf(rows: string[][], header: string[]): Promise<Uint8Array> {
	const pdf = await PDFDocument.create();
	const page = pdf.addPage([595, 842]);
	const font = await pdf.embedFont(StandardFonts.Helvetica);
	let y = 800;
	for (const line of header) {
		page.drawText(line, { x: 40, y, size: 10, font });
		y -= 16;
	}
	const columns = [40, 220, 300, 380];
	for (const row of rows) {
		row.forEach((cell, i) => page.drawText(cell, { x: columns[i], y, size: 10, font }));
		y -= 16;
	}
	return pdf.save();
}

const GERMAN_HEADER = [
	'Labor Dr. Muster',
	'Patient: Jan Novak   Geb.-Datum: 14.06.1985',
	'Entnahmedatum: 02.09.2025',
	'Untersuchung'
];
const GERMAN_ROWS = [
	['Glucose', '110', 'mg/dl', '70 - 100'],
	['Kreatinin', '1,02', 'mg/dl', '0,70 - 1,20'],
	['Hämoglobin', '15,1', 'g/dl', '13,5 - 17,5'],
	['GPT (ALT)', '41', 'U/l', '< 50'],
	['TSH basal', '1,9', 'mU/l', '0,27 - 4,20']
];

const CZECH_SCAN = `Laboratoř klinické biochemie
Datum odběru: 12.03.2025 07:45
B-Hemoglobin	151	g/l	135 - 175
S-Glukóza	5,9	↑	mmol/l	3,90 - 5,60
S-Kreatinin	91	µmol/l	64 - 104
S-Glc. nalačno	6,1	mmol/l	3,90 - 5,60
U-Glukóza	negativní`;

/** A scanned report whose OCR has finished: a document and what it says. */
async function scannedReport(text: string): Promise<string> {
	const doc = await makeDocument(testDb, {
		name: 'Scan',
		shelfKey: 'health',
		storedName: 'missing-scan.jpg',
		ext: 'JPG'
	});
	await testDb.insert(documentText).values({
		documentId: doc.id,
		engine: 'tesseract',
		engineVersion: 'test',
		languages: 'ces',
		meanConfidence: 0.91
	});
	await testDb
		.insert(documentTextChunk)
		.values({ documentId: doc.id, ordinal: 0, pageNo: 1, source: 'ocr', text });
	const [report] = await testDb
		.insert(labReport)
		.values({ id: crypto.randomUUID(), personId, documentId: doc.id, status: 'reading' })
		.returning({ id: labReport.id });
	return report.id;
}

function edits(rows: Awaited<ReturnType<typeof loadReport>>): RowEdit[] {
	return rows!.rows.map((row) => ({
		id: row.id,
		included: row.included,
		analyteKey: row.analyteKey,
		rawName: row.rawName,
		value: row.rawValue,
		unit: row.unit ?? '',
		range: row.rawRange ?? ''
	}));
}

describe('a text-layer PDF', () => {
	it('is read on upload, converted to canonical units, and filed against the person', async () => {
		const bytes = await reportPdf(GERMAN_ROWS, GERMAN_HEADER);
		const outcome = await uploadReport(
			{ personId, bytes, fileName: 'befund.pdf', today: '2025-09-03' },
			testDb
		);
		expect(outcome).toMatchObject({ ok: true, status: 'draft', duplicate: false });
		if (!outcome.ok) return;

		const report = await loadReport(outcome.reportId, testDb);
		expect(report?.source).toBe('text_layer');
		expect(report?.collectedOn).toBe('2025-09-02');
		const byKey = new Map(report!.rows.map((row) => [row.analyteKey, row]));
		expect([...byKey.keys()]).toEqual(['glucose', 'creatinine', 'hgb', 'alt', 'tsh']);

		// 110 mg/dl glucose is 6.1 mmol/l, flagged high against the printed range.
		expect(byKey.get('glucose')?.canonicalValue).toBeCloseTo(6.105, 2);
		expect(byKey.get('glucose')?.flag).toBe('high');
		expect(byKey.get('creatinine')?.canonicalValue).toBeCloseTo(90.2, 0);
		expect(byKey.get('hgb')?.canonicalValue).toBeCloseTo(151, 5);
		expect(byKey.get('alt')?.canonicalHigh).toBe(50);

		const links = await testDb
			.select()
			.from(documentLink)
			.where(eq(documentLink.documentId, report!.document!.id));
		expect(links.map((link) => link.targetId)).toEqual([personId]);
	});

	it('is not filed twice when uploaded twice', async () => {
		const bytes = await reportPdf(GERMAN_ROWS, GERMAN_HEADER);
		const first = await uploadReport(
			{ personId, bytes, fileName: 'a.pdf', today: '2025-09-03' },
			testDb
		);
		const second = await uploadReport(
			{ personId, bytes, fileName: 'b.pdf', today: '2025-09-03' },
			testDb
		);
		expect(second).toMatchObject({ ok: true, duplicate: true });
		expect(first.ok && second.ok && first.reportId === second.reportId).toBe(true);
	});
});

describe('a scan', () => {
	it('waits for OCR, then reads what it left — and files urine as urine, not blood', async () => {
		const id = await scannedReport(CZECH_SCAN);
		expect(await readReport(id, testDb)).toBe('draft');
		const report = await loadReport(id, testDb);
		expect(report?.source).toBe('ocr');
		expect(report?.confidence).toBeCloseTo(0.91, 5);
		const urine = report!.rows.find((row) => row.rawName === 'U-Glukóza');
		expect(urine?.analyteKey).toBe('urine_glucose');
		expect(report!.rows.find((row) => row.rawName === 'S-Glukóza')?.analyteKey).toBe('glucose');
	});

	it('files its rows once when two loads read it at the same time', async () => {
		const id = await scannedReport(CZECH_SCAN);
		const [a, b] = await Promise.all([readReport(id, testDb), readReport(id, testDb)]);
		expect([a, b]).toEqual(['draft', 'draft']);
		const single = await scannedReport(CZECH_SCAN.replace('12.03.2025', '13.03.2025'));
		await readReport(single, testDb);
		const rows = await testDb.select().from(labResult).where(eq(labResult.reportId, id));
		const once = await testDb.select().from(labResult).where(eq(labResult.reportId, single));
		expect(rows.length).toBe(once.length);
	});

	it('fails at once when the file is one nothing here can read', async () => {
		const doc = await makeDocument(testDb, { shelfKey: 'health', storedName: 'x.tif', ext: 'TIF' });
		const [report] = await testDb
			.insert(labReport)
			.values({ id: crypto.randomUUID(), personId, documentId: doc.id, status: 'reading' })
			.returning({ id: labReport.id });
		expect(await readReport(report.id, testDb)).toBe('failed');
	});

	it('stays reading while nothing has been read, and fails once the job gave up', async () => {
		const doc = await makeDocument(testDb, { shelfKey: 'health', storedName: 'x.jpg', ext: 'JPG' });
		const [report] = await testDb
			.insert(labReport)
			.values({ id: crypto.randomUUID(), personId, documentId: doc.id, status: 'reading' })
			.returning({ id: labReport.id });
		expect(await readReport(report.id, testDb)).toBe('reading');
		await harness.sql`insert into job (id, kind, subject_id, state) values ('j1', 'extract_text', ${doc.id}, 'failed')`;
		expect(await readReport(report.id, testDb)).toBe('failed');
	});
});

describe('review and confirm', () => {
	it('recomputes what the form posts, refuses a report without a date, and teaches the lab', async () => {
		const id = await scannedReport(CZECH_SCAN);
		await readReport(id, testDb);
		let report = await loadReport(id, testDb);

		// The person says "Glc. nalačno" is glucose, and fixes a misread value.
		const rows = edits(report).map((row) => {
			if (row.rawName === 'S-Glc. nalačno') return { ...row, analyteKey: 'glucose' };
			if (row.rawName === 'S-Kreatinin') return { ...row, value: '95' };
			return row;
		});
		await saveReview(
			id,
			{ personId, collectedOn: null, labName: report!.labName, note: '', rows, removed: [] },
			testDb
		);
		expect(await confirmReport(id, testDb)).toMatchObject({ ok: false });

		await saveReview(
			id,
			{
				personId,
				collectedOn: '2025-03-12',
				labName: report!.labName,
				note: '',
				rows,
				removed: []
			},
			testDb
		);
		report = await loadReport(id, testDb);
		expect(report!.rows.find((row) => row.rawName === 'S-Kreatinin')?.canonicalValue).toBe(95);

		const confirmed = await confirmReport(id, testDb);
		expect(confirmed).toMatchObject({ ok: true });
		const aliases = await testDb.select().from(labAlias);
		expect(aliases.map((alias) => alias.analyteKey)).toContain('glucose');
		expect(new Set(aliases.map((alias) => alias.labKey))).toEqual(
			new Set(['', 'laborator klinicke biochemie'])
		);

		// The same lab's next report matches the wording by itself.
		const next = await scannedReport(CZECH_SCAN.replace('12.03.2025', '10.06.2025'));
		await readReport(next, testDb);
		const nextRow = (await loadReport(next, testDb))!.rows.find(
			(row) => row.rawName === 'S-Glc. nalačno'
		);
		expect(nextRow).toMatchObject({ analyteKey: 'glucose', matchedBy: 'learned' });
	});

	it('charts only confirmed, included values, oldest first, in canonical units', async () => {
		const pdf = await uploadReport(
			{
				personId,
				bytes: await reportPdf(GERMAN_ROWS, GERMAN_HEADER),
				fileName: 'befund.pdf',
				today: '2025-09-03'
			},
			testDb
		);
		const scan = await scannedReport(CZECH_SCAN);
		await readReport(scan, testDb);
		expect(await analyteSeries(personId, 'glucose', testDb)).toEqual([]);

		await confirmReport(scan, testDb);
		if (pdf.ok) await confirmReport(pdf.reportId, testDb);

		const series = await analyteSeries(personId, 'glucose', testDb);
		expect(series.map((point) => point.collectedOn)).toEqual(['2025-03-12', '2025-09-02']);
		expect(series[0].value).toBeCloseTo(5.9, 5);
		expect(series[1].value).toBeCloseTo(6.105, 2);

		// Untick one row and that value leaves the chart; the report's other rows stay.
		const creatinineBefore = (await analyteSeries(personId, 'creatinine', testDb)).length;
		expect(creatinineBefore).toBeGreaterThan(0);
		await testDb
			.update(labResult)
			.set({ included: false })
			.where(and(eq(labResult.reportId, scan), eq(labResult.analyteKey, 'glucose')));
		expect((await analyteSeries(personId, 'glucose', testDb)).length).toBe(1);
		expect((await analyteSeries(personId, 'creatinine', testDb)).length).toBe(creatinineBefore);

		const summaries = await analyteSummaries(personId, testDb);
		const glucose = summaries.find((summary) => summary.key === 'glucose');
		expect(glucose?.latest.flag).toBe('high');
	});

	it('takes a report typed in by hand', async () => {
		const id = await createManualReport(
			{ personId, collectedOn: '2025-01-05', labName: 'GP' },
			testDb
		);
		await saveReview(
			id,
			{
				personId,
				collectedOn: '2025-01-05',
				labName: 'GP',
				note: '',
				removed: [],
				rows: [
					{
						id: null,
						included: true,
						analyteKey: 'hba1c',
						rawName: '',
						value: '6,1',
						unit: '%',
						range: '4 - 6'
					}
				]
			},
			testDb
		);
		expect(await confirmReport(id, testDb)).toMatchObject({ ok: true, taught: 0 });
		const [point] = await analyteSeries(personId, 'hba1c', testDb);
		// 6.1 % DCCT is 43 mmol/mol IFCC.
		expect(point.value).toBeCloseTo(43.2, 0);
	});

	it('holds a value whose report printed no range against the typical one for that day', async () => {
		const id = await createManualReport(
			{ personId, collectedOn: '2025-02-10', labName: 'GP' },
			testDb
		);
		await saveReview(
			id,
			{
				personId,
				collectedOn: '2025-02-10',
				labName: 'GP',
				note: '',
				removed: [],
				rows: [
					{
						id: null,
						included: true,
						analyteKey: 'ft3',
						rawName: '',
						value: '9.5',
						unit: 'pmol/l',
						range: ''
					}
				]
			},
			testDb
		);
		expect(await confirmReport(id, testDb)).toMatchObject({ ok: true });
		const [point] = await analyteSeries(personId, 'ft3', testDb);
		// The profile is a man born 1985-06-14: 39 on the sample date.
		const typical = typicalRange(catalogueAnalyte('ft3')!.ranges, { sex: 'male', age: 39.66 })!;
		expect(point).toMatchObject({
			rangeSource: 'typical',
			low: typical.low,
			high: typical.high,
			flag: 'high'
		});
		const summary = (await analyteSummaries(personId, testDb)).find((s) => s.key === 'ft3');
		expect(summary?.latest.rangeSource).toBe('typical');
	});
});

const conditionInput = (name: string) => ({
	name,
	code: '',
	status: 'chronic' as const,
	onsetOn: null,
	resolvedOn: null,
	notes: ''
});
const medicineInput = (conditionId: string | null) => ({
	name: 'Euthyrox',
	strength: '50 µg',
	dose: '',
	asNeeded: false,
	reason: '',
	conditionId,
	prescriber: '',
	startedOn: null,
	stoppedOn: null,
	notes: ''
});

describe('records', () => {
	it('links a medicine only to a condition of the same person', async () => {
		const other = await makePerson(testDb, { name: 'Someone else' });
		const theirs = await saveCondition(other.id, null, conditionInput('Asthma'), testDb);
		const mine = await saveCondition(personId, null, conditionInput('Hashimoto'), testDb);
		const crossed = await saveMedication(personId, null, medicineInput(theirs), testDb);
		const own = await saveMedication(personId, null, medicineInput(mine), testDb);
		const meds = await listMedications(personId, testDb);
		expect(meds.find((m) => m.id === crossed)?.conditionId).toBeNull();
		expect(meds.find((m) => m.id === own)?.conditionId).toBe(mine);
		// An id that is nobody's links to nothing rather than failing the save.
		const stale = await saveMedication(personId, null, medicineInput(crypto.randomUUID()), testDb);
		expect(
			(await listMedications(personId, testDb)).find((m) => m.id === stale)?.conditionId
		).toBeNull();
	});

	it('follows the tests chosen for a condition, and lists the results printed as words', async () => {
		const id = await createManualReport(
			{ personId, collectedOn: '2026-08-21', labName: 'GP' },
			testDb
		);
		const row = (analyteKey: string, value: string, unit: string, range: string): RowEdit => ({
			id: null,
			included: true,
			analyteKey,
			rawName: '',
			value,
			unit,
			range
		});
		await saveReview(
			id,
			{
				personId,
				collectedOn: '2026-08-21',
				labName: 'GP',
				note: '',
				removed: [],
				rows: [row('crp', '12', 'mg/L', '0 - 5'), row('chlamydia_pneumoniae_igm', 'negat.', '', '')]
			},
			testDb
		);
		expect(await confirmReport(id, testDb)).toMatchObject({ ok: true });

		const condition = await saveCondition(personId, null, conditionInput('Pneumonia'), testDb);
		const chosen = ['crp', 'no_such_test', 'crp', 'chlamydia_pneumoniae_igm'];
		expect(await setConditionTests(personId, condition, chosen, testDb)).toBe(true);
		expect((await loadCondition(personId, condition, testDb))?.analyteKeys).toEqual([
			'crp',
			'chlamydia_pneumoniae_igm'
		]);
		// Somebody else's condition is not this person's to change.
		const other = await makePerson(testDb, { name: 'Someone else' });
		expect(await setConditionTests(other.id, condition, ['crp'], testDb)).toBe(false);
		expect(await loadCondition(other.id, condition, testDb)).toBeNull();

		const measured = await measuredTests(personId, testDb);
		expect(measured.map((m) => m.key).sort()).toEqual(['chlamydia_pneumoniae_igm', 'crp']);
		expect(measured.every((m) => m.count === 1 && m.lastOn === '2026-08-21')).toBe(true);

		const words = await wordReadings(personId, chosen, testDb);
		expect(words.get('crp')).toBeUndefined();
		expect(words.get('chlamydia_pneumoniae_igm')).toMatchObject([
			{ collectedOn: '2026-08-21', text: 'negat.' }
		]);
	});

	it('links imaging to a condition from its page, moving it from another', async () => {
		const study = (title: string, conditionId: string | null) =>
			saveStudy(
				personId,
				null,
				{
					takenOn: '2026-08-21',
					modality: 'xray',
					bodyPart: 'chest',
					title,
					findings: '',
					visitId: null,
					conditionId
				},
				testDb
			);
		const pneumonia = await saveCondition(personId, null, conditionInput('Pneumonia'), testDb);
		const asthma = await saveCondition(personId, null, conditionInput('Asthma'), testDb);
		const before = await study('Chest, before', pneumonia);
		const after = await study('Chest, after', null);
		const theirs = await study('Chest, asthma', asthma);
		const other = await makePerson(testDb, { name: 'Someone else' });
		const strangers = await saveStudy(
			other.id,
			null,
			{
				takenOn: null,
				modality: 'xray',
				bodyPart: '',
				title: 'Not ours',
				findings: '',
				visitId: null,
				conditionId: null
			},
			testDb
		);

		expect(await setConditionStudies(personId, pneumonia, [after, theirs, strangers], testDb)).toBe(
			true
		);
		const linked = new Map((await listStudies(personId, testDb)).map((s) => [s.id, s.conditionId]));
		expect(linked.get(before)).toBeNull();
		expect(linked.get(after)).toBe(pneumonia);
		expect(linked.get(theirs)).toBe(pneumonia);
		expect((await listStudies(other.id, testDb))[0].conditionId).toBeNull();

		expect(await setConditionStudies(other.id, pneumonia, [strangers], testDb)).toBe(false);
		expect(await setConditionStudies(personId, pneumonia, [], testDb)).toBe(true);
		expect((await listStudies(personId, testDb)).every((s) => s.conditionId === null)).toBe(true);
	});
});
