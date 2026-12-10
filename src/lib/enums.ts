// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Every closed set of values a column may hold, and the only place they live.
 *
 * Each list is used three times: to type the Drizzle column, to generate the
 * CHECK constraint that enforces it in PostgreSQL, and to build whatever the
 * screens offer. They cannot drift, because there is one of them.
 *
 * PostgreSQL `ENUM` types are deliberately NOT used. A value cannot be dropped
 * or reordered without recreating the type and every column that depends on it,
 * which is hostile to a schema meant to grow by addition. A CHECK is one DROP
 * and one ADD.
 *
 * Client-safe by construction: no imports, so this can be read by a Svelte
 * component, by `schema.ts` under drizzle-kit (which runs outside Vite and
 * cannot resolve `#lib`), and by a migration test.
 *
 * ---
 *
 * WHAT IS DELIBERATELY ABSENT, and why. A CHECK on an open set is a migration
 * every time the set grows, which is the cost this file exists to avoid.
 *
 *   account.bank, import_file.bank — `BankId` is `string` on purpose. Since
 *     routing became format-first a reader writes the FORMAT's name when the
 *     file names no issuer (`tabular`, `camt053`, `ofx`), and account creation
 *     takes `String(form.get('bank') ?? 'other')`. Constraining either would
 *     refuse the next format added.
 *   import_file.source_method — the readers' own vocabulary, which changes with
 *     parser work.
 *   category.group_key — `groupKey` is `string`; the seeded groups are a
 *     starting point, not a boundary.
 *   calendar_event.category, contact.category — user-chosen labels.
 *   broker_operation.type — the broker's vocabulary, not ours.
 */

/**
 * Everything that can be tagged, filed a document against, or linked to a
 * contact — the records that carry a row in `entity`.
 *
 * Exactly what is linked today, plus the three connectors that do the linking.
 * `category` is deliberately absent: nothing links to a category, and adding a
 * kind later is one migration, while a trigger on a table that never needed one
 * is a write on every insert forever.
 */
export const ENTITY_KINDS = [
	'person',
	'account',
	'transaction',
	'transaction_split',
	'property',
	'tenancy',
	'loan',
	'document',
	'contact',
	'tag',
	'subject',
	// A year's filing arrives as several pieces of paper — the statement, the
	// employer's income confirmation, the broker's report — so a statement has
	// to be linkable. Its attachments live in document_link like every other
	// filing rather than in a table of their own.
	'tax_statement',
	// An employer, the tax office, an insurer. A kind rather than a table of its
	// own so a document files against one through `document_link` unchanged.
	'organisation',
	// The Life records a household files paper against or attaches a contact
	// to: the booking confirmations and tickets for a trip, the receipt for a
	// bottle, the page a recipe was torn out of. A direct `document_id` on each
	// table would answer only one question ("this flight's confirmation") and
	// give tagging and contacts each their own table too.
	'trip',
	'bottle',
	'recipe',
	// An idea holds the plan somebody drew up for it — a travel planner's PDF —
	// so it is a record paper files against too. Once absent on the grounds that
	// nobody files a receipt against a maybe; a plan is exactly what a maybe has.
	'trip_idea',
	// Health records paper arrives for: the discharge letter after a visit, the
	// specialist's report on a condition, the radiologist's on an X-ray. A lab
	// report is not here — it IS one document, and points at it directly.
	'health_visit',
	'health_condition',
	'imaging_study'
] as const;

export type EntityKind = (typeof ENTITY_KINDS)[number];

