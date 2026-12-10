// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Salary as it is recorded, from either direction.
 *
 * A payslip states GROSS. A bank credit is NET. One entry per person per month
 * carries both, so neither has to win and a month evidenced twice is one row
 * rather than two competing ones.
 */

import { and, eq, inArray, isNotNull, isNull, type SQL } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { db, type Db, type Queryable } from '#lib/server/db/index.ts';
import {
	document,
	documentLink,
	person,
	salaryAttribution,
	salaryEntry
} from '#lib/server/db/schema/index.ts';
import { hashStoredUpload } from '#lib/server/system/files.ts';
import { insertDocumentAggregate } from '#lib/server/documents/mutations.ts';
import { enqueueExtraction } from '#lib/server/documents/extract/queue.ts';
import { SYSTEM_SHELF_KEYS } from '#lib/documents/shelves.ts';
import { systemShelfId } from '#lib/server/documents/shelves.ts';

export type SalaryResult = { ok: true } | { ok: false; status: 400 | 404; message: string };

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Shortest key that may be matched by prefix, so one does not become a wildcard. */
const MIN_KEY = 3;

export interface RecordSalaryInput {
	personId: string;
	periodMonth: string;
	currency: string;
	grossMinor?: bigint | null;
	netMinor?: bigint | null;
	/**
	 * What of gross was a bonus. Null means "not stated", which is not zero and
	 * must never overwrite a stored figure.
	 */
	bonusMinor?: bigint | null;
	source: 'payslip' | 'statement' | 'manual';
	documentId?: string | null;
	transactionId?: string | null;
	/**
	 * The statement being corrected, when the caller knows which.
	 *
	 * A month can hold several — one per payslip, plus the one the bank credit
	 * and hand-typed figures share — so a correction made on screen has to name
	 * the row it means rather than leaving it to be worked out from the month.
	 */
	entryId?: string;
	/** A figure somebody typed. Protects itself from later automatic readings. */
	overridden?: boolean;
	/**
	 * Write `currency` over an entry that already exists.
	 *
	 * Off by default, and deliberately explicit rather than always-on. An entry
	 * holds one currency for a month that can be evidenced twice — a payslip
	 * stating gross and a bank credit stating net — so a statement in the
	 * account's currency landing on a payslip month must not silently relabel the
	 * gross beside it. Only a caller restating what the month IS says yes: a
	 * re-uploaded payslip, or somebody correcting the currency by hand.
	 */
	restateCurrency?: boolean;
}

/**
 * Write what is known about one month, without discarding what is already there.
 *
 * A payslip arriving after a bank credit fills the gross column and leaves the
 * net alone — it finds the credit's row because that row names no document
 * yet. A bank credit arriving after the payslip does NOT merge into the
 * slip's row: a transaction carries no evidence of which employer paid it, so
 * a credit that finds no document-less row of its own opens one, and the
 * month keeps two rows until something that knows better corrects it. A
 * figure a person corrected by hand is never overwritten by a later automatic
 * reading — that flag is the whole reason a derived entry can be edited at
 * all.
 */
