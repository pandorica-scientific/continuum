// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Lab reports: in as paper, read into rows, checked by a person, charted.
 *
 * The order matters and is enforced by `status`. A report is `reading` while
 * the OCR job has not finished, `draft` once rows exist that nobody has looked
 * at, and `confirmed` once somebody has. Only confirmed rows reach a chart or
 * the Overview — the reader is good, and it is still a reader, and a value
 * nobody checked is the one that ends up wrong on a graph a doctor is shown.
 *
 * Confirming is also when the household teaches: every row whose test the
 * person chose differently from what the matcher would have chosen becomes a
 * learned wording, so the same lab's next report matches itself.
 */
import { MATCH_NOTES, matchNotesFor } from '#lib/health/view.ts';
import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { db, type Db, type Queryable } from '#lib/server/db/index.ts';
import {
	document,
	documentText,
	documentTextChunk,
	job,
	labReport,
	labResult,
	medication,
	person
} from '#lib/server/db/schema/index.ts';
import { insertDocumentAggregate } from '#lib/server/documents/mutations.ts';
import { enqueueExtraction } from '#lib/server/documents/extract/queue.ts';
import { isExtractable } from '#lib/server/documents/extract/index.ts';
import { systemShelfId } from '#lib/server/documents/shelves.ts';
import { SYSTEM_SHELF_KEYS } from '#lib/documents/shelves.ts';
import { hashBytes, readUpload, removeUpload, saveUploadBytes } from '#lib/server/system/files.ts';
import { extractPdfLines } from '#lib/server/import/pdftext.ts';
import {
	joinCells,
	linesOf,
	parseRange,
	parseReport,
	readValue,
	type ParsedRow,
	type ReportLine
} from '#lib/health/parse.ts';
import { buildIndex, learnedKey, matchName, type NameIndex } from '#lib/health/names.ts';
import { flagAgainst, resolveRow } from '#lib/health/canonical.ts';
import type { HealthAnalyte } from '#lib/health/analytes.ts';
import { typicalRange, type RangeSubject } from '#lib/health/ranges.ts';
import type { EnumValue } from '#lib/enums.ts';
import { labKey, learnedAliases, loadRegistry, teachAlias } from './analytes';
import { loadProfile, rangeSubjectOn, type HealthProfile } from './profile';

type Status = EnumValue<'lab_report.status'>;

/** A text layer with fewer letters than this is a scan with a stray caption. */
const TEXT_LAYER_MIN_LETTERS = 80;

/** How long a report may wait for OCR before it is called unreadable. */
const READING_PATIENCE_MS = 20 * 60 * 1000;

// ---- Reading ----

/** The text layer, as lines, or null when the PDF has none worth reading. */
async function textLayerLines(bytes: Uint8Array): Promise<ReportLine[] | null> {
	let pdfLines;
	try {
		pdfLines = await extractPdfLines(bytes);
	} catch {
		return null;
	}
	const lines = pdfLines.map((line) => ({
		text: joinCells(line.cells, line.xs, line.xEnds),
		page: line.page
	}));
	const letters = lines.reduce((sum, line) => sum + line.text.replace(/[^\p{L}]/gu, '').length, 0);
	return letters >= TEXT_LAYER_MIN_LETTERS ? lines : null;
}

/** What the extraction job read, as lines, or null if it has not finished. */
async function extractedLines(
	documentId: string,
	handle: Queryable
): Promise<{ lines: ReportLine[]; confidence: number | null } | null> {
	const [text] = await handle
		.select({ meanConfidence: documentText.meanConfidence })
		.from(documentText)
		.where(eq(documentText.documentId, documentId))
		.limit(1);
	if (!text) return null;
	const chunks = await handle
		.select({ text: documentTextChunk.text, pageNo: documentTextChunk.pageNo })
		.from(documentTextChunk)
		.where(eq(documentTextChunk.documentId, documentId))
		.orderBy(asc(documentTextChunk.ordinal));
	return {
		lines: chunks.flatMap((chunk) => linesOf(chunk.text, chunk.pageNo)),
		confidence: text.meanConfidence
	};
}