export const ENUMS = {
	'person.role': ['admin', 'member'],

	// What a bearer token may do under /api. 'read' answers GET and HEAD only;
	// 'read-write' may also change rows. Set when the token is created and
	// changeable afterwards, because the token's hash is its id and nothing
	// about the raw token encodes what it is allowed to do.
	'api_token.access': ['read', 'read-write'],

	/**
	 * The parts of the household a token may be limited to: every module the
	 * Settings toggles name, plus `ledger` for the accounts, transactions,
	 * categories and rules no toggle owns, and `household` for who lives here —
	 * each person's name, birth year and citizenship, and nothing else of theirs.
	 * A table belongs to exactly one of these or to `shared` — people, tags, the
	 * entity registry — which is not grantable and so only a token that is not
	 * limited at all reaches. Written out rather than read from the module
	 * registry, because this file is loaded by drizzle-kit outside Vite;
	 * `tests/unit/api-areas.test.ts` holds the two lists together.
	 */
	'api_token.area': [
		'ledger',
		'household',
		'import',
		'property',
		'investments',
		'loans',
		'retirement',
		'salary',
		'home',
		'calendar',
		'tax',
		'documents',
		'contacts',
		'trips',
		'cookbook',
		'collections',
		'health'
	],

	'account.kind': ['current', 'savings', 'brokerage'],

	/**
	 * What a counterparty IS to the household, which is what its badge says.
	 *
	 * Not a taxonomy of institutions — five words that change what is expected
	 * of one: an employer sends payslips monthly, an authority is written to
	 * once a year, a broker reports on the year's trading, an insurer neither.
	 */
	'organisation.kind': ['employer', 'authority', 'insurer', 'broker', 'other'],

	/**
	 * How a shelf draws, in the household's words rather than the code's.
	 *
	 * Seven names, four engines: `templateEngine` in `#lib/documents/templates.ts`
	 * is the mapping, and `timeline`, `kit` and `obligations` are the dossier
	 * with a different start — which lanes a new card is seeded with, and which
	 * way its history reads. They are separate names because a household picking
	 * a template for a shelf of its own is choosing between "a kit of parts" and
	 * "a set of obligations", not between two spellings of one word.
	 */
	'shelf.template': [
		'queue',
		'wallet',
		'completeness',
		'dossier',
		'timeline',
		'kit',
		'obligations'
	],

	/**
	 * What a card on the shelf IS.
	 *
	 * A shelf is organised by one kind of thing, and a unit belongs to one shelf
	 * for the same reason a document does. `document` is the Inbox, which is
	 * organised by the paper itself because nothing about it is decided yet.
	 */
	/**
	 * What a card on a shelf IS.
	 *
	 * `account` means an account OR a loan — anything a bank numbers and sends
	 * statements about. Widened rather than split into a fifth value: the
	 * alternative was migrating the seeded `statements` shelf onto a new unit and
	 * leaving every household-built shelf on the old, narrower one.
	 */
	'shelf.unit': ['document', 'person', 'account', 'organisation', 'property', 'subject'],

	/**
	 * How often a lane expects paper, DECLARED and never inferred.
	 *
	 * The same ruling the coverage ribbon carries, and stronger here: a
	 * taxpayer's declaration is annual because the law says so, not because two
	 * of them happen to sit a year apart. `none` is not "unknown" — it is paper
	 * that has no rhythm and never will, which is a different thing and gets a
	 * list rather than cells.
	 *
	 * `once` is an expected slot: a receipt, a warranty, a manual. One cell that
	 * is filled or is not, so the missing manual is visible on the card. It is a
	 * cadence rather than a table of its own because a slot IS a lane in every
	 * other respect — it has a label, it holds documents, it can be added and
	 * removed — and a second table would double every query that reads a card.
	 */
	'lane.cadence': ['monthly', 'yearly', 'once', 'none'],

	// Where a category group sits in the waterfall. Not derivable from sort
	// order: income opens the chart, expense groups are its stages, savings
	// closes it, and a user-created group has to say which it is.
	'category_group.role': ['income', 'expense', 'savings'],

	// A person's chosen theme. Null means never chosen, which reads as dark —
	// the default — rather than as a third state.
	'person.theme': ['dark', 'light'],

	'property.kind': ['lived', 'rented'],
	'property_bill.source': ['manual', 'meter'],

	'loan.kind': ['mortgage', 'car', 'consumer', 'family'],
	'loan.regime': ['fixed_period', 'fixed_term', 'floating'],
	'loan.day_count': ['30/360', 'act/365', 'act/360'],
	'loan.accrual_style': ['payment', 'calendar'],
	'loan_event.kind': ['payment', 'extra_payment', 'refix', 'fee', 'balance'],

	// Four, not three. `filed` is written by the demo seed and treated as
	// terminal beside `confirmed` by ingest.
	'transaction.review_state': ['auto', 'needs_review', 'confirmed', 'filed'],
	'transfer_pair.state': ['auto', 'proposed', 'confirmed', 'rejected'],

	/** Where a stored close came from. Manual rows outrank fetched ones for the same day. */
	'security_price.source': ['yahoo', 'stooq', 'manual'],

	'job.kind': ['import', 'calendar_sync', 'extract_text'],
	job_state: ['queued', 'running', 'done', 'failed'],
	'import_profile.source': ['delimited', 'xlsx'],
	'import_profile.origin': ['builtin', 'user', 'imported'],

	// 'seeded' is no longer written and is not a valid value here.
	'rule.provenance': ['learned', 'manual'],

	// What KIND of paper this is — orthogonal to where it is filed. Behaviour
	// hangs off type (the salary tracker reads `type='payslip'`), never off the
	// shelf, which is a row a household may rename or delete.
	//
	// NOT a CHECK any more: `document_type` is a table, seeded with these and
	// grown by the household, and `document.type` is a foreign key into it. This
	// list is what the app SHIPS and what code may refer to by name — every
	// value here exists on every instance, which is what makes reading one safe.
	'document.type': [
		'contract',
		'invoice',
		'receipt',
		'payslip',
		'bank_statement',
		// A broker's yearly report is the paper the investments tab is built on.
		'broker_report',
		'insurance_policy',
		'claim',
		'id_document',
		'certificate',
		'medical_record',
		'tax_document',
		'technical_plan',
		'correspondence',
		'warranty',
		'manual',
		'other'
	],

	// v1 is two values and one rule: an admin sees both, a member sees `normal`
	// and cannot infer the other from a count, a search hint or a calendar feed.
	// Per-person ACLs are deferred; this column does not change if they arrive.

	// How a chunk's text was obtained. Shown only under an admin disclosure —
	// a person filing paper does not care that page 3 was recognised.
	'document_text_chunk.source': ['text_layer', 'ocr', 'plain'],
	// Three verbs, three meanings — the kind lives in the word. `renews`: a
	// successor arrives on the date. `expires`: validity stops and nothing
	// replaces it. `due`: money is owed by the date. `ends` was a fourth that
	// meant exactly what `expires` means, and a picker of near-synonyms is a
	// picker nobody can answer; the upgrade folds it into `expires`.
	'document.expiry_verb': ['expires', 'renews', 'due'],

	// What an identity document IS, which `document.type` cannot say: every one
	// of these files as `type: 'id_document'`, and a wallet that cannot tell a
	// passport from a driving licence is a wallet nobody recognises their own
	// cards in. Hand-entered, always — nothing reads a document to fill it.
	// `residence_permit` shares the generic artwork rather than getting a
	// drawing of its own, because it looks different in every country that
	// issues one.
	'document_identity.kind': ['passport', 'id_card', 'driving_licence', 'residence_permit', 'other'],

	'calendar_account.provider': ['icloud', 'google'],
	'calendar_conflict.resolution': ['local-won', 'remote-won', 'wrote-back'],

	// P4 strongest, P0 nothing proven. Stable: the classes are what the proof
	// engine can conclude, not what any one reader happens to support.
	proof_class: ['P4', 'P3', 'P2', 'P1', 'P0'],

	/**
	 * What a booking on a trip IS, which is what its icon says.
	 *
	 * The list is the shapes of travel, not a taxonomy of vendors: what
	 * separates them is whether the thing moves you, houses you, or waits for
	 * you. `other` catches the tour, the ticket and the thing nobody expected.
	 */
	'booking.kind': ['flight', 'train', 'bus', 'ferry', 'car', 'hotel', 'other'],

	/**
	 * Where a visit came from, and it decides who may edit it.
	 *
	 * A `trip` visit is derived: it is rewritten whenever its trip's
	 * destinations change, and removing the destination removes it. A `manual`
	 * one was typed in for a year before Continuum and is never touched again.
	 * Without the distinction, correcting a trip would quietly delete the
	 * decade somebody entered by hand.
	 */
	'visit.source': ['trip', 'manual'],

	/**
	 * What kind of place a sight is.
	 *
	 * The place dataset's own controlled vocabulary, kept as a CHECK because it
	 * genuinely IS closed — the data is curated and these fourteen are all it
	 * emits.
	 *
	 * Nothing renders it today: a coin shows an engraving of the actual place
	 * rather than a symbol for its kind. It is stored because it is real data
	 * from a controlled list, and holding it as unvalidated text would throw
	 * that away for no saving.
	 */
	'place.kind': [
		'city',
		'town',
		'village',
		'landmark',
		'natural_landmark',
		'national_park',
		'island',
		'beach',
		'mountain',
		'lake',
		'archaeological_site',
		'religious_site',
		'museum',
		'historic_site'
	],

	/**
	 * What is in the bottle.
	 *
	 * The type picks the silhouette on the card, so this list is as long as the
	 * artwork is — a gin and a whisky are different drawings, a rum and a
	 * bourbon are not. `other` exists because a household will buy something
	 * nobody listed; the filter chips are derived from the bottles that exist,
	 * so no "Other" chip appears unless something is actually filed under it.
	 */
	'bottle.type': [
		'wine',
		'champagne',
		'whisky',
		'bourbon',
		'gin',
		'rum',
		'beer',
		'liqueur',
		'cognac',
		'other'
	],

	/**
	 * What a filed statement IS to the year it belongs to.
	 *
	 * `residence` is the return owed because the person LIVED there, and a year
	 * holds at most one. `source` is the return a country wanted because income
	 * arose in it — a Polish broker while resident in Czechia — and a year may
	 * hold several. The distinction is not bookkeeping: it is what lets a filed
	 * statement prove residence, and it already exists on the paper, since a
	 * resident form and a non-resident form are different forms.
	 *
	 * The column is nullable. A statement filed before this shipped has not been
	 * classified, and defaulting it to `residence` would put a proved residence
	 * on years nobody has looked at — the one error this whole derivation is
	 * built to avoid.
	 */
	'tax_statement.role': ['residence', 'source'],

	/**
	 * Which reference ranges apply. Two values because typical ranges are
	 * published for two; a person who records neither gets the envelope of
	 * both, which never calls a normal value abnormal.
	 */
	'health_profile.sex': ['female', 'male'],

	/**
	 * Where a lab report is on its way in. `reading` waits for the OCR job to
	 * finish; `draft` holds rows nobody has looked at, which no chart reads;
	 * `confirmed` is what a person checked; `failed` is a file nothing could be
	 * read from, kept so the paper is not lost and the rows can be typed.
	 */
	'lab_report.status': ['reading', 'draft', 'confirmed', 'failed'],

	/** How the rows were read, recorded so "how do we know" is a query. */
	'lab_report.source': ['text_layer', 'ocr', 'manual'],

	/** A result printed as "<0.5" is a bound, not a measurement. */
	'lab_result.comparator': ['<', '<=', '>', '>='],

	'lab_result.flag': ['low', 'high', 'normal', 'abnormal'],

	'health_condition.status': ['active', 'chronic', 'resolved'],

	'health_visit.kind': ['checkup', 'specialist', 'emergency', 'hospital', 'dental', 'other'],

	/** What took the picture. Plain images, so `photo` covers a skin lesion or a wound. */
	'imaging_study.modality': ['xray', 'ct', 'mri', 'ultrasound', 'photo', 'other'],

	'entity.kind': ENTITY_KINDS
} as const satisfies Record<string, readonly string[]>;