export async function recordSalary(
	input: RecordSalaryInput,
	handle: Db = db
): Promise<SalaryResult> {
	if (!MONTH.test(input.periodMonth)) {
		return { ok: false, status: 400, message: 'A salary entry needs a month like 2026-07.' };
	}
	// A bonus counts as a figure. A correction that says "25 000 of this month's
	// gross was an award" carries no gross of its own, and rejecting it would
	// make the bonus uncorrectable on any month the reader had not already filled.
	if (input.grossMinor == null && input.netMinor == null && input.bonusMinor == null) {
		return { ok: false, status: 400, message: 'A salary entry needs a gross or a net figure.' };
	}

	return handle.transaction(async (tx) => {
		const forMonth = await tx
			.select()
			.from(salaryEntry)
			.where(
				and(
					eq(salaryEntry.personId, input.personId),
					eq(salaryEntry.periodMonth, input.periodMonth)
				)
			);

		/**
		 * Which statement of this month this recording is about.
		 *
		 * A month can hold more than one row — two employers, two slips — so the
		 * evidence is what tells two statements apart:
		 *
		 * - a payslip finds ITS OWN document's row, so re-uploading the same slip
		 *   still corrects rather than duplicates;
		 * - failing that, it takes the row no payslip has claimed yet, which is
		 *   how a bank credit already recorded gets its gross filled in;
		 * - a bank credit or a hand-typed figure takes the unclaimed row, and
		 *   there is only ever one of those per month.
		 *
		 * `entryId` overrides all of it: a correction made on screen names the row
		 * it is correcting, which is the only unambiguous answer once a month can
		 * hold several.
		 */
		const unclaimed = forMonth.find((row) => row.documentId === null);
		const existing = input.entryId
			? forMonth.find((row) => row.id === input.entryId)
			: input.documentId
				? (forMonth.find((row) => row.documentId === input.documentId) ?? unclaimed)
				: unclaimed;

		// Validated against what the month will HOLD, not only what arrived: a
		// bonus correction carries no gross of its own, so checking the input
		// alone would let a bonus through that is larger than the stored gross.
		const gross = input.grossMinor ?? existing?.grossMinor ?? null;
		const net = input.netMinor ?? existing?.netMinor ?? null;
		const bonus = input.bonusMinor ?? existing?.bonusMinor ?? null;
		if (gross !== null && net !== null && net > gross) {
			return {
				ok: false as const,
				status: 400 as const,
				message: 'Net pay cannot be more than gross.'
			};
		}
		if (gross !== null && bonus !== null && bonus > gross) {
			return {
				ok: false as const,
				status: 400 as const,
				message: 'A bonus cannot be more than the gross it is part of.'
			};
		}

		if (!existing) {
			const documentId = input.documentId ?? null;
			const transactionId = input.transactionId ?? null;
			await tx.insert(salaryEntry).values({
				id: uuidv7(),
				personId: input.personId,
				periodMonth: input.periodMonth,
				grossMinor: input.grossMinor ?? null,
				netMinor: input.netMinor ?? null,
				bonusMinor: input.bonusMinor ?? null,
				currency: input.currency,
				source: input.source,
				documentId,
				transactionId,
				amountOverridden: input.overridden ?? false
			});
			await linkPayslipToCredit(documentId, transactionId, tx);
			return { ok: true as const };
		}

		// A hand-typed figure stands. Anything automatic that arrives later adds
		// what is missing rather than replacing what somebody decided.
		const keep = existing.amountOverridden && !input.overridden;
		const documentId = input.documentId ?? existing.documentId;
		const transactionId = input.transactionId ?? existing.transactionId;
		await tx
			.update(salaryEntry)
			.set({
				grossMinor: keep
					? (existing.grossMinor ?? input.grossMinor ?? null)
					: (input.grossMinor ?? existing.grossMinor ?? null),
				netMinor: keep
					? (existing.netMinor ?? input.netMinor ?? null)
					: (input.netMinor ?? existing.netMinor ?? null),
				bonusMinor: keep
					? (existing.bonusMinor ?? input.bonusMinor ?? null)
					: (input.bonusMinor ?? existing.bonusMinor ?? null),
				currency: input.restateCurrency ? input.currency : existing.currency,
				documentId,
				transactionId,
				amountOverridden: existing.amountOverridden || (input.overridden ?? false)
			})
			.where(eq(salaryEntry.id, existing.id));
		await linkPayslipToCredit(documentId, transactionId, tx);
		return { ok: true as const };
	});
}

/**
 * D6: the visible cross-link between a payslip and the bank credit it merged
 * with.
 *
 * Written only once a row holds BOTH ids — a slip with no credit, or a credit
 * with no slip, links to nothing — so `forgetPayslip`'s re-record (which
 * carries no `documentId`) naturally adds none. `onConflictDoNothing` because
 * `recordSalary` re-runs this on every later fill of the same row: the pair
 * that already met stays linked without a duplicate-key error. The transaction
 * is a registered entity kind, so this needs no schema work — `document_link`
 * already points at any of them.
 */
async function linkPayslipToCredit(
	documentId: string | null,
	transactionId: string | null,
	tx: Queryable
): Promise<void> {
	if (!documentId || !transactionId) return;
	await tx
		.insert(documentLink)
		.values({ documentId, targetId: transactionId })
		.onConflictDoNothing();
}