interface DerivationContext {
	registry: Map<string, HealthAnalyte>;
	index: NameIndex;
	learned: ReadonlyMap<string, string>;
	subject: RangeSubject;
}

async function derivationContext(
	personId: string,
	labName: string,
	collectedOn: string | null,
	handle: Queryable
): Promise<DerivationContext> {
	const [registry, learned, profile] = await Promise.all([
		loadRegistry(handle),
		learnedAliases(labName, handle),
		loadProfile(personId, handle)
	]);
	return {
		registry,
		index: buildIndex([...registry.values()]),
		learned,
		subject: rangeSubjectOn(profile, collectedOn)
	};
}

/** One parsed row, matched and resolved, as the columns it is stored in. */
function rowValues(row: ParsedRow, sort: number, context: DerivationContext) {
	const match = matchName(row.rawName, context.index, {
		unit: row.rawUnit,
		learned: context.learned,
		word: row.value === null && row.valueText !== null
	});
	const analyte = match ? (context.registry.get(match.key) ?? null) : null;
	const resolved = resolveRow(
		{
			value: row.value,
			comparator: row.comparator,
			valueText: row.valueText,
			unit: row.rawUnit,
			rangeLow: row.rangeLow,
			rangeHigh: row.rangeHigh,
			printedFlag: row.printedFlag
		},
		analyte,
		context.subject
	);
	const warnings = [...resolved.warnings];
	if (match?.ambiguous) warnings.unshift(MATCH_NOTES.ambiguous);
	if (match?.by === 'fuzzy') warnings.unshift(`Read as ${analyte?.names.en} from a near spelling.`);
	if (row.extraValues > 0) warnings.push(MATCH_NOTES.several);
	return {
		id: uuidv7(),
		sort,
		page: row.page,
		line: row.line,
		rawName: row.rawName,
		rawValue: row.rawValue,
		rawUnit: row.rawUnit,
		rawRange: row.rawRange,
		analyteKey: analyte?.key ?? null,
		matchedBy: match?.by ?? null,
		value: row.value,
		comparator: row.comparator,
		valueText: row.valueText,
		unit: row.rawUnit,
		rangeLow: row.rangeLow,
		rangeHigh: row.rangeHigh,
		canonicalValue: resolved.canonicalValue,
		canonicalLow: resolved.canonicalLow,
		canonicalHigh: resolved.canonicalHigh,
		flag: resolved.flag,
		warnings,
		// A line that is probably not a result is kept, unticked: the review
		// form shows it in case it was, and it is never charted unless ticked.
		included: analyte !== null || row.hasEvidence
	};
}

/**
 * Read a report's file into draft rows, if it can be read yet.
 *
 * Returns what the report is now. Safe to call repeatedly: a report already
 * past `reading` is left alone, so the Labs screen can call this on every
 * load for whatever is still waiting on OCR.
 */