export type EnumKey = keyof typeof ENUMS;
export type EnumValue<K extends EnumKey> = (typeof ENUMS)[K][number];

/**
 * A document type: one the app ships, or one the household added.
 *
 * `string & {}` keeps the seventeen as suggestions while allowing any key —
 * which is what the column holds now that `document_type` is a table. Written
 * once so the columns and the code that reads them say the same thing.
 */
export type DocumentTypeKey = EnumValue<'document.type'> | (string & {});

/**
 * Which column each list constrains.
 *
 * Separate from `ENUMS` because three of the lists are shared by more than one
 * column — a proof class is recorded on both `import_file` and `transaction`,
 * and the job state outlives the table it was named for. The constraint name is
 * derived from the column, never from the list.
 */
export const ENUM_COLUMNS: { table: string; column: string; enum: EnumKey }[] = [
	{ table: 'person', column: 'role', enum: 'person.role' },
	{ table: 'api_token', column: 'access', enum: 'api_token.access' },
	{ table: 'account', column: 'kind', enum: 'account.kind' },
	{ table: 'organisation', column: 'kind', enum: 'organisation.kind' },
	{ table: 'shelf', column: 'template', enum: 'shelf.template' },
	{ table: 'shelf', column: 'unit', enum: 'shelf.unit' },
	{ table: 'lane', column: 'cadence', enum: 'lane.cadence' },
	{ table: 'category_group', column: 'role', enum: 'category_group.role' },
	{ table: 'person', column: 'theme', enum: 'person.theme' },
	{ table: 'property', column: 'kind', enum: 'property.kind' },
	{ table: 'property_bill', column: 'source', enum: 'property_bill.source' },
	{ table: 'loan', column: 'kind', enum: 'loan.kind' },
	{ table: 'loan', column: 'regime', enum: 'loan.regime' },
	{ table: 'loan', column: 'day_count', enum: 'loan.day_count' },
	{ table: 'loan', column: 'accrual_style', enum: 'loan.accrual_style' },
	{ table: 'loan_event', column: 'kind', enum: 'loan_event.kind' },
	{ table: 'transaction', column: 'review_state', enum: 'transaction.review_state' },
	{ table: 'transaction', column: 'proof_class', enum: 'proof_class' },
	{ table: 'transfer_pair', column: 'state', enum: 'transfer_pair.state' },
	{ table: 'security_price', column: 'source', enum: 'security_price.source' },
	{ table: 'job', column: 'kind', enum: 'job.kind' },
	{ table: 'job', column: 'state', enum: 'job_state' },
	{ table: 'import_profile', column: 'source', enum: 'import_profile.source' },
	{ table: 'import_profile', column: 'origin', enum: 'import_profile.origin' },
	{ table: 'import_file', column: 'proof_class', enum: 'proof_class' },
	{ table: 'rule', column: 'provenance', enum: 'rule.provenance' },
	{ table: 'document_text_chunk', column: 'source', enum: 'document_text_chunk.source' },
	{ table: 'document', column: 'expiry_verb', enum: 'document.expiry_verb' },
	{ table: 'document_identity', column: 'kind', enum: 'document_identity.kind' },
	{ table: 'calendar_account', column: 'provider', enum: 'calendar_account.provider' },
	{ table: 'calendar_conflict', column: 'resolution', enum: 'calendar_conflict.resolution' },
	{ table: 'trip_booking', column: 'kind', enum: 'booking.kind' },
	{ table: 'visit', column: 'source', enum: 'visit.source' },
	{ table: 'place', column: 'kind', enum: 'place.kind' },
	{ table: 'bottle', column: 'type', enum: 'bottle.type' },
	{ table: 'tax_statement', column: 'role', enum: 'tax_statement.role' },
	{ table: 'health_profile', column: 'sex', enum: 'health_profile.sex' },
	{ table: 'lab_report', column: 'status', enum: 'lab_report.status' },
	{ table: 'lab_report', column: 'source', enum: 'lab_report.source' },
	{ table: 'lab_result', column: 'comparator', enum: 'lab_result.comparator' },
	{ table: 'lab_result', column: 'flag', enum: 'lab_result.flag' },
	{ table: 'health_condition', column: 'status', enum: 'health_condition.status' },
	{ table: 'health_visit', column: 'kind', enum: 'health_visit.kind' },
	{ table: 'imaging_study', column: 'modality', enum: 'imaging_study.modality' },
	{ table: 'entity', column: 'kind', enum: 'entity.kind' }
];

/** `<table>_<column>_check` — the locked constraint name. */
export const checkName = (table: string, column: string): string => `${table}_${column}_check`;

/** Is this one of the values the column accepts? */
export function isEnumValue<K extends EnumKey>(key: K, value: unknown): value is EnumValue<K> {
	return typeof value === 'string' && (ENUMS[key] as readonly string[]).includes(value);
}

/**
 * Narrow an outside string to a column's value, or fall back.
 *
 * For boundaries where the value arrives untyped — a form field, a parser's
 * output, a URL parameter. Validating here rather than casting is the point: a
 * cast would let the CHECK constraint be the thing that discovers the bad value,
 * which turns a recoverable form error into a failed transaction.
 */
export function asEnumValue<K extends EnumKey>(
	key: K,
	value: unknown,
	fallback: EnumValue<K>
): EnumValue<K> {
	return isEnumValue(key, value) ? value : fallback;
}