/**
 * Forget the salary a payslip evidenced, keeping what the bank proved.
 *
 * Called when the payslip DOCUMENT is being removed, and it has to run before
 * the document row goes rather than after. `salary_entry.document_id` is
 * ON DELETE SET NULL, and a row that loses its document becomes an unclaimed
 * row for its month — which is either a second such row, refused outright by
 * `salary_entry_person_month_key`, or a statement of a month with no evidence
 * behind it at all, still counted in every total with nothing on screen to say
 * where it came from. Neither is a state anybody chose.
 *
 * So the row goes with the slip. What does NOT go is a bank credit that had
 * been merged into it: `transaction_id` on the row means the month was also
 * evidenced by money that actually arrived, and that figure belongs to the
 * ledger, not to the paper. It is re-recorded through `recordSalary` as the
 * credit-only row it was before any slip claimed it, which is also why this
 * cannot collide with either partial unique index — `recordSalary` finds the
 * month's one unclaimed row and fills it in, or makes it when there is none.
 *
 * The transaction itself is never touched. Deleting paper is not deleting
 * money.
 *
 * The re-recording is deliberately NOT a raw update of the row: the month may
 * already hold an unclaimed row somebody typed into, and `recordSalary` is
 * where "what a month already holds survives what arrives" is decided.
 */
export async function forgetPayslip(documentId: string, handle: Db = db): Promise<SalaryResult> {
	const rows = await handle
		.select()
		.from(salaryEntry)
		.where(eq(salaryEntry.documentId, documentId));
	if (rows.length === 0) return { ok: true };

	await handle.delete(salaryEntry).where(eq(salaryEntry.documentId, documentId));

	for (const row of rows) {
		// No credit behind it, or nothing the credit stated: there is no
		// bank-evidenced figure to keep, and inventing one from the slip's gross
		// would put a payslip's number back under a statement's name.
		if (row.transactionId === null || row.netMinor === null) continue;
		// `amountOverridden` is not carried into this call. That flag means "a
		// person corrected what the SLIP said"; once the slip is gone the row is
		// credit-only, its figure is just what the bank stated, and there is no
		// slip left to re-read and overwrite it — the thing the flag guards
		// against cannot happen to a row with no document behind it.
		const rerecorded = await recordSalary(
			{
				personId: row.personId,
				periodMonth: row.periodMonth,
				currency: row.currency,
				netMinor: row.netMinor,
				source: 'statement',
				transactionId: row.transactionId
			},
			handle
		);
		// Refused rather than swallowed. The only way this fails is a figure the
		// month already holds that the credit contradicts, and losing the credit
		// silently is the failure this whole function exists to prevent.
		if (!rerecorded.ok) return rerecorded;
	}
	return { ok: true };
}

/**
 * Whose salary hangs off each of these documents.
 *
 * The question every editor of a payslip has to ask before it writes anything:
 * a document with an entry behind it cannot be retyped away from `payslip`, and
 * the PERSON on that entry cannot be unticked, because either leaves a figure
 * still counted in every total with nothing on screen to account for it.
 *
 * Answered here rather than in the screens, and for a LIST of documents rather
 * than one: the inspector asks about the document in front of it and the bulk
 * bar asks about forty at once, and two spellings of the same query are two
 * places for the rule to drift. Documents with no entry are absent from the
 * map — a missing key means "nothing hangs off this", which is the ordinary
 * case and costs no row.
 */
export async function salaryEntryPeople(
	documentIds: readonly string[],
	handle: Queryable = db
): Promise<Map<string, string[]>> {
	if (documentIds.length === 0) return new Map();
	const rows = await handle
		.select({ documentId: salaryEntry.documentId, personId: salaryEntry.personId })
		.from(salaryEntry)
		.where(inArray(salaryEntry.documentId, [...documentIds]));

	const byDocument = new Map<string, string[]>();
	for (const row of rows) {
		if (!row.documentId) continue;
		byDocument.set(row.documentId, [...(byDocument.get(row.documentId) ?? []), row.personId]);
	}
	return byDocument;
}

/**
 * The stored document one statement was read from.
 *
 * By document id, the only unambiguous key: a by-month lookup would take the
 * first payslip of the month, and a month may hold two. The id always comes
 * from `salaryEntry.documentId`, so it is already the payslip of that
 * statement and needs no shelf guard.
 */