export async function readReport(reportId: string, handle: Queryable = db): Promise<Status | null> {
	const [report] = await handle
		.select({
			id: labReport.id,
			status: labReport.status,
			personId: labReport.personId,
			documentId: labReport.documentId,
			collectedOn: labReport.collectedOn,
			labName: labReport.labName,
			createdAt: labReport.createdAt,
			storedName: document.storedName,
			ext: document.ext
		})
		.from(labReport)
		.leftJoin(document, eq(document.id, labReport.documentId))
		.where(eq(labReport.id, reportId))
		.limit(1);
	if (!report) return null;
	if (report.status !== 'reading') return report.status;
	// No file, or one nothing here can read: no text is ever coming, so say so
	// now rather than after the patience runs out.
	const ext = (report.ext ?? '').toLowerCase().replace(/^\./, '');
	if (!report.documentId || !report.storedName || !isExtractable(ext)) {
		await handle.update(labReport).set({ status: 'failed' }).where(eq(labReport.id, reportId));
		return 'failed';
	}

	let lines: ReportLine[] | null = null;
	let source: EnumValue<'lab_report.source'> = 'text_layer';
	let confidence: number | null = null;

	if (ext === 'pdf') {
		const bytes = await readUpload(report.storedName);
		if (bytes) lines = await textLayerLines(bytes);
	}
	if (!lines) {
		const extracted = await extractedLines(report.documentId, handle);
		if (extracted) {
			lines = extracted.lines;
			confidence = extracted.confidence;
			source = 'ocr';
		}
	}

	if (!lines) {
		// Still waiting, unless the job gave up or nothing is coming.
		const pending = await handle
			.select({ state: job.state })
			.from(job)
			.where(and(eq(job.kind, 'extract_text'), eq(job.subjectId, report.documentId)));
		const waiting = pending.some((row) => row.state === 'queued' || row.state === 'running');
		const tooLong = Date.now() - report.createdAt.getTime() > READING_PATIENCE_MS;
		if (!waiting && (pending.length > 0 || tooLong)) {
			await handle.update(labReport).set({ status: 'failed' }).where(eq(labReport.id, reportId));
			return 'failed';
		}
		return 'reading';
	}

	const parsed = parseReport(lines);
	const collectedOn = report.collectedOn ?? parsed.collectedOn;
	const labName = report.labName || parsed.labName || '';
	const context = await derivationContext(report.personId, labName, collectedOn, handle);
	const rows = parsed.rows.map((row, i) => ({ ...rowValues(row, i, context), reportId }));
	const status: Status = rows.length > 0 ? 'draft' : 'failed';

	// Claim the report first: only the one load that moves it out of `reading`
	// writes its rows. Two loads at once (the list's poll and the review page's)
	// would otherwise both insert, the second unable to see the first's rows.
	const claimed = await handle.transaction(async (tx) => {
		const won = await tx
			.update(labReport)
			.set({ status, source, confidence, collectedOn, labName })
			.where(and(eq(labReport.id, reportId), eq(labReport.status, 'reading')))
			.returning({ id: labReport.id });
		if (won.length === 0) return false;
		await tx.delete(labResult).where(eq(labResult.reportId, reportId));
		if (rows.length > 0) await tx.insert(labResult).values(rows);
		return true;
	});
	if (!claimed) {
		const [now] = await handle
			.select({ status: labReport.status })
			.from(labReport)
			.where(eq(labReport.id, reportId));
		return (now?.status as Status | undefined) ?? status;
	}
	return status;
}

/** Move every report still waiting on OCR along, where it can be. */
export async function advanceReading(personId: string, handle: Queryable = db): Promise<void> {
	const waiting = await handle
		.select({ id: labReport.id })
		.from(labReport)
		.where(and(eq(labReport.personId, personId), eq(labReport.status, 'reading')));
	for (const report of waiting) await readReport(report.id, handle);
}

// ---- Coming in ----

export type UploadOutcome =
	| { ok: true; reportId: string; status: Status; duplicate: boolean }
	| { ok: false; message: string };

/**
 * File a lab report's original on the Health shelf, linked to the person, and
 * start reading it. A file already filed as a report is not filed twice: the
 * existing report is returned, which is what a second tap on Upload means.
 */
export async function uploadReport(
	input: { personId: string; bytes: Uint8Array; fileName: string; today: string },
	handle: Db = db
): Promise<UploadOutcome> {
	const contentHash = hashBytes(input.bytes);
	const [existing] = await handle
		.select({ id: labReport.id, status: labReport.status })
		.from(labReport)
		.innerJoin(document, eq(document.id, labReport.documentId))
		.where(and(eq(document.contentHash, contentHash), eq(labReport.personId, input.personId)))
		.limit(1);
	if (existing) {
		return { ok: true, reportId: existing.id, status: existing.status, duplicate: true };
	}

	const [who] = await handle
		.select({ name: person.name })
		.from(person)
		.where(eq(person.id, input.personId))
		.limit(1);
	if (!who) return { ok: false, message: 'That person is not in the household.' };

	let storedName: string;
	try {
		storedName = await saveUploadBytes(input.bytes, input.fileName);
	} catch (cause) {
		return {
			ok: false,
			message: cause instanceof Error ? cause.message : 'That file cannot be used.'
		};
	}
	// The shelf's spelling: upper case, no dot, as the Documents screen writes it.
	const ext = (input.fileName.match(/\.([a-z0-9]+)$/i)?.[1] ?? 'pdf').toUpperCase();
	const documentId = uuidv7();
	const reportId = uuidv7();
	// The file is saved first; the document and the report then go in together,
	// so a failure leaves neither behind (and the file is removed), and the
	// extraction job is asked for only once both have committed.
	try {
		const shelfId = await systemShelfId(SYSTEM_SHELF_KEYS.health, handle);
		await handle.transaction(async (tx) => {
			await insertDocumentAggregate(
				{
					id: documentId,
					name: `Lab results · ${who.name}`,
					shelfId,
					type: 'medical_record',
					storedName,
					ext,
					addedOn: input.today,
					expiresOn: null,
					expiryVerb: 'expires',
					targetIds: [input.personId],
					tagNames: [],
					contentHash
				},
				tx
			);
			await tx.insert(labReport).values({
				id: reportId,
				personId: input.personId,
				documentId,
				status: 'reading'
			});
		});
	} catch (cause) {
		await removeUpload(storedName).catch(() => undefined);
		throw cause;
	}
	await enqueueExtraction(documentId, handle);
	const status = (await readReport(reportId, handle)) ?? 'reading';
	return { ok: true, reportId, status, duplicate: false };
}

