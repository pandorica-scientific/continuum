// SPDX-License-Identifier: AGPL-3.0-or-later
import { extname } from 'node:path';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { db, type Db } from '#lib/server/db/index.ts';
import { contact, contactLink, entity } from '#lib/server/db/schema/index.ts';
import type { EntityKind } from '#lib/enums.ts';
import { asRowId } from '#lib/ids.ts';
import { removeUpload } from '#lib/server/system/files.ts';
import { normaliseSearch } from '#lib/contacts/search.ts';

type ContactRow = typeof contact.$inferSelect;

type ContactMutationResult =
	{ ok: true; id: string } | { ok: false; status: 400 | 404; message: string };

// files.ts allows .svg, correctly — a document can be an SVG. An avatar cannot.
// /files/[name] serves uploads by direct navigation as well as inside an <img>,
// and an SVG opened directly executes its own script in this origin. Narrowing
// here rather than in files.ts keeps documents working.
const AVATAR_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp']);

/** Whether an uploaded filename may be stored as a contact avatar. */
export function isAllowedAvatar(filename: string): boolean {
	// extname() takes the LAST extension, matching saveUpload, so "a.png.svg"
	// is judged as .svg rather than slipping through on the .png.
	return AVATAR_EXT.has(extname(filename).toLowerCase());
}

/**
 * Which stored upload, if any, this edit orphans.
 *
 * Nothing else on the volume tracks avatars, so an edit that swaps or clears the
 * photo is the only chance to delete the old file. Returning null for an
 * unchanged photo is the point: an edit that only touches a phone number carries
 * the same stored name through the form, and treating that as a replacement
 * would delete the file the row still points at.
 */
export function previousPhotoToRemove(before: string | null, after: string | null): string | null {
	if (!before) return null;
	return before === after ? null : before;
}

/**
 * The folded haystack, as one expression.
 *
 * Written once here rather than at each call site because it must stay
 * character-for-character identical to the expression the index in
 * 0036_contact_search.sql was built on. A predicate that differs by so much as a
 * coalesce cannot use the index — Postgres will not error, it will just fall
 * back to a sequential scan, which looks like nothing at all until the table is
 * large.
 */
const foldedHaystack = sql`to_tsvector('simple', public.contact_fold(coalesce(${contact.name}, '') || ' ' || coalesce(${contact.organisation}, '')))`;

/**
 * Contacts, newest search first.
 *
 * An empty term lists everyone rather than nobody: the screen opens on the full
 * address book, and typing narrows it.
 */
export async function listContacts(query = ''): Promise<ContactRow[]> {
	const term = normaliseSearch(query);
	if (!term) return db.select().from(contact).orderBy(asc(contact.name));

	// The term is folded in TypeScript and handed over already normalised, so the
	// two sides agree by construction. tests/unit/contacts.test.ts pins the SQL
	// fold against the TypeScript one so they cannot drift apart.
	return db
		.select()
		.from(contact)
		.where(sql`${foldedHaystack} @@ plainto_tsquery('simple', ${term})`)
		.orderBy(asc(contact.name));
}

export interface ContactInput {
	name: string;
	photo: string | null;
	organisation: string | null;
	jobTitle: string | null;
	phone: string | null;
	email: string | null;
	address: string | null;
	notes: string | null;
	category: string | null;
}

/** Empty and whitespace-only optional fields are stored as null, not ''. Two
 *  spellings of "nothing here" would make every query check for both. */
function blankToNull(value: string | null): string | null {
	const trimmed = value?.trim() ?? '';
	return trimmed === '' ? null : trimmed;
}

function normaliseInput(input: ContactInput): ContactInput {
	return {
		name: input.name.trim(),
		photo: input.photo,
		organisation: blankToNull(input.organisation),
		jobTitle: blankToNull(input.jobTitle),
		phone: blankToNull(input.phone),
		email: blankToNull(input.email),
		address: blankToNull(input.address),
		notes: blankToNull(input.notes),
		category: blankToNull(input.category)
	};
}

export async function createContact(
	id: string,
	input: ContactInput
): Promise<ContactMutationResult> {
	const values = normaliseInput(input);
	if (!values.name) return { ok: false, status: 400, message: 'A contact needs a name.' };

	await db.insert(contact).values({ id, ...values });
	return { ok: true, id };
}

export async function updateContact(
	id: string,
	input: ContactInput
): Promise<ContactMutationResult> {
	const values = normaliseInput(input);
	if (!values.name) return { ok: false, status: 400, message: 'A contact needs a name.' };

	const [existing] = await db.select().from(contact).where(eq(contact.id, id)).limit(1);
	if (!existing) return { ok: false, status: 404, message: 'Contact not found.' };

	await db
		.update(contact)
		.set({ ...values, updatedAt: new Date() })
		.where(eq(contact.id, id));

	// After the row commits, never before: if the update fails, the old file is
	// still what the row points at and deleting it first would leave a contact
	// referencing nothing.
	const orphan = previousPhotoToRemove(existing.photo, values.photo);
	if (orphan) await removeUpload(orphan);

	return { ok: true, id };
}