export async function slipDocument(
	documentId: string,
	handle: Db = db
): Promise<{ id: string; storedName: string | null } | null> {
	const [row] = await handle
		.select({ id: document.id, storedName: document.storedName })
		.from(document)
		.where(eq(document.id, documentId));
	return row ?? null;
}

/** The statements of one person's month that came from a payslip. */
export function payslipStatementsFor(personId: string, periodMonth: string, handle: Db = db) {
	return handle
		.select({ id: salaryEntry.id })
		.from(salaryEntry)
		.where(
			and(
				eq(salaryEntry.personId, personId),
				eq(salaryEntry.periodMonth, periodMonth),
				isNotNull(salaryEntry.documentId)
			)
		);
}

/**
 * One statement and whose it is.
 *
 * Every correction names an ENTRY rather than a month, because a month can hold
 * more than one — two jobs are two payslips — and "the entry for August" stopped
 * being a question with an answer. The person is read from the row rather than
 * trusted from the form: an id in a POST body is whatever the sender put there.
 */
export async function entryWithOwner(entryId: string, handle: Db = db) {
	const [entry] = await handle.select().from(salaryEntry).where(eq(salaryEntry.id, entryId));
	if (!entry) return null;
	const [owner] = await handle
		.select({ name: person.name })
		.from(person)
		.where(eq(person.id, entry.personId));
	return owner ? { entry, owner } : null;
}

/** The month a document covers, from the first-of-month date it is filed under. */
const monthOf = (periodOn: string | null) => (periodOn ? periodOn.slice(0, 7) : null);

/**
 * The payslip already on this person's shelf that IS this file.
 *
 * A month can hold more than one payslip — two jobs are two slips — and an
 * upload only ever adds. That is right for two employers and wrong for
 * the same slip dropped in twice: a second upload mints a second document id,
 * which is a second row by definition, and the month then reports double pay.
 *
 * The bytes decide, not the figures. Two jobs paying the same amount in the
 * same month are a real arrangement and must never be merged into one, while
 * the same file is the same file whatever the browser called it.
 *
 * Scoped to this person's payslips by TYPE, not by shelf: shelves are rows a
 * household may rename, move or delete, and a renamed shelf must not unhook the
 * salary tracker. The same PDF filed for two people is two statements, and a
 * tax attachment is not a payslip.
 *
 * Deliberately blind to who is asking, and no reader-shaped filter may be
 * added here. A slip already on the shelf is a slip whose bytes are already
 * there: hiding it from this match would make the next upload file a second
 * document and a second salary entry for the same month, and the month would
 * report double pay — which is the failure content matching exists to prevent.
 * Who may upload for whom is a question about the actor, not about the bytes,
 * and it is answered where the actor is known: the `addPayslip` and
 * `addPayslips` actions refuse anyone but the slip's own person or an admin.
 */
export async function payslipMatchingContent(
	personId: string,
	contentHash: string,
	handle: Db = db
): Promise<{ id: string; periodMonth: string | null } | null> {
	const asPayslip = (...where: (SQL | undefined)[]) =>
		handle
			.select({
				id: document.id,
				storedName: document.storedName,
				periodOn: document.periodOn
			})
			.from(document)
			.innerJoin(documentLink, eq(documentLink.documentId, document.id))
			.where(and(eq(documentLink.targetId, personId), eq(document.type, 'payslip'), ...where));

	// The steady-state answer, and the reason `content_hash` carries an index.
	const [known] = await asPayslip(eq(document.contentHash, contentHash)).limit(1);
	if (known) return { id: known.id, periodMonth: monthOf(known.periodOn) };

	// Only then the slips filed before there was a column to hold a hash. They
	// are fingerprinted here rather than by a migration nobody upgrading would
	// have run — a shrinking set, read together and written back together, so
	// the set converges after one upload and this pass then finds nothing.
	const unhashed = await asPayslip(isNull(document.contentHash), isNotNull(document.storedName));
	if (unhashed.length === 0) return null;

	const hashed = await Promise.all(
		unhashed.map(async (row) => ({ row, hash: await hashStoredUpload(row.storedName ?? '') }))
	);
	// A file that has gone missing cannot be matched against, and is left
	// unhashed rather than marked — a restored volume is picked up next time.
	await Promise.all(
		hashed
			.filter((h) => h.hash !== null)
			.map((h) =>
				handle.update(document).set({ contentHash: h.hash }).where(eq(document.id, h.row.id))
			)
	);
	const match = hashed.find((h) => h.hash === contentHash);
	return match ? { id: match.row.id, periodMonth: monthOf(match.row.periodOn) } : null;
}

