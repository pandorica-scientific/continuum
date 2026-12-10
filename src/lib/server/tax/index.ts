// SPDX-License-Identifier: AGPL-3.0-or-later
// Database side of tax statements: load, upsert, delete. All arithmetic lives
// in the pure module; nothing here computes what is owed.

import { uuidv7 } from 'uuidv7';
import { eq } from 'drizzle-orm';
import { foldCountry } from '#lib/countries.ts';
import { db, type Db, type Queryable } from '#lib/server/db/index.ts';
import {
	document,
	documentLink,
	person,
	taxStatement,
	taxStatementLine
} from '#lib/server/db/schema/index.ts';
import { insertDocumentAggregate } from '#lib/server/documents/mutations.ts';
import { attachDocument, documentsAbout } from '#lib/server/documents/targets.ts';
import { enqueueExtraction } from '#lib/server/documents/extract/queue.ts';
import { SYSTEM_SHELF_KEYS } from '#lib/documents/shelves.ts';
import { systemShelfId } from '#lib/server/documents/shelves.ts';
// Naming a filed document needs no database, and the screen renders the same
// kinds this module files under — so both live in the pure module. Re-exported
// because callers have always reached for it here.
import { attachmentKind, statementDocumentName, type AttachmentKind } from '#lib/tax.ts';

export { statementDocumentName };

/**
 * A file uploaded with a statement, to be filed on the Finance shelf and linked to
 * the statement in one commit.
 *
 * Recording the statement and filing the paper it came from are one act, so
 * they are one save — rather than requiring the tax document to already
 * exist on another screen before the statement can be attached to it.
 */
export interface StatementAttachment {
	/** The stored upload's name on the data volume, from `saveUpload`. */
	storedName: string;
	ext: string;
	addedOn: string;
	kind: AttachmentKind;
	/**
	 * Which country's paperwork this one is, when it is not the statement's own.
	 *
	 * A filing can carry papers from more than one country — an employer's
	 * earnings report from where the work was done, filed with a return
	 * somewhere else — and naming them all after the statement's country made
	 * them indistinguishable on the Documents screen. Optional: absent means
	 * the statement's own, which is what every attachment saved before this
	 * meant.
	 */
	country?: string;
	/**
	 * The name the browser sent. Used only to break a collision between two
	 * attachments of one kind in one year — never as the document's own name,
	 * because a scan called `scan_0043.pdf` identifies nothing.
	 */
	original?: string;
	/** SHA-256 of the upload's own bytes, from `hashBytes`. */
	contentHash?: string | null;
}

interface StatementInput {
	personId: string;
	year: number;
	country: string;
	currency: string;
	grossIncomeMinor: bigint;
	taxPaidMinor: bigint;
	/**
	 * Which return this is: the one owed for having LIVED there, or the one the
	 * country wanted because income arose in it.
	 *
	 * Null is not a default, it is "nobody has said" — and it is what a statement
	 * saved before this existed keeps. Only a `residence` one proves residence,
	 * so guessing here would settle a year nobody has looked at.
	 */
	role?: 'residence' | 'source' | null;
	note: string | null;
	lines: { label: string; amountMinor: bigint }[];
	/** Uploads to file on the Finance shelf and link, in this same commit. */
	attachments: StatementAttachment[];
	/** Documents already on the shelf, to link without filing anything new. */
	linkDocumentIds: string[];
}

type TaxResult =
	| {
			ok: true;
			/**
			 * Stored names whose bytes reached the volume and were then not filed,
			 * because a document on this statement already holds the same content.
			 *
			 * Reported so the caller can discard them: writing the file and then
			 * pointing nothing at it leaves it on the volume for ever. Absent on
			 * every other `ok`, which files everything it was given.
			 */
			skipped?: string[];
	  }
	| { ok: false; status: number; message: string };

/**
 * Thrown to roll a statement back when the paper it named cannot be linked.
 *
 * A transaction is undone by throwing and nothing else, and the refusal itself
 * is an answer rather than an error — so the reason travels in a variable and
 * this only carries the rollback.
 */
class StatementRefused extends Error {}

/** Every statement, with the paper filed against it. */
export async function loadStatements(handle: Db = db) {
	const [rows, lines, people] = await Promise.all([
		handle.select().from(taxStatement),
		handle.select().from(taxStatementLine),
		handle.select({ id: person.id, name: person.name }).from(person)
	]);

	// One `documentsAbout` call per statement, which is THE query behind every
	// documents card — archive scope and shelf label included, rather than a
	// bespoke join this module kept its own copy of. A household files a
	// handful of statements a year, never hundreds, so a call per row stays a
	// few round trips rather than the one-query-per-record cost a hot loop
	// would be.
	const attachments = await Promise.all(rows.map((r) => documentsAbout(r.id, handle)));

	const personName = new Map(people.map((p) => [p.id, p.name]));
	return rows.map((r, i) => ({
		...r,
		personName: personName.get(r.personId) ?? '—',
		attachments: attachments[i],
		lines: lines
			.filter((l) => l.statementId === r.id)
			.sort((a, b) => a.sort - b.sort)
			.map((l) => ({ label: l.label, amountMinor: l.amountMinor }))
	}));
}