/** A report typed in by hand: no file, no reading, straight to the form. */
export async function createManualReport(
	input: { personId: string; collectedOn: string | null; labName: string },
	handle: Queryable = db
): Promise<string> {
	const id = uuidv7();
	await handle.insert(labReport).values({
		id,
		personId: input.personId,
		collectedOn: input.collectedOn,
		labName: input.labName,
		status: 'draft',
		source: 'manual'
	});
	return id;
}

// ---- Listing ----

export interface ReportSummary {
	id: string;
	collectedOn: string | null;
	labName: string;
	status: Status;
	source: EnumValue<'lab_report.source'> | null;
	results: number;
	flagged: number;
	documentId: string | null;
	documentName: string | null;
}

export async function listReports(
	personId: string,
	handle: Queryable = db
): Promise<ReportSummary[]> {
	const rows = await handle
		.select({
			id: labReport.id,
			collectedOn: labReport.collectedOn,
			labName: labReport.labName,
			status: labReport.status,
			source: labReport.source,
			documentId: labReport.documentId,
			documentName: document.name,
			results: sql<number>`count(${labResult.id}) filter (where ${labResult.included})::int`,
			flagged: sql<number>`count(${labResult.id}) filter (where ${labResult.included} and ${labResult.flag} in ('low', 'high', 'abnormal'))::int`
		})
		.from(labReport)
		.leftJoin(labResult, eq(labResult.reportId, labReport.id))
		.leftJoin(document, eq(document.id, labReport.documentId))
		.where(eq(labReport.personId, personId))
		.groupBy(labReport.id, document.name)
		.orderBy(sql`${labReport.collectedOn} desc nulls first`, desc(labReport.createdAt));
	return rows;
}

export interface ReportRow {
	id: string;
	sort: number;
	page: number | null;
	line: string;
	rawName: string;
	rawValue: string;
	rawUnit: string | null;
	rawRange: string | null;
	analyteKey: string | null;
	matchedBy: string | null;
	value: number | null;
	comparator: EnumValue<'lab_result.comparator'> | null;
	valueText: string | null;
	unit: string | null;
	rangeLow: number | null;
	rangeHigh: number | null;
	canonicalValue: number | null;
	canonicalLow: number | null;
	canonicalHigh: number | null;
	flag: EnumValue<'lab_result.flag'> | null;
	warnings: string[];
	included: boolean;
}

export interface ReportDetail {
	id: string;
	personId: string;
	personName: string;
	collectedOn: string | null;
	labName: string;
	status: Status;
	source: EnumValue<'lab_report.source'> | null;
	confidence: number | null;
	note: string;
	document: { id: string; name: string; storedName: string | null; ext: string } | null;
	rows: ReportRow[];
}