/**
 * Move the statement a re-uploaded slip produced to the month this upload says.
 *
 * The same file cannot be two statements, so a re-upload that names a different
 * month RESTATES the row rather than adding one beside it. Without this the
 * entry keeps the month it was first filed under and the correction lands as a
 * second row — the very thing recognising the file was supposed to prevent.
 */
export async function restateSlipMonth(
	personId: string,
	documentId: string,
	periodMonth: string,
	handle: Db = db
): Promise<void> {
	await handle
		.update(salaryEntry)
		.set({ periodMonth })
		.where(and(eq(salaryEntry.personId, personId), eq(salaryEntry.documentId, documentId)));
}

/**
 * File the DOCUMENT side of a payslip: a new one, or the one already there.
 *
 * Both upload actions wrote this by hand and had already drifted — the name
 * format, the shelf, how `ext` is derived and the first-of-month `periodOn`
 * convention lived in two places, and `content_hash` had to be remembered in
 * both. A third spelling sat in the re-file path. One function, so the next
 * column on a payslip document is a one-site edit.
 *
 * `existingId` is the slip this upload was recognised as: its document is
 * restated in place, statement included, rather than a second one being made.
 */
export async function filePayslipDocument(
	input: {
		personId: string;
		subject: string;
		periodMonth: string;
		storedName: string | null;
		contentHash: string | null;
		existingId?: string;
	},
	handle: Db = db
): Promise<string> {
	const { personId, subject, periodMonth, storedName, contentHash } = input;
	const name = `Payslip ${periodMonth} · ${subject}`;
	const periodOn = `${periodMonth}-01`;

	if (input.existingId) {
		const existingId = input.existingId;
		await handle.transaction(async (tx) => {
			await restateSlipMonth(personId, existingId, periodMonth, tx);
			await tx.update(document).set({ name, periodOn }).where(eq(document.id, existingId));
		});
		return existingId;
	}

	const documentId = uuidv7();
	await handle.transaction(async (tx) => {
		// Finance is where a payslip lives now; `type` is what the tracker reads.
		// The two are orthogonal on purpose — a household may move this document
		// to a shelf of its own and the month still counts.
		//
		// Routed through the shared aggregate rather than a hand-written insert,
		// so the name format, the shelf, `ext`, the first-of-month `periodOn`
		// and `content_hash` stay in one place instead of drifting across it.
		await insertDocumentAggregate(
			{
				id: documentId,
				name,
				shelfId: await systemShelfId(SYSTEM_SHELF_KEYS.incomeTax, tx),
				type: 'payslip',
				storedName,
				ext: storedName ? (storedName.split('.').pop() ?? 'pdf').toUpperCase() : 'PDF',
				addedOn: new Date().toISOString().slice(0, 10),
				expiresOn: null,
				expiryVerb: 'expires',
				periodOn,
				contentHash,
				targetIds: [personId],
				tagNames: []
			},
			tx
		);
	});
	// After the commit, never inside it: a queued job pointing at a document
	// the transaction went on to roll back is work with nothing to read.
	await enqueueExtraction(documentId, handle);
	return documentId;
}

/** Every month recorded for a person, for salaryStats(). */
export function salaryMonths(personId: string, handle: Db = db) {
	return handle.select().from(salaryEntry).where(eq(salaryEntry.personId, personId));
}

/**
 * The employer, as a key that survives the noise a statement carries.
 *
 * Bank descriptions vary between months — a reference number, a period, a
 * changing case — so matching on the raw string would ask the same question
 * every payday. Letters and digits only, lowercased.
 */