/**
 * File a batch of uploads against a statement and link each one to it.
 *
 * Names collide when two files of one kind land in one year, so a name already
 * linked to this statement forces the newcomer to carry the file it came from.
 * Checked against what is STORED, not just within the batch: the second broker
 * report might arrive a week after the first.
 *
 * Returns the id of every document it just filed, so a caller can ask for
 * extraction once ITS OWN transaction — which this function only ever
 * borrows, never opens — has actually committed, plus every upload it SKIPPED
 * as a duplicate so the caller can discard those bytes and say what happened.
 */
export async function attachDocumentsToStatement(
	statementId: string,
	personId: string,
	year: number,
	country: string,
	attachments: StatementAttachment[],
	handle: Queryable
): Promise<{
	filedIds: string[];
	/**
	 * What was NOT filed, keyed by `storedName`.
	 *
	 * Not by `original`: two files can reach one batch under one browser
	 * filename, and a caller discarding "the skipped ones" by that name would
	 * delete the bytes of the copy it had just committed.
	 */
	skipped: { storedName: string; original: string; existingName: string }[];
}> {
	if (attachments.length === 0) return { filedIds: [], skipped: [] };

	const linked = await handle
		.select({ name: document.name, contentHash: document.contentHash })
		.from(documentLink)
		.innerJoin(document, eq(document.id, documentLink.documentId))
		.where(eq(documentLink.targetId, statementId));
	const taken = new Set(linked.map((row) => row.name));
	// Scoped to THIS statement, not the whole archive: one certificate can
	// legitimately support two years' returns, and refusing the second would
	// refuse a true fact. What is never true is the same bytes twice on one.
	//
	// Payslips have deduped on this column since `salary/entries.ts`, and bank
	// imports on theirs — tax attachments stored the hash and never read it,
	// which is how one Polish form came to be filed under two different names.
	const byHash = new Map<string, string>();
	for (const row of linked) {
		if (row.contentHash) byHash.set(row.contentHash, row.name);
	}

	const filedIds: string[] = [];
	const skipped: { storedName: string; original: string; existingName: string }[] = [];
	for (const attachment of attachments) {
		const duplicateOf = attachment.contentHash ? byHash.get(attachment.contentHash) : undefined;
		if (duplicateOf) {
			skipped.push({
				storedName: attachment.storedName,
				original: attachment.original ?? '',
				existingName: duplicateOf
			});
			continue;
		}
		// Codes by the time they get here — `saveStatement` and the Tax screen's
		// upload both refuse anything else with a message — so this is the
		// guard against a caller that did not, not a second place that decides.
		const from = foldCountry(attachment.country) ?? foldCountry(country);
		if (!from) throw new Error(`Not a country code: ${attachment.country ?? country}`);
		const plain = statementDocumentName(year, from, attachment.kind);
		const name = taken.has(plain)
			? statementDocumentName(year, from, attachment.kind, attachment.original)
			: plain;
		taken.add(name);

		const documentId = uuidv7();
		await insertDocumentAggregate(
			{
				id: documentId,
				name,
				// The `tax` shelf is gone: a tax document is finance paperwork with
				// a type that says so, which survives a household renaming shelves.
				shelfId: await systemShelfId(SYSTEM_SHELF_KEYS.incomeTax, handle),
				type: 'tax_document',
				storedName: attachment.storedName,
				ext: attachment.ext,
				addedOn: attachment.addedOn,
				// The year this filing is FOR, both ends. `period_on` alone means the
				// single month it names, so a return dated 2025-01-01 and nothing else
				// would read as January 2025 everywhere a period is drawn — and a
				// filing with no period at all could not be placed on anything.
				periodOn: `${year}-01-01`,
				periodEndOn: `${year}-12-31`,
				// A field now, not only a slice of the generated name: the tax year
				// card groups by it, and grouping by a substring of a title is
				// grouping by a typo waiting to happen.
				country: from,
				expiresOn: null,
				expiryVerb: 'expires',
				contentHash: attachment.contentHash ?? null,
				// Filed against whose statement it is. Without this link the
				// documents screen builds no column for it, so a document filed
				// here would be missing from the household's own files.
				targetIds: [personId],
				tagNames: [attachmentKind(attachment.kind).tag]
			},
			handle
		);
		await handle
			.insert(documentLink)
			.values({ documentId, targetId: statementId })
			.onConflictDoNothing();
		// Recorded as we go, so two identical files in ONE batch dedupe too —
		// not just a file arriving a week after its twin.
		if (attachment.contentHash) byHash.set(attachment.contentHash, name);
		filedIds.push(documentId);
	}
	return { filedIds, skipped };
}

/**
 * One statement per person per country per year: an existing one is updated in
 * place and its lines replaced wholesale — the same contract tags use.
 */
