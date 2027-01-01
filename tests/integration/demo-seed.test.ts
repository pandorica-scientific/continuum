// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Every document the demo seeds must have real bytes on the volume, a hash
 * of those bytes, links to whatever it is about, an extraction job waiting,
 * and not one value that came from the machine the demo happens to run on —
 * otherwise the viewer, search-by-contents, receipts, restricted documents
 * and the archived-subject rules all render empty on the one instance built
 * to show them.
 *
 * The seed reads the module-level `db` singleton and the upload directory out
 * of `$app/env/private`, so both must be pointed at this harness — and the
 * same mock records WHICH environment variables the seed touched, which is
 * how "fictional data only" is proved rather than asserted.
 */
import { mkdtempSync, readdirSync } from 'node:fs';
import { listShelves } from '#lib/server/documents/shelves.ts';
import { loadDossier } from '#lib/server/documents/dossier-load.ts';
import { loadQueue } from '#lib/server/documents/queue-load.ts';
import { rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { asc, eq, inArray } from 'drizzle-orm';
import {
	account,
	document,
	documentIdentity,
	documentLink,
	entity,
	importFile,
	job,
	person,
	property,
	salaryEntry,
	shelf,
	subject,
	tagLink,
	tenancy,
	transaction
} from '#lib/server/db/schema/index.ts';
import { SUGGESTED_LAYOUT } from '#lib/overview/panels.ts';
import { seedBanks, seedCategories } from '#lib/server/categorize/index.ts';
import { generateEvents } from '#lib/server/calendar/index.ts';
import { listSubjects } from '#lib/server/documents/subjects.ts';
import { documentsAbout } from '#lib/server/documents/targets.ts';
import { listOrganisations } from '#lib/server/organisations/mutations.ts';
import { engagementSpan, engagementsFor } from '#lib/server/organisations/engagements.ts';
import { hashBytes, readUpload } from '#lib/server/system/files.ts';
import { seedDemo } from '#lib/server/system/demo.ts';
import { getHomeConfig } from '#lib/server/home/index.ts';
import { ALL_MIGRATIONS, startPostgres, type Harness, type TestDb } from './harness';

// Recorded, not just proxied: the seed must read no environment variable
// beyond the ones it has always read, and the only way to prove that is to
// watch every read as it happens.
const { envKeysRead } = vi.hoisted(() => ({ envKeysRead: new Set<string>() }));

vi.mock('$app/env/private', async () =>
	(await import('../live-env')).liveEnv((key) => envKeysRead.add(key))
);

/** A value nothing in a demo PDF may ever contain. */
const SENTINEL = 'ENV-SENTINEL-must-never-reach-a-demo-page';

let harness: Harness;
let testDb: TestDb;
let previousUrl: string | undefined;
let previousUploadDir: string | undefined;
let uploadDir: string;
/** The environment the SEED read, snapshotted before the assertions read more. */
let seedEnvReads: Set<string>;

const today = new Date().toISOString().slice(0, 10);
const thisYear = Number(today.slice(0, 4));

beforeAll(async () => {
	previousUrl = process.env.DATABASE_URL;
	previousUploadDir = process.env.UPLOAD_DIR;
	harness = await startPostgres('demo-seed', { max: 1 });
	process.env.DATABASE_URL = harness.url;
	// A directory of its own, so counting what the seed wrote counts nothing else.
	uploadDir = mkdtempSync(join(resolve('scratch-workspace'), 'demo-seed-uploads-'));
	process.env.UPLOAD_DIR = uploadDir;
	process.env.DEMO_SEED_SENTINEL = SENTINEL;

	await harness.applyMigrations(ALL_MIGRATIONS);
	testDb = harness.db;
	// What `boot()` does before it reaches the demo: the category rows the
	// seeded transactions carry a foreign key into, and the bank rows the
	// accounts name.
	await seedCategories();
	await seedBanks();

	envKeysRead.clear();
	await seedDemo();
	seedEnvReads = new Set(envKeysRead);
}, 300_000);

afterAll(async () => {
	await harness?.stop();
	if (previousUrl === undefined) delete process.env.DATABASE_URL;
	else process.env.DATABASE_URL = previousUrl;
	if (previousUploadDir === undefined) delete process.env.UPLOAD_DIR;
	else process.env.UPLOAD_DIR = previousUploadDir;
	delete process.env.DEMO_SEED_SENTINEL;
	if (uploadDir) await rm(uploadDir, { recursive: true, force: true });
});

/** Every document the seed filed. */
const seededDocuments = () => testDb.select().from(document);

/** One document's text layer, read the way extraction reads it. */
async function pdfText(storedName: string): Promise<string> {
	const bytes = await readUpload(storedName);
	if (!bytes) throw new Error(`No file on the volume for ${storedName}.`);
	const mupdf = await import('mupdf');
	const pdf = mupdf.Document.openDocument(bytes, 'application/pdf');
	let text = '';
	for (let page = 0; page < pdf.countPages(); page++) {
		text += pdf.loadPage(page).toStructuredText().asText();
	}
	return text;
}

/** The documents of one type, newest first is irrelevant — there are few. */
const ofType = (docs: (typeof document.$inferSelect)[], type: string) =>
	docs.filter((d) => d.type === type);

/** What a document is filed against, as ids. */
async function targetsOf(documentId: string): Promise<string[]> {
	const rows = await testDb
		.select({ targetId: documentLink.targetId })
		.from(documentLink)
		.where(eq(documentLink.documentId, documentId));
	return rows.map((r) => r.targetId);
}

describe('the demo seed', () => {
	it('gives every document real bytes and a hash of those bytes', async () => {
		const docs = await seededDocuments();
		expect(docs.length).toBeGreaterThan(0);
		for (const doc of docs) {
			expect(doc.storedName, `${doc.name} has no file`).not.toBeNull();
			expect(doc.contentHash, `${doc.name} has no hash`).not.toBeNull();
			const bytes = await readUpload(doc.storedName!);
			expect(bytes, `${doc.name} has no bytes on the volume`).not.toBeNull();
			expect(hashBytes(bytes!)).toBe(doc.contentHash);
			// A real PDF, and a small one: the demo ships twenty-odd of these.
			expect(new TextDecoder().decode(bytes!.slice(0, 5))).toBe('%PDF-');
			expect(bytes!.length).toBeLessThan(20_000);
		}
	});

	it('queues an extraction job for every document and runs none of them', async () => {
		const docs = await seededDocuments();
		const jobs = await testDb.select().from(job).where(eq(job.kind, 'extract_text'));
		expect(jobs).toHaveLength(docs.length);
		expect(new Set(jobs.map((j) => j.subjectId))).toEqual(new Set(docs.map((d) => d.id)));
		for (const queued of jobs) expect(queued.state).toBe('queued');
	});

	it('files a document against every kind of record the model has', async () => {
		const kinds = await testDb
			.selectDistinct({ kind: entity.kind })
			.from(documentLink)
			.innerJoin(entity, eq(entity.id, documentLink.targetId));
		const found = new Set(kinds.map((k) => k.kind));
		for (const kind of ['person', 'property', 'tenancy', 'account', 'transaction', 'subject']) {
			expect(found, `nothing is filed against a ${kind}`).toContain(kind);
		}
	});

	it('records twelve payslips and links the ones a bank credit paid', async () => {
		const docs = await seededDocuments();
		const payslips = ofType(docs, 'payslip');
		expect(payslips).toHaveLength(12);

		const [jana] = await testDb.select().from(person).where(eq(person.role, 'admin'));
		for (const slip of payslips) expect(await targetsOf(slip.id)).toContain(jana.id);

		const entries = await testDb.select().from(salaryEntry);
		expect(entries.filter((e) => e.documentId !== null)).toHaveLength(12);

		// A payslip whose month also holds a bank credit carries a visible link
		// to that credit; the credit must be recorded first for the slip to
		// claim its row, rather than leaving two rows for the month.
		const merged = entries.filter((e) => e.documentId !== null && e.transactionId !== null);
		expect(merged.length).toBeGreaterThan(0);
		for (const entry of merged) {
			expect(await targetsOf(entry.documentId!)).toContain(entry.transactionId);
		}
	});

	it('files the lease on the tenancy and reminds for it once', async () => {
		const docs = await seededDocuments();
		const [lease] = ofType(docs, 'contract');
		const [only] = await testDb.select().from(tenancy);
		expect(await targetsOf(lease.id)).toContain(only.id);
		expect(lease.expiresOn).toBe(only.endsOn);
		expect(lease.expiryVerb).toBe('renews');

		// The tenancy owns the date, so the lease document adds no second event
		// of its own on the same day. Bound events only — the monthly reminder
		// is not bound to a record.
		const events = await generateEvents(
			`${Number(today.slice(0, 4)) - 1}-01-01`,
			'2099-01-01',
			testDb
		);
		const onEnd = events.filter((e) => e.date === only.endsOn && e.binding !== null);
		expect(onEnd).toHaveLength(1);
		expect(onEnd[0].binding?.table).toBe('tenancy');
		expect(events.some((e) => e.binding?.rowId === lease.id)).toBe(false);
	});

	it('files a run of statements per current account, with one month missing', async () => {
		// A run rather than a single statement, and one month deliberately absent:
		// the Statements shelf exists to show a month that never arrived, and a
		// ribbon with one band on it demonstrates nothing. Every statement carries
		// the months it covers, because the demo writes no import to derive them
		// from and the ribbon reads the column rather than the name.
		const docs = await seededDocuments();
		const accounts = await testDb.select().from(account);
		const statements = ofType(docs, 'bank_statement');
		expect(statements.length).toBeGreaterThan(2);

		for (const statement of statements) {
			expect(statement.periodOn, statement.name).not.toBeNull();
			expect(statement.periodEndOn, statement.name).not.toBeNull();
		}

		const linked = new Set((await Promise.all(statements.map((s) => targetsOf(s.id)))).flat());
		for (const current of accounts.filter((a) => a.kind === 'current')) {
			expect(linked).toContain(current.id);
		}

		// The gap. Whichever account has a run of months, one of them is not
		// filed — and nothing marks it as missing, which is how a real month goes
		// astray.
		const months = statements
			.map((s) => s.periodOn)
			.filter((day): day is string => day !== null)
			.sort();
		const span =
			(Number(months[months.length - 1].slice(0, 4)) - Number(months[0].slice(0, 4))) * 12 +
			(Number(months[months.length - 1].slice(5, 7)) - Number(months[0].slice(5, 7))) +
			1;
		expect(span).toBeGreaterThan(new Set(months).size);

		const [report] = ofType(docs, 'broker_report');
		const brokerage = accounts.filter((a) => a.kind === 'brokerage');
		expect(brokerage).toHaveLength(1);
		expect(await targetsOf(report.id)).toContain(brokerage[0].id);

		// The demo writes its transactions directly rather than running an
		// import, so there is no `import_file` row for a statement to be keyed to.
		expect(await testDb.select().from(importFile)).toHaveLength(0);
	});

	it('gives the demo an employer with a promotion behind it', async () => {
		// Two role periods, one person. A single-period fixture never exercises
		// the case that matters — the span must keep reporting the ORIGINAL start
		// after a promotion, or the years before it stop being counted as missing.
		const orgs = await listOrganisations(testDb);
		const employer = orgs.find((o) => o.kind === 'employer');
		expect(employer).toBeDefined();
		expect(employer!.peopleCount, 'a promotion is not a second colleague').toBe(1);

		const roles = await engagementsFor(employer!.id, testDb);
		expect(roles).toHaveLength(2);
		const span = engagementSpan(roles);
		expect(span.endsOn, 'an open period means the employment is current').toBeNull();

		// And it reaches back past the earliest payslip, which is the whole point
		// of the fixture: a lane can only show a year with nothing filed in it if
		// the relationship began before the paper did.
		const [earliest] = await testDb
			.select({ periodOn: document.periodOn })
			.from(document)
			.where(eq(document.type, 'payslip'))
			.orderBy(asc(document.periodOn))
			.limit(1);
		expect(span.startsOn! < earliest.periodOn!).toBe(true);
	});

	it('files every payslip against that employer', async () => {
		const orgs = await listOrganisations(testDb);
		const employer = orgs.find((o) => o.kind === 'employer')!;
		const filed = await documentsAbout(employer.id, testDb);
		expect(filed.filter((d) => d.type === 'payslip')).toHaveLength(12);
	});

	it('gives the tax office no role and no start, which is a real case', async () => {
		// An office a household has simply always dealt with. The span has to
		// survive having nothing to measure.
		const orgs = await listOrganisations(testDb);
		const authority = orgs.find((o) => o.kind === 'authority')!;
		const roles = await engagementsFor(authority.id, testDb);
		expect(roles).toHaveLength(1);
		expect(engagementSpan(roles)).toEqual({ startsOn: null, endsOn: null });
	});

	it('files three receipts on transactions, each printing a variable symbol', async () => {
		const docs = await seededDocuments();
		// The three filed against a PAYMENT. The demo also seeds a boiler receipt,
		// which is one object's paperwork on the Inventory shelf and has no
		// transaction behind it.
		const receipts = ofType(docs, 'receipt').filter((r) => r.name.startsWith('Receipt ·'));
		expect(receipts).toHaveLength(3);

		const transactions = await testDb.select({ id: transaction.id }).from(transaction);
		const transactionIds = new Set(transactions.map((t) => t.id));
		for (const receipt of receipts) {
			const targets = await targetsOf(receipt.id);
			expect(targets.some((t) => transactionIds.has(t))).toBe(true);
			// Search-by-identifier needs something to find, and a variable symbol
			// is what a Czech receipt is looked up by.
			expect(await pdfText(receipt.storedName!)).toMatch(/VS \d{6,}/);
		}

		const shelves = await testDb.select().from(shelf);
		const keyOf = (shelfId: string) => shelves.find((s) => s.id === shelfId)?.key;
		const onShelf = receipts.map((r) => keyOf(r.shelfId)).sort();
		expect(onShelf).toEqual(['inbox', 'inbox', 'inventory']);
	});

	it('files an insurance policy that renews soon, on the flat', async () => {
		const docs = await seededDocuments();
		const [policy] = ofType(docs, 'insurance_policy');
		expect(policy.expiryVerb).toBe('renews');
		const properties = await testDb.select({ id: property.id }).from(property);
		const targets = await targetsOf(policy.id);
		expect(properties.some((p) => targets.includes(p.id))).toBe(true);
		const days = Math.round(
			(new Date(policy.expiresOn!).getTime() - new Date(today).getTime()) / 86400000
		);
		expect(days).toBeGreaterThan(30);
		expect(days).toBeLessThanOrEqual(60);
	});

	it('fills in what the identity cards say on their faces', async () => {
		// The wallet draws its artwork, its flag and its kind from these, so a
		// demo seed that filed the paper and left the fields empty would show
		// generic cards and demonstrate nothing.
		const rows = await testDb.select().from(documentIdentity);
		expect(rows).toHaveLength(3);

		const kinds = rows.map((r) => r.kind).sort();
		expect(kinds).toEqual(['id_card', 'passport', 'passport']);
		for (const row of rows) {
			expect(row.country).toBe('CZ');
			expect(row.number).toBeTruthy();
			expect(row.issuedOn).toBeTruthy();
			expect(row.issuer).toBeTruthy();
		}
	});

	it('gives one passport an expiry too close to travel on', async () => {
		// The case the Trips readiness block exists to catch: valid on the day,
		// and refused at the desk anyway, because most borders want six months
		// beyond the day somebody comes home. Without it the demo shows only
		// green pills and the block reads as decoration.
		const rows = await testDb.select().from(documentIdentity);
		const passports = rows.filter((row) => row.kind === 'passport');
		const expiries = await Promise.all(
			passports.map(async (row) => {
				const [doc] = await testDb
					.select({ expiresOn: document.expiresOn })
					.from(document)
					.where(eq(document.id, row.documentId));
				return doc.expiresOn!;
			})
		);
		const sixMonths = new Date();
		sixMonths.setUTCMonth(sixMonths.getUTCMonth() + 6);
		const horizon = sixMonths.toISOString().slice(0, 10);

		expect(expiries.some((day) => day > today && day < horizon)).toBe(true);
		// And one that is nowhere near, so the block shows both readings.
		expect(expiries.some((day) => day > horizon)).toBe(true);
	});

	it('files three identity documents, so the wallet holds more than one card', async () => {
		// A wallet worth looking at holds more than one card, and an empty
		// Identity shelf says nothing about what it is for.
		const docs = await seededDocuments();
		const identity = docs.filter((d) => d.type === 'id_document');
		expect(identity).toHaveLength(3);
	});

	it('seeds an archived Car holding past-dated paper, and a Dog holding current paper', async () => {
		const subjects = await listSubjects(testDb);
		const car = subjects.find((s) => s.name === 'Car');
		const dog = subjects.find((s) => s.name === 'Dog');
		expect(car).toBeDefined();
		expect(dog).toBeDefined();
		expect(car!.archivedAt).not.toBeNull();
		expect(car!.activeTo).not.toBeNull();
		expect(car!.activeTo! < today).toBe(true);
		expect(dog!.archivedAt).toBeNull();

		const docs = await seededDocuments();
		// By name: the demo seeds a boiler warranty too, and which of the two
		// comes back first is not a fact worth depending on.
		const warranty = ofType(docs, 'warranty').find((w) => w.name.startsWith('Warranty ·'))!;
		expect(await targetsOf(warranty.id)).toContain(car!.id);
		// Past-dated on purpose: an archived subject's paper has to read as
		// history rather than as an expiry somebody forgot.
		expect(warranty.expiresOn! < today).toBe(true);

		// By name: the demo also seeds inspection certificates on the vehicle and
		// property cards, and which comes back first is not a fact worth
		// depending on.
		const certificate = ofType(docs, 'certificate').find((c) =>
			c.name.startsWith('Vaccination certificate')
		)!;
		expect(await targetsOf(certificate.id)).toContain(dog!.id);
		expect(certificate.expiresOn! > today).toBe(true);
	});

	it('tags a few documents, so the tags screen has paper on it', async () => {
		const docs = await seededDocuments();
		const tagged = await testDb
			.select({ targetId: tagLink.targetId })
			.from(tagLink)
			.where(
				inArray(
					tagLink.targetId,
					docs.map((d) => d.id)
				)
			);
		expect(new Set(tagged.map((t) => t.targetId)).size).toBeGreaterThanOrEqual(2);
	});

	it('prints no value that came out of the environment', async () => {
		// Every environment value long enough to be recognisable if it leaked,
		// plus a sentinel planted before the seed ran so the assertion is not
		// only as good as this machine's environment happens to be.
		const forbidden = [
			SENTINEL,
			...Object.values(process.env).filter(
				(value): value is string => typeof value === 'string' && value.length >= 8
			)
		];
		const docs = await seededDocuments();
		for (const doc of docs) {
			const text = await pdfText(doc.storedName!);
			// A text layer, so search-by-contents works with no OCR at all.
			expect(text.trim().length, `${doc.name} has no text layer`).toBeGreaterThan(20);
			for (const value of forbidden) {
				expect(text, `${doc.name} prints an environment value`).not.toContain(value);
			}
		}
	});

	it('reads only the environment the demo has always read', () => {
		expect([...seedEnvReads].sort()).toEqual(
			[...seedEnvReads].filter((key) => key === 'UPLOAD_DIR' || key === 'DATABASE_URL').sort()
		);
	});

	// A person with no stored layout is treated as somebody who has never been
	// here, and is shown the picker instead of a board. That is right for a real
	// install and wrong for the demo: the first screenshot anybody takes would
	// be of an empty grid asking them to choose.
	it('hands both demo people a board rather than the first-run picker', async () => {
		const people = await testDb.select({ layout: person.overviewLayout }).from(person);
		expect(people).toHaveLength(2);
		for (const who of people) {
			expect(who.layout).toHaveLength(4);
			expect(who.layout).toEqual(SUGGESTED_LAYOUT);
		}
	});

	// Same reasoning as the board above, for the one screen that switches
	// something in the house rather than recording it: a demo that opens on a
	// credentials form shows none of what that screen is for.
	it('connects the demo smart home to the lived-in flat', async () => {
		const config = await getHomeConfig(testDb);
		expect(config?.kind).toBe('demo');

		const [lived] = await testDb
			.select({ id: property.id })
			.from(property)
			.where(eq(property.kind, 'lived'));
		// The screen only accepts a lived-in property, and reads no meter from a
		// flat somebody else lives in.
		expect(config?.meterPropertyId).toBe(lived.id);
	});

	it('does nothing at all on an instance that already has people', async () => {
		const before = {
			people: (await testDb.select().from(person)).length,
			documents: (await seededDocuments()).length,
			subjects: (await testDb.select().from(subject)).length,
			files: readdirSync(uploadDir).length
		};
		await seedDemo();
		expect({
			people: (await testDb.select().from(person)).length,
			documents: (await seededDocuments()).length,
			subjects: (await testDb.select().from(subject)).length,
			files: readdirSync(uploadDir).length
		}).toEqual(before);
	});

	it('gives every dossier shelf a card, and every cell state somewhere on it', async () => {
		// A demo whose lanes are all green demonstrates nothing. The claim of a
		// dossier shelf is that it shows the period that never arrived, so the
		// fixture has to contain one.
		const shelves = await listShelves(testDb);
		const shelfBy = (key: string) => shelves.find((s) => s.key === key)!;

		const vehicles = await loadDossier(shelfBy('vehicles'), thisYear, testDb, today);
		const octavia = vehicles.cards.find((c) => c.name.includes('Octavia'))!;
		expect(octavia).toBeDefined();
		expect(octavia.lanes.find((l) => l.label === 'Road tax')!.gaps).toBeGreaterThan(0);
		// Every two years is one cell two columns wide, not two cells one of
		// which is always empty.
		expect(octavia.lanes.find((l) => l.label === 'Technical inspection')!.every).toBe(2);
		// A card with nothing on it is a finding too, and the stack has to show one.
		expect(vehicles.cards.some((c) => c.name.includes('PCX'))).toBe(true);

		const inventory = await loadDossier(shelfBy('inventory'), thisYear, testDb, today);
		const boiler = inventory.cards.find((c) => c.name.startsWith('Boiler'))!;
		expect(boiler.lanes.find((l) => l.label === 'Manual')!.cells[0].state).toBe('gap');
		expect(boiler.lanes.find((l) => l.label === 'Receipt')!.cells[0].state).toBe('filed');

		const property = await loadDossier(shelfBy('property'), thisYear, testDb, today);
		expect(
			property.cards.some((c) => c.lanes.some((l) => l.label === 'Boiler inspection' && l.gaps > 0))
		).toBe(true);

		// Every person has a card on a person shelf, whether or not anything is
		// filed against them: the member with no record is the finding.
		const health = await loadDossier(shelfBy('health'), thisYear, testDb, today);
		expect(health.cards.filter((c) => c.id !== null).length).toBeGreaterThanOrEqual(2);
	});

	it('files the payslips into their lane, not merely onto the employer', async () => {
		// A payslip in the card's history leaves the month it covers reading as a
		// hole, which is the one thing this shelf exists to be right about.
		// The seed files the twelve months before the current one, so the year to
		// draw is the previous month's: thisYear is empty every January.
		const payslipYear = Number(today.slice(5, 7)) === 1 ? thisYear - 1 : thisYear;
		const shelves = await listShelves(testDb);
		const incomeTax = await loadDossier(
			shelves.find((s) => s.key === 'income_tax')!,
			payslipYear,
			testDb,
			today
		);
		const employer = incomeTax.cards.find((c) => c.lanes.some((l) => l.label === 'Payslips'))!;
		const payslips = employer.lanes.find((l) => l.label === 'Payslips')!;
		expect(payslips.filed).toBeGreaterThan(0);
		expect(payslips.cells.some((c) => c.state === 'filed')).toBe(true);
	});

	it('leaves paper in the Inbox for the queue to have something to do', async () => {
		const queue = await loadQueue(testDb, today);
		expect(queue.waiting.length).toBeGreaterThan(0);
		expect(queue.current).toBe(queue.waiting[0].id);
		// Every shelf but the Inbox is offered to file onto.
		expect(queue.shelves.map((s) => s.key)).not.toContain('inbox');
	});

	it('seeds the eight shelves and none that were folded away', async () => {
		const keys = (await listShelves(testDb)).map((s) => s.key);
		for (const key of [
			'health',
			'identity',
			'inbox',
			'income_tax',
			'inventory',
			'property',
			'statements',
			'vehicles'
		])
			expect(keys, key).toContain(key);
		// Family, Tenancy and the old spellings are gone for good.
		for (const gone of ['family', 'tenancy', 'finance', 'household'])
			expect(keys, gone).not.toContain(gone);
	});

	it('makes a shelf of its own, because that is what the templates are for', async () => {
		// A Pets shelf drawing a timeline is as good as a shipped one. The dog
		// lives there rather than on Health, whose cards are the PEOPLE.
		const pets = (await listShelves(testDb)).find((s) => s.key === 'pets');
		expect(pets).toBeDefined();
		expect(pets!.template).toBe('timeline');
		expect(pets!.unit).toBe('subject');
		expect(pets!.system).toBe(false);

		const drawn = await loadDossier(pets!, thisYear, testDb, today);
		const dog = drawn.cards.find((c) => c.name === 'Dog')!;
		expect(dog).toBeDefined();
		expect(dog.history.length).toBeGreaterThan(0);
	});
});

describe('the demo health record', () => {
	it('converts every lab value it seeds, in whatever unit the lab printed', async () => {
		const rows = await harness.sql<
			{ raw_name: string; canonical_value: number | null; warnings: string[] }[]
		>`select raw_name, canonical_value, warnings from lab_result`;
		expect(rows.length).toBeGreaterThan(40);
		for (const row of rows) {
			expect(row.canonical_value, row.raw_name).not.toBeNull();
			expect(row.warnings, row.raw_name).toEqual([]);
		}
	});
});