export async function loadReport(id: string, handle: Queryable = db): Promise<ReportDetail | null> {
	const [report] = await handle
		.select({
			id: labReport.id,
			personId: labReport.personId,
			personName: person.name,
			collectedOn: labReport.collectedOn,
			labName: labReport.labName,
			status: labReport.status,
			source: labReport.source,
			confidence: labReport.confidence,
			note: labReport.note,
			documentId: document.id,
			documentName: document.name,
			storedName: document.storedName,
			ext: document.ext
		})
		.from(labReport)
		.innerJoin(person, eq(person.id, labReport.personId))
		.leftJoin(document, eq(document.id, labReport.documentId))
		.where(eq(labReport.id, id))
		.limit(1);
	if (!report) return null;
	const rows = await handle
		.select()
		.from(labResult)
		.where(eq(labResult.reportId, id))
		.orderBy(asc(labResult.sort));
	return {
		id: report.id,
		personId: report.personId,
		personName: report.personName,
		collectedOn: report.collectedOn,
		labName: report.labName,
		status: report.status,
		source: report.source,
		confidence: report.confidence,
		note: report.note,
		document: report.documentId
			? {
					id: report.documentId,
					name: report.documentName ?? '',
					storedName: report.storedName,
					ext: report.ext ?? ''
				}
			: null,
		rows: rows.map((row) => {
			const { reportId, ...rest } = row;
			void reportId;
			return rest;
		})
	};
}

// ---- Review ----

/** One row as the review form posts it back. */
export interface RowEdit {
	/** An existing row's id, or null for a row added in the form. */
	id: string | null;
	included: boolean;
	analyteKey: string | null;
	rawName: string;
	value: string;
	unit: string;
	range: string;
}

export interface ReviewInput {
	personId: string;
	collectedOn: string | null;
	labName: string;
	note: string;
	rows: RowEdit[];
	removed: string[];
}

/**
 * Save what the review form says. Every derived column is recomputed from
 * what the person entered, so nothing the browser previewed is trusted as is.
 */
export async function saveReview(
	reportId: string,
	input: ReviewInput,
	handle: Queryable = db
): Promise<boolean> {
	return handle.transaction(async (tx) => {
		const [report] = await tx
			.select({ id: labReport.id })
			.from(labReport)
			.where(eq(labReport.id, reportId))
			.for('update');
		if (!report) return false;

		await tx
			.update(labReport)
			.set({
				personId: input.personId,
				collectedOn: input.collectedOn,
				labName: input.labName,
				note: input.note
			})
			.where(eq(labReport.id, reportId));

		if (input.removed.length > 0) {
			await tx
				.delete(labResult)
				.where(and(eq(labResult.reportId, reportId), inArray(labResult.id, input.removed)));
		}

		const context = await derivationContext(input.personId, input.labName, input.collectedOn, tx);
		// How each row was matched when read, so a save keeps what still applies.
		const before = new Map(
			(
				await tx
					.select({
						id: labResult.id,
						analyteKey: labResult.analyteKey,
						warnings: labResult.warnings
					})
					.from(labResult)
					.where(eq(labResult.reportId, reportId))
			).map((row) => [row.id, row])
		);
		for (const [sort, edit] of input.rows.entries()) {
			const analyte = edit.analyteKey ? (context.registry.get(edit.analyteKey) ?? null) : null;
			const value = readValue(edit.value);
			const range = edit.range.trim() ? parseRange(edit.range) : null;
			const unit = edit.unit.trim() || null;
			const resolved = resolveRow(
				{
					...value,
					unit,
					rangeLow: range?.low ?? null,
					rangeHigh: range?.high ?? null,
					printedFlag: null
				},
				analyte,
				context.subject
			);
			const values = {
				sort,
				analyteKey: analyte?.key ?? null,
				value: value.value,
				comparator: value.comparator,
				valueText: value.valueText,
				unit,
				rangeLow: range?.low ?? null,
				rangeHigh: range?.high ?? null,
				canonicalValue: resolved.canonicalValue,
				canonicalLow: resolved.canonicalLow,
				canonicalHigh: resolved.canonicalHigh,
				flag: resolved.flag,
				warnings: [
					...matchNotesFor(
						(edit.id ? before.get(edit.id)?.warnings : null) ?? [],
						(edit.id ? before.get(edit.id)?.analyteKey : null) === (analyte?.key ?? null)
					),
					...resolved.warnings,
					...(edit.range.trim() && !range ? ['Range not understood.'] : [])
				],
				included: edit.included
			};
			if (edit.id) {
				await tx
					.update(labResult)
					.set(values)
					.where(and(eq(labResult.id, edit.id), eq(labResult.reportId, reportId)));
			} else {
				await tx.insert(labResult).values({
					id: uuidv7(),
					reportId,
					rawName: edit.rawName || (analyte?.names.en ?? ''),
					rawValue: edit.value,
					rawUnit: unit,
					rawRange: edit.range.trim() || null,
					matchedBy: 'manual',
					...values
				});
			}
		}
		return true;
	});
}