export async function saveStatement(input: StatementInput, handle: Db = db): Promise<TaxResult> {
	if (!input.personId) return { ok: false, status: 400, message: 'Pick whose statement this is.' };
	if (!Number.isInteger(input.year) || input.year < 1900 || input.year > 2200)
		return { ok: false, status: 400, message: 'That year does not look right.' };
	if (!input.country.trim()) return { ok: false, status: 400, message: 'Name the country.' };
	// A code, or refused here: `document.country` takes nothing else, and a
	// statement whose country is prose would fail its own paperwork as a 500.
	const country = foldCountry(input.country);
	if (!country)
		return { ok: false, status: 400, message: 'Name the country as a two-letter code, like CZ.' };
	if (input.attachments.some((a) => a.country !== undefined && !foldCountry(a.country)))
		return {
			ok: false,
			status: 400,
			message: "Name each paper's country as a two-letter code, like CZ."
		};
	const currency = input.currency.trim().toUpperCase();
	if (!/^[A-Z]{3}$/.test(currency))
		return { ok: false, status: 400, message: 'Use a three-letter currency code.' };
	if (input.grossIncomeMinor < 0n || input.taxPaidMinor < 0n)
		return { ok: false, status: 400, message: 'Figures on a statement cannot be negative.' };

	const values = {
		personId: input.personId,
		year: input.year,
		country,
		currency,
		grossIncomeMinor: input.grossIncomeMinor,
		taxPaidMinor: input.taxPaidMinor,
		role: input.role ?? null,
		note: input.note
	};

	let filedDocumentIds: string[] = [];
	let skippedUploads: { storedName: string }[] = [];
	// A refusal from inside the transaction, carried out past the rollback.
	let refusal: TaxResult | null = null;
	try {
		await handle.transaction(async (tx) => {
			// The statement goes in FIRST: the document is linked to the statement's
			// `entity` row, and that row does not exist until the statement is
			// inserted. Same transaction either way, so a statement that fails to
			// save still cannot leave its paperwork filed on the shelf on its own.
			//
			// The unique key resolves concurrent saves of the same statement and
			// RETURNING gives us the winning row id.
			const saved = await tx
				.insert(taxStatement)
				.values({ id: uuidv7(), ...values })
				.onConflictDoUpdate({
					target: [taxStatement.personId, taxStatement.year, taxStatement.country],
					set: values
				})
				.returning({ id: taxStatement.id });
			const id = saved[0].id;

			// `skipped` is not REPORTED here, on purpose: `saveStatement` is the
			// whole form, and a duplicate attachment inside it is not a reason to
			// interrupt saving the statement itself. The Tax screen's own attach
			// action, which is where a household uploads one file deliberately,
			// does say so. Its bytes are still discarded below — reaching the
			// volume and then having nothing point at them is a leak either way.
			({ filedIds: filedDocumentIds, skipped: skippedUploads } = await attachDocumentsToStatement(
				id,
				input.personId,
				input.year,
				country,
				input.attachments,
				tx
			));

			// A document already on the shelf is linked, never re-filed. Filing a
			// second copy of paper the household already has is how a shelf fills
			// with duplicates nobody can tell apart.
			//
			// Through the registry's `attachDocument` rather than an insert of its
			// own: that is where "is this a record paper can be filed against" and
			// "is there such a document" are answered, and a second path into
			// `document_link` is a second set of rules to keep in step.
			// It is idempotent, so linking the same document twice is the same state.
			for (const documentId of input.linkDocumentIds) {
				const linked = await attachDocument(id, documentId, tx);
				if (!linked.ok) {
					// Rolled back rather than saved without the paper that was asked
					// for: the statement and its attachment are one act, the same way
					// an upload is. The refusal is carried out of the transaction by
					// hand because throwing is the only way to roll one back.
					refusal = linked;
					throw new StatementRefused();
				}
			}

			// Replacing the lines in this same transaction means a failed insert can
			// never leave an empty statement.
			await tx.delete(taxStatementLine).where(eq(taxStatementLine.statementId, id));
			if (input.lines.length > 0) {
				await tx.insert(taxStatementLine).values(
					input.lines.map((line, sort) => ({
						id: uuidv7(),
						statementId: id,
						label: line.label,
						amountMinor: line.amountMinor,
						sort
					}))
				);
			}
		});
	} catch (err) {
		// Only the refusal above is turned into an answer; anything else is a real
		// failure and belongs to the caller.
		if (refusal && err instanceof StatementRefused) return refusal;
		throw err;
	}
	// After the commit, never inside it: a queued job pointing at a document
	// the transaction went on to roll back is work with nothing to read.
	for (const documentId of filedDocumentIds) await enqueueExtraction(documentId, handle);
	// Absent when nothing was skipped, which is every ordinary save: a caller
	// checking `ok` should not have to think about a field that is always empty.
	return skippedUploads.length > 0
		? { ok: true, skipped: skippedUploads.map((upload) => upload.storedName) }
		: { ok: true };
}

export async function deleteStatement(id: string): Promise<TaxResult> {
	await db.delete(taxStatement).where(eq(taxStatement.id, id));
	return { ok: true };
}