export function attributionKey(counterparty: string): string {
	const words = counterparty
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim()
		.split(' ')
		.filter(Boolean);

	// A trailing run of bare numbers is never part of an employer's name: it is
	// the constant symbol the bank glued on ("MSD CZECH REPUBLIC S 0138"), or
	// the period the description carries ("… 07/2026"). Left in, one employer
	// grows a new key every time the bank changes its mind, and the household is
	// asked whose pay it is all over again.
	//
	// Only from the END, so "Sodexo 24 Prague" keeps its number. A name that is
	// nothing BUT numbers empties, which is the honest result: there is nothing
	// there to recognise an employer by next month.
	while (words.length > 0 && /^\d+$/.test(words[words.length - 1])) words.pop();
	return words.join(' ');
}

/**
 * Whose salary a payment is.
 *
 * An account with an owner answers it outright. A joint account has to be
 * asked — once per employer, remembered here afterwards.
 */
export async function attributeSalary(
	input: { accountOwnerPersonId: string | null; counterparty: string | null; accountId: string },
	// Reads only, so any handle will do. Widened from `Db` for the briefing,
	// which asks the same question over a read-only handle and must get the same
	// answer rather than a second spelling of this rule.
	handle: Queryable = db
): Promise<{ personId: string } | { personId: null; askFor: string | null }> {
	if (input.accountOwnerPersonId) return { personId: input.accountOwnerPersonId };

	const all = await handle.select().from(salaryAttribution);
	return matchAttribution(input, all);
}

/** One learned attribution, as much of it as matching needs. */
export interface LearnedAttribution {
	matchKey: string;
	personId: string;
	accountId: string | null;
}

/**
 * The same rule without the query, so a screen asking it about fifty rows
 * reads the table once instead of fifty times — and asks exactly the question
 * `attributeSalary` asks, rather than a second spelling of it.
 */
export function matchAttribution(
	input: { accountOwnerPersonId: string | null; counterparty: string | null; accountId: string },
	all: LearnedAttribution[]
): { personId: string } | { personId: null; askFor: string | null } {
	if (input.accountOwnerPersonId) return { personId: input.accountOwnerPersonId };

	const key = input.counterparty ? attributionKey(input.counterparty) : '';
	if (!key) return { personId: null, askFor: null };

	// A key learned before trailing numbers were stripped still carries them.
	// Folding it again is the same rule applied once more, and it is what
	// keeps a rule learned last year matching this year's payslip.
	const folded = all.map((row) => ({ ...row, matchKey: attributionKey(row.matchKey) }));

	// A stored key matches when it is a PREFIX of what arrived: even with the
	// trailing code stripped, a description can carry more than the name.
	//
	// A minimum length keeps that from becoming a wildcard: a two-letter key
	// would attach itself to half the ledger.
	const learned = folded.filter(
		(row) =>
			row.matchKey.length >= MIN_KEY && (key === row.matchKey || key.startsWith(row.matchKey + ' '))
	);

	// An attribution naming this account beats one that names none: a household
	// where both people are paid by the same employer is exactly the case a
	// key-only match would get wrong.
	const bySpecificity = [...learned].sort((a, b) => b.matchKey.length - a.matchKey.length);
	const forAccount = bySpecificity.find((row) => row.accountId === input.accountId);
	const forAny = bySpecificity.find((row) => row.accountId === null);
	const match = forAccount ?? forAny;
	return match ? { personId: match.personId } : { personId: null, askFor: key };
}

/** Remember the answer, so the question is asked once per employer. */
export async function rememberAttribution(
	input: { matchKey: string; personId: string; accountId?: string | null },
	handle: Db = db
): Promise<void> {
	const key = attributionKey(input.matchKey);
	if (!key) return;
	// Every spelling of this key goes, including one learned before trailing
	// numbers were stripped: deleted by the new spelling alone, the old row
	// would stay behind for good.
	const stale = (
		await handle
			.select({ id: salaryAttribution.id, matchKey: salaryAttribution.matchKey })
			.from(salaryAttribution)
	)
		.filter((row) => attributionKey(row.matchKey) === key)
		.map((row) => row.id);
	if (stale.length > 0)
		await handle.delete(salaryAttribution).where(inArray(salaryAttribution.id, stale));
	await handle.insert(salaryAttribution).values({
		id: uuidv7(),
		matchKey: key,
		personId: input.personId,
		accountId: input.accountId ?? null
	});
}