export type ConfirmOutcome = { ok: true; taught: number } | { ok: false; message: string };

/**
 * Accept a report: its included rows become history, and every test the
 * person chose differently from the matcher becomes a learned wording.
 */
export async function confirmReport(
	reportId: string,
	handle: Queryable = db
): Promise<ConfirmOutcome> {
	return handle.transaction(async (tx) => {
		const [report] = await tx
			.select({ collectedOn: labReport.collectedOn, labName: labReport.labName })
			.from(labReport)
			.where(eq(labReport.id, reportId))
			.for('update');
		if (!report) return { ok: false, message: 'That report is not there.' };
		if (!report.collectedOn) {
			return { ok: false, message: 'Say when the sample was taken — a chart needs a date.' };
		}

		const rows = await tx
			.select({
				rawName: labResult.rawName,
				rawUnit: labResult.rawUnit,
				value: labResult.value,
				valueText: labResult.valueText,
				analyteKey: labResult.analyteKey,
				matchedBy: labResult.matchedBy,
				canonicalValue: labResult.canonicalValue
			})
			.from(labResult)
			.where(and(eq(labResult.reportId, reportId), eq(labResult.included, true)));
		if (!rows.some((row) => row.analyteKey && row.canonicalValue !== null)) {
			return {
				ok: false,
				message: 'Nothing here can be charted yet — match at least one row to a test.'
			};
		}

		const registry = await loadRegistry(tx);
		const index = buildIndex([...registry.values()]);
		const lab = labKey(report.labName);
		let taught = 0;
		for (const row of rows) {
			if (!row.analyteKey || row.matchedBy === 'manual') continue;
			const automatic = matchName(row.rawName, index, {
				unit: row.rawUnit,
				word: row.value === null && row.valueText !== null
			});
			if (automatic?.key === row.analyteKey && !automatic.ambiguous) continue;
			const urine = registry.get(row.analyteKey)?.specimen === 'urine';
			await teachAlias(learnedKey(row.rawName, urine), lab, row.analyteKey, tx);
			taught++;
		}

		await tx
			.update(labReport)
			.set({ status: 'confirmed', confirmedAt: new Date() })
			.where(eq(labReport.id, reportId));
		return { ok: true, taught };
	});
}

export async function reopenReport(reportId: string, handle: Queryable = db): Promise<void> {
	await handle
		.update(labReport)
		.set({ status: 'draft', confirmedAt: null })
		.where(and(eq(labReport.id, reportId), eq(labReport.status, 'confirmed')));
}

/** Read the file again from scratch, discarding the draft rows. Refused once confirmed. */
export async function rereadReport(
	reportId: string,
	handle: Queryable = db
): Promise<Status | null> {
	const updated = await handle
		.update(labReport)
		.set({ status: 'reading' })
		.where(and(eq(labReport.id, reportId), inArray(labReport.status, ['draft', 'failed'])))
		.returning({ id: labReport.id });
	if (updated.length === 0) return null;
	return readReport(reportId, handle);
}

/**
 * Remove a report and its rows. The filed original stays in Documents: the
 * paper is the household's record whether or not anything was read from it.
 */
export async function deleteReport(reportId: string, handle: Queryable = db): Promise<void> {
	await handle.delete(labReport).where(eq(labReport.id, reportId));
}

// ---- Charting ----

export interface SeriesPoint {
	reportId: string;
	collectedOn: string;
	value: number;
	comparator: EnumValue<'lab_result.comparator'> | null;
	/** The range the value is held against: its report's, or the catalogue's typical one. */
	low: number | null;
	high: number | null;
	/** Where `low` and `high` came from. Null when neither the report nor the catalogue has one. */
	rangeSource: 'printed' | 'typical' | null;
	flag: EnumValue<'lab_result.flag'> | null;
	labName: string;
}