/** What a contact is attached to. One array per link table, ids only. */
export interface ContactLinks {
	tenancyIds: string[];
	propertyIds: string[];
	loanIds: string[];
	accountIds: string[];
}

export const emptyLinks = (): ContactLinks => ({
	tenancyIds: [],
	propertyIds: [],
	loanIds: [],
	accountIds: []
});

/**
 * The kinds of record the contact form edits links to, each with the bucket it
 * posts them in. One list, read by the load and by the save, so the two cannot
 * disagree about which links a save is allowed to replace.
 */
const EDITED_KINDS = {
	tenancy: 'tenancyIds',
	property: 'propertyIds',
	loan: 'loanIds',
	account: 'accountIds'
} as const satisfies Partial<Record<EntityKind, keyof ContactLinks>>;

const editedKinds = Object.keys(EDITED_KINDS) as (keyof typeof EDITED_KINDS)[];

/**
 * Replace this contact's links of the kinds the form edits, in one transaction.
 *
 * Delete-then-insert rather than a diff: the sets are a handful of ids, and
 * computing a minimal patch would be more code with more ways to leave a stale
 * row behind.
 *
 * Only those kinds, though. A contact can be linked to anything that is an
 * entity — a trip or an idea (over the API, or carried across when an idea is
 * promoted), an organisation, a bottle — and this form neither shows nor posts
 * those, so deleting every link and putting back what it posted wiped them on
 * every save. For the same reason an id goes back only into the kind it was
 * posted as: one naming anything else would be a link this form could never
 * take away again.
 */
export async function replaceContactLinks(
	id: string,
	links: ContactLinks,
	handle: Db = db
): Promise<void> {
	const posted = editedKinds.flatMap((kind) =>
		links[EDITED_KINDS[kind]].map((targetId) => ({ kind, targetId: asRowId(targetId) }))
	);

	await handle.transaction(async (tx) => {
		await tx
			.delete(contactLink)
			.where(
				and(
					eq(contactLink.contactId, id),
					inArray(
						contactLink.targetId,
						tx.select({ id: entity.id }).from(entity).where(inArray(entity.kind, editedKinds))
					)
				)
			);
		if (posted.length === 0) return;

		const kinds = await tx
			.select({ id: entity.id, kind: entity.kind })
			.from(entity)
			.where(
				inArray(
					entity.id,
					posted.map((link) => link.targetId)
				)
			);
		const kindOf = new Map(kinds.map((row) => [row.id, row.kind]));
		const targetIds = [
			...new Set(
				posted
					.filter((link) => kindOf.get(link.targetId) === link.kind)
					.map((link) => link.targetId)
			)
		];
		if (targetIds.length > 0) {
			await tx
				.insert(contactLink)
				.values(targetIds.map((targetId) => ({ contactId: id, targetId })));
		}
	});
}

/** Every link row, grouped by contact id, for rendering the list in one pass. */
export async function loadContactLinks(): Promise<Map<string, ContactLinks>> {
	// One query where there were four. The kind comes from `entity`, which is
	// what lets a single table serve every sort of target — and it is authoritative
	// rather than inferred, because the concrete tables carry a composite foreign
	// key into (id, kind).
	const rows = await db
		.select({
			contactId: contactLink.contactId,
			targetId: contactLink.targetId,
			kind: entity.kind
		})
		.from(contactLink)
		.innerJoin(entity, eq(entity.id, contactLink.targetId));

	const byContact = new Map<string, ContactLinks>();
	const bucket = (contactId: string) => {
		let entry = byContact.get(contactId);
		if (!entry) byContact.set(contactId, (entry = emptyLinks()));
		return entry;
	};

	for (const row of rows) {
		// Any kind the form does not edit is a link this screen does not render.
		// Ignored rather than bucketed somewhere arbitrary, so a future kind cannot
		// show up mislabelled — and a save leaves it alone, for the same reason.
		const into = EDITED_KINDS[row.kind as keyof typeof EDITED_KINDS];
		if (into) bucket(row.contactId)[into].push(row.targetId);
	}
	return byContact;
}

export async function deleteContact(id: string): Promise<ContactMutationResult> {
	const [existing] = await db.select().from(contact).where(eq(contact.id, id)).limit(1);
	if (!existing) return { ok: false, status: 404, message: 'Contact not found.' };

	// Link rows cascade; only the upload has no foreign key to follow.
	await db.delete(contact).where(eq(contact.id, id));
	if (existing.photo) await removeUpload(existing.photo);

	return { ok: true, id };
}