type StoredPoint = Omit<SeriesPoint, 'rangeSource'>;

/**
 * A point whose report printed no range gets the catalogue's typical range for
 * the person's sex and age on that day, and its flag decided against it.
 *
 * Worked out on reading rather than stored, so a better range in the catalogue
 * or a birth date added to the profile reaches every chart at once — and a
 * child's band steps up with the child rather than staying where it was the
 * day the report was confirmed. The stored flag is the same arithmetic done
 * then, so a point with nothing to compare against keeps it.
 */
function withTypical(
	point: StoredPoint,
	analyte: HealthAnalyte | undefined,
	profile: HealthProfile | null
): SeriesPoint {
	if (point.low !== null || point.high !== null) return { ...point, rangeSource: 'printed' };
	const typical = analyte?.ranges.length
		? typicalRange(analyte.ranges, rangeSubjectOn(profile, point.collectedOn))
		: null;
	if (!typical || (typical.low === null && typical.high === null)) {
		return { ...point, rangeSource: null };
	}
	return {
		...point,
		low: typical.low,
		high: typical.high,
		rangeSource: 'typical',
		flag: flagAgainst(point.value, point.comparator, typical.low, typical.high) ?? point.flag
	};
}

/** Every confirmed value of one analyte for one person, oldest first. */
export async function analyteSeries(
	personId: string,
	analyteKey: string,
	handle: Queryable = db
): Promise<SeriesPoint[]> {
	const rows = await handle
		.select({
			reportId: labReport.id,
			collectedOn: labReport.collectedOn,
			value: labResult.canonicalValue,
			comparator: labResult.comparator,
			low: labResult.canonicalLow,
			high: labResult.canonicalHigh,
			flag: labResult.flag,
			labName: labReport.labName
		})
		.from(labResult)
		.innerJoin(labReport, eq(labReport.id, labResult.reportId))
		.where(
			and(
				eq(labReport.personId, personId),
				eq(labReport.status, 'confirmed'),
				eq(labResult.analyteKey, analyteKey),
				eq(labResult.included, true),
				isNotNull(labResult.canonicalValue),
				isNotNull(labReport.collectedOn)
			)
		)
		.orderBy(asc(labReport.collectedOn), asc(labResult.sort));
	const [registry, profile] = await Promise.all([
		loadRegistry(handle),
		loadProfile(personId, handle)
	]);
	const analyte = registry.get(analyteKey);
	return rows.map((row) =>
		withTypical({ ...row, collectedOn: row.collectedOn!, value: row.value! }, analyte, profile)
	);
}

export interface AnalyteSummary {
	key: string;
	count: number;
	latest: SeriesPoint;
	previous: SeriesPoint | null;
	/** The last values, oldest first, for a sparkline. */
	recent: number[];
}

/** Every confirmed value of every analyte for one person, oldest first per key. */
export async function allSeries(
	personId: string,
	handle: Queryable = db
): Promise<Map<string, SeriesPoint[]>> {
	const rows = await handle
		.select({
			key: labResult.analyteKey,
			reportId: labReport.id,
			collectedOn: labReport.collectedOn,
			value: labResult.canonicalValue,
			comparator: labResult.comparator,
			low: labResult.canonicalLow,
			high: labResult.canonicalHigh,
			flag: labResult.flag,
			labName: labReport.labName
		})
		.from(labResult)
		.innerJoin(labReport, eq(labReport.id, labResult.reportId))
		.where(
			and(
				eq(labReport.personId, personId),
				eq(labReport.status, 'confirmed'),
				eq(labResult.included, true),
				isNotNull(labResult.analyteKey),
				isNotNull(labResult.canonicalValue),
				isNotNull(labReport.collectedOn)
			)
		)
		.orderBy(asc(labReport.collectedOn), asc(labResult.sort));

	const [registry, profile] = await Promise.all([
		loadRegistry(handle),
		loadProfile(personId, handle)
	]);
	const byKey = new Map<string, SeriesPoint[]>();
	for (const row of rows) {
		const list = byKey.get(row.key!) ?? [];
		const stored: StoredPoint = {
			reportId: row.reportId,
			collectedOn: row.collectedOn!,
			value: row.value!,
			comparator: row.comparator,
			low: row.low,
			high: row.high,
			flag: row.flag,
			labName: row.labName
		};
		list.push(withTypical(stored, registry.get(row.key!), profile));
		byKey.set(row.key!, list);
	}
	return byKey;
}

/** One line per analyte this person has confirmed values for. */
export async function analyteSummaries(
	personId: string,
	handle: Queryable = db
): Promise<AnalyteSummary[]> {
	const byKey = await allSeries(personId, handle);
	return [...byKey.entries()].map(([key, points]) => ({
		key,
		count: points.length,
		latest: points[points.length - 1],
		previous: points.length > 1 ? points[points.length - 2] : null,
		recent: points.slice(-12).map((point) => point.value)
	}));
}

export interface MeasuredTest {
	key: string;
	/** Confirmed results, figures and words alike. */
	count: number;
	lastOn: string;
}

/** Every test this person has a confirmed result for, whether a figure or a word. */
export async function measuredTests(
	personId: string,
	handle: Queryable = db
): Promise<MeasuredTest[]> {
	const rows = await handle
		.select({
			key: labResult.analyteKey,
			count: sql<number>`count(*)::int`,
			lastOn: sql<string>`max(${labReport.collectedOn})::text`
		})
		.from(labResult)
		.innerJoin(labReport, eq(labReport.id, labResult.reportId))
		.where(
			and(
				eq(labReport.personId, personId),
				eq(labReport.status, 'confirmed'),
				eq(labResult.included, true),
				isNotNull(labResult.analyteKey),
				isNotNull(labReport.collectedOn)
			)
		)
		.groupBy(labResult.analyteKey);
	return rows.map((row) => ({ key: row.key!, count: row.count, lastOn: row.lastOn }));
}

export interface WordReading {
	reportId: string;
	collectedOn: string;
	text: string;
	flag: EnumValue<'lab_result.flag'> | null;
}

/**
 * Results printed as a word — `negat.`, `pozit.`, `hraniční` — for the tests
 * given, oldest first. A chart has no place for them, so they are listed.
 */
export async function wordReadings(
	personId: string,
	keys: readonly string[],
	handle: Queryable = db
): Promise<Map<string, WordReading[]>> {
	const byKey = new Map<string, WordReading[]>();
	if (keys.length === 0) return byKey;
	const rows = await handle
		.select({
			key: labResult.analyteKey,
			reportId: labReport.id,
			collectedOn: labReport.collectedOn,
			text: labResult.valueText,
			flag: labResult.flag
		})
		.from(labResult)
		.innerJoin(labReport, eq(labReport.id, labResult.reportId))
		.where(
			and(
				eq(labReport.personId, personId),
				eq(labReport.status, 'confirmed'),
				eq(labResult.included, true),
				inArray(labResult.analyteKey, [...keys]),
				isNull(labResult.canonicalValue),
				isNotNull(labResult.valueText),
				isNotNull(labReport.collectedOn)
			)
		)
		.orderBy(asc(labReport.collectedOn), asc(labResult.sort));
	for (const row of rows) {
		const list = byKey.get(row.key!) ?? [];
		list.push({
			reportId: row.reportId,
			collectedOn: row.collectedOn!,
			text: row.text!,
			flag: row.flag
		});
		byKey.set(row.key!, list);
	}
	return byKey;
}

export interface MedicationSpan {
	id: string;
	name: string;
	strength: string;
	startedOn: string | null;
	stoppedOn: string | null;
}

/** Medication with dates, for marking a chart with when each began and ended. */
export async function medicationSpans(
	personId: string,
	handle: Queryable = db
): Promise<MedicationSpan[]> {
	return handle
		.select({
			id: medication.id,
			name: medication.name,
			strength: medication.strength,
			startedOn: medication.startedOn,
			stoppedOn: medication.stoppedOn
		})
		.from(medication)
		.where(and(eq(medication.personId, personId), isNotNull(medication.startedOn)))
		.orderBy(asc(medication.startedOn));
}
