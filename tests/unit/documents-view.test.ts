// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
	expiryTreatment,
	honestyState,
	readableSize,
	rowVariant,
	groupDocuments,
	groupSummary,
	readableDate,
	sortDocuments,
	splitSnippet,
	subLine,
	typeLabel,
	documentChips,
	periodLabel,
	coversPeriod,
	type ChipRow,
	aboutOptionLabel,
	groupAboutOptions,
	type AboutOption,
	type DocRow
} from '#lib/documents/view.ts';

const TODAY = '2026-08-28';

/** The pill hue, or null for a plain treatment — the union is narrowed once here. */
const hueOf = (t: ReturnType<typeof expiryTreatment>) => (t?.kind === 'pill' ? t.hue : null);

const row = (over: Partial<DocRow> = {}): DocRow => ({
	id: over.id ?? 'd1',
	name: over.name ?? 'A document',
	type: over.type ?? 'other',
	shelfKey: over.shelfKey ?? 'inventory',
	shelfLabel: over.shelfLabel ?? 'Household',
	entities: over.entities ?? [],
	addedOn: over.addedOn ?? '2026-01-01',
	periodOn: over.periodOn ?? null,
	expiresOn: over.expiresOn ?? null,
	expiryVerb: over.expiryVerb ?? 'expires',
	subjectArchived: over.subjectArchived ?? false
});

describe('expiryTreatment', () => {
	it('reads a distant renewal as blue — an obligation stands behind the date', () => {
		expect(
			expiryTreatment({ expiresOn: '2027-01-12', expiryVerb: 'renews' }, false, TODAY, 'wide')
		).toEqual({ kind: 'pill', hue: 'blue', text: 'renews 12 Jan 2027' });
	});

	it('reads a distant expiry as purple — nothing stands behind it', () => {
		expect(
			expiryTreatment({ expiresOn: '2032-08-04', expiryVerb: 'expires' }, false, TODAY, 'wide')
		).toEqual({ kind: 'pill', hue: 'purple', text: 'expires 4 Aug 2032' });
	});

	it('takes the amber window from the type, so a passport warns six months out', () => {
		// The amber window belongs to the type, not the shelf.
		expect(
			hueOf(
				expiryTreatment({ expiresOn: '2026-12-26', expiryVerb: 'expires' }, false, TODAY, 'wide')
			)
		).toBe('purple');
		expect(
			hueOf(
				expiryTreatment(
					{ expiresOn: '2026-12-26', expiryVerb: 'expires' },
					false,
					TODAY,
					'wide',
					180
				)
			)
		).toBe('yellow');
	});

	it('keeps money on its own clock — a wider paperwork window never widens "due"', () => {
		// A type's window says how long a replacement takes, not when a bill is due.
		expect(
			hueOf(
				expiryTreatment({ expiresOn: '2026-11-26', expiryVerb: 'due' }, false, TODAY, 'wide', 180)
			)
		).toBe('blue');
	});

	it('turns amber inside sixty days, and the verb hue is replaced rather than tinted', () => {
		expect(
			expiryTreatment({ expiresOn: '2026-09-18', expiryVerb: 'renews' }, false, TODAY, 'wide')
		).toEqual({ kind: 'pill', hue: 'yellow', text: 'renews in 21 days' });
	});

	it('gives money owed a shorter window', () => {
		// Two months out is rarely worth amber for a bill; a month is.
		expect(
			hueOf(expiryTreatment({ expiresOn: '2026-10-10', expiryVerb: 'due' }, false, TODAY))
		).toBe('blue');
		expect(
			hueOf(expiryTreatment({ expiresOn: '2026-09-20', expiryVerb: 'due' }, false, TODAY))
		).toBe('yellow');
	});

	it('turns red once it has passed, and never claims a renewal happened', () => {
		expect(
			expiryTreatment({ expiresOn: '2026-08-22', expiryVerb: 'expires' }, false, TODAY, 'wide')
		).toEqual({ kind: 'pill', hue: 'red', text: 'expired 6 days ago' });
		expect(
			expiryTreatment({ expiresOn: '2026-08-22', expiryVerb: 'renews' }, false, TODAY)?.text
		).toBe('renewal due 6 days ago');
		expect(
			expiryTreatment({ expiresOn: '2026-08-22', expiryVerb: 'due' }, false, TODAY)?.text
		).toBe('overdue 6 days');
	});

	it('lets a lapsed expiry go back to purple after a month — the alarm has said all it can', () => {
		expect(
			expiryTreatment({ expiresOn: '2026-06-01', expiryVerb: 'expires' }, false, TODAY)
		).toEqual({ kind: 'pill', hue: 'purple', text: 'expired 1 Jun 2026' });
		// Nothing can know a replacement was filed or a bill was paid, so these
		// stay red until the date changes or the subject is archived.
		expect(
			hueOf(expiryTreatment({ expiresOn: '2026-06-01', expiryVerb: 'renews' }, false, TODAY))
		).toBe('red');
		expect(
			hueOf(expiryTreatment({ expiresOn: '2026-06-01', expiryVerb: 'due' }, false, TODAY))
		).toBe('red');
	});

	it('lifts the red on an archived subject and lets the verb hue return', () => {
		// History, not a problem. A sold car's insurance expired in April and
		// nobody needs to be told about it in red every time they open the list.
		expect(
			expiryTreatment({ expiresOn: '2026-04-18', expiryVerb: 'expires' }, true, TODAY, 'wide')
		).toEqual({ kind: 'pill', hue: 'purple', text: 'expired 18 Apr 2026' });
		expect(expiryTreatment({ expiresOn: '2026-04-18', expiryVerb: 'renews' }, true, TODAY)).toEqual(
			{ kind: 'pill', hue: 'blue', text: 'renewal was due 18 Apr 2026' }
		);
	});

	it('sheds the verb below 1200px only in the quiet state — A2', () => {
		// "due" and "renews" mean different things to do. Urgent rows are few
		// enough to afford the 12px; the quiet ones are not.
		expect(
			expiryTreatment({ expiresOn: '2027-01-12', expiryVerb: 'renews' }, false, TODAY, 'medium')
		).toEqual({ kind: 'pill', hue: 'blue', text: '12 Jan 2027' });
		expect(
			expiryTreatment({ expiresOn: '2026-09-18', expiryVerb: 'renews' }, false, TODAY, 'medium')
		).toEqual({ kind: 'pill', hue: 'yellow', text: 'renews in 21 days' });
	});

	it('says when a document with no expiry arrived, in an outline pill', () => {
		// No fill: a filled pill implies logic behind the date, and there is none.
		expect(
			expiryTreatment(
				{ expiresOn: null, expiryVerb: 'expires', addedOn: '2024-11-02' },
				false,
				TODAY
			)
		).toEqual({ kind: 'outline', text: 'added 2 Nov 2024' });
		expect(expiryTreatment({ expiresOn: null, expiryVerb: 'expires' }, false, TODAY)).toBeNull();
	});

	it('reads the singular as a singular', () => {
		expect(expiryTreatment({ expiresOn: '2026-08-29', expiryVerb: 'due' }, false, TODAY)).toEqual({
			kind: 'pill',
			hue: 'yellow',
			text: 'due in 1 day'
		});
		expect(expiryTreatment({ expiresOn: '2026-08-28', expiryVerb: 'due' }, false, TODAY)).toEqual({
			kind: 'pill',
			hue: 'yellow',
			text: 'due today'
		});
	});
});

describe('groupDocuments', () => {
	const fixtures = [
		row({ id: '1', type: 'invoice', entities: ['Karlín'], addedOn: '2026-03-02' }),
		row({ id: '2', type: 'invoice', entities: ['Jana', 'Karlín'], addedOn: '2025-11-02' }),
		row({ id: '3', type: 'contract', expiresOn: '2026-09-10' }),
		row({ id: '4', type: 'payslip', periodOn: '2024-06-01' })
	];

	it('places a document in exactly one group', () => {
		// Grouping provides structure; grouping is not sorting.
		for (const key of ['type', 'entity', 'year', 'expiry', 'none'] as const) {
			const groups = groupDocuments(fixtures, key, TODAY);
			const ids = groups.flatMap((g) => g.items.map((i) => i.id));
			expect(new Set(ids).size, key).toBe(ids.length);
			expect(ids.length, key).toBe(fixtures.length);
		}
	});

	it('names a type group by its label, never by its code', () => {
		const groups = groupDocuments(fixtures, 'type', TODAY);
		expect(groups.map((g) => g.label)).toContain('Invoice');
		expect(groups.map((g) => g.label).join(' ')).not.toMatch(/bank_statement|_/);
	});

	it('groups a document about two entities under one of them, not both', () => {
		const groups = groupDocuments(fixtures, 'entity', TODAY);
		const counted = groups.flatMap((g) => g.items).filter((i) => i.id === '2');
		expect(counted).toHaveLength(1);
	});

	it('files an unlinked document under a group that says so', () => {
		const groups = groupDocuments([row({ id: '9' })], 'entity', TODAY);
		expect(groups[0].label).toBe('Not linked to anything');
	});

	it('reads a year from the period it covers, falling back to when it arrived', () => {
		const groups = groupDocuments(fixtures, 'year', TODAY);
		// Newest year first, and the payslip sits in the year it is ABOUT.
		expect(groups.map((g) => g.label)).toEqual(['2026', '2025', '2024']);
	});

	it('buckets expiry as expired, soon, later and none', () => {
		const groups = groupDocuments(
			[
				row({ id: 'a', expiresOn: '2026-01-01' }),
				row({ id: 'b', expiresOn: '2026-09-10' }),
				row({ id: 'c', expiresOn: '2027-09-10' }),
				row({ id: 'd' })
			],
			'expiry',
			TODAY
		);
		expect(groups.map((g) => g.label)).toEqual(['Expired', 'Next 30 days', 'Later', 'No expiry']);
	});
});

describe('sortDocuments', () => {
	const fixtures = [
		row({ id: 'a', name: 'Zebra', addedOn: '2026-01-01', expiresOn: '2026-12-01' }),
		row({ id: 'b', name: 'Alpha', addedOn: '2026-05-01' }),
		row({ id: 'c', name: 'Mid', addedOn: '2026-03-01', expiresOn: '2026-09-01' })
	];

	it('puts the newest first by default', () => {
		expect(sortDocuments(fixtures, 'newest').map((d) => d.id)).toEqual(['b', 'c', 'a']);
	});

	it('sorts by name and by soonest expiry as separate answers', () => {
		expect(sortDocuments(fixtures, 'name').map((d) => d.id)).toEqual(['b', 'c', 'a']);
		// A document with no expiry is not "furthest away" — it is a different
		// thing, and it sorts to the end rather than pretending to be in 9999.
		expect(sortDocuments(fixtures, 'expiry').map((d) => d.id)).toEqual(['c', 'a', 'b']);
	});
});

describe('the row itself', () => {
	// What it is about is a chip now, not grey text — see `documentChips`.
	it('reads its sub-line as where it is filed', () => {
		expect(subLine(row({ shelfLabel: 'Property', entities: ['Karlín', 'Jana'] }))).toBe('Property');
	});

	it('never shows a raw type code', () => {
		expect(typeLabel('bank_statement')).toBe('Bank statement');
		expect(typeLabel('nonsense')).toBe('Other');
	});

	it('writes a date the way a Czech household reads one', () => {
		expect(readableDate('2027-01-12')).toBe('12 Jan 2027');
	});
});

describe('search presentation', () => {
	it('highlights the term through the fold, not by exact bytes', () => {
		// A highlight that misses the word the search matched reads as a bug in
		// the search itself.
		const split = splitSnippet('provozní režim zařízení', 'rezim');
		expect(split).toEqual({ before: 'provozní ', match: 'režim', after: ' zařízení' });
	});

	it('says nothing rather than guessing when the term is not in the snippet', () => {
		expect(splitSnippet('nothing here', 'absent')).toBeNull();
		expect(splitSnippet('nothing here', '   ')).toBeNull();
	});
});

describe('result rows and honesty', () => {
	it('picks a row shape from where the match was found', () => {
		expect(rowVariant({ matchedIn: 'name' })).toBe('metadata');
		expect(rowVariant({ matchedIn: 'contents' })).toBe('content');
		expect(rowVariant({ matchedIn: 'note' })).toBe('note');
		expect(rowVariant(null)).toBe('metadata');
	});

	it('writes a size a person reads', () => {
		expect(readableSize(412 * 1024)).toBe('412 kB');
		expect(readableSize(900)).toBe('900 B');
		expect(readableSize(3_500_000)).toBe('3.3 MB');
		expect(readableSize(null)).toBeNull();
	});

	it('tells "nothing matched" apart from "nothing matched yet"', () => {
		// A person told the first when the second is true concludes the search
		// is broken, and stops using it.
		const none = { pending: 0, notSearchable: 0, archivedOnly: 0 };
		expect(honestyState('smlouva', 0, none)).toBe('empty');
		expect(honestyState('smlouva', 0, { ...none, pending: 3 })).toBe('preparing');
		expect(honestyState('smlouva', 0, { ...none, archivedOnly: 2 })).toBe('archived-only');
	});

	it('says what was not searched even when something was found', () => {
		expect(honestyState('smlouva', 4, { pending: 0, notSearchable: 9, archivedOnly: 0 })).toBe(
			'not-searchable'
		);
		expect(honestyState('smlouva', 4, { pending: 0, notSearchable: 0, archivedOnly: 0 })).toBe(
			'none'
		);
	});

	it('says nothing at all when nobody searched', () => {
		expect(honestyState('', 0, { pending: 3, notSearchable: 9, archivedOnly: 1 })).toBe('none');
	});
});

describe('groupSummary', () => {
	it('says how many, how many need attention, and when the next one falls due', () => {
		const summary = groupSummary(
			[
				row({ id: 'a', expiresOn: '2026-08-22' }), // passed
				row({ id: 'b', expiresOn: '2026-09-18' }), // amber
				row({ id: 'c', expiresOn: '2027-03-01' }), // green
				row({ id: 'd' })
			],
			TODAY
		);
		expect(summary).toEqual({ count: 4, expired: 1, soon: 1, nextExpiry: '2026-09-18' });
	});

	it('does not count a lapsed expiry on an archived subject as expired', () => {
		// History, not a state — the same rule the row itself follows.
		const summary = groupSummary([row({ expiresOn: '2026-04-18', subjectArchived: true })], TODAY);
		expect(summary.expired).toBe(0);
		expect(summary.nextExpiry).toBeNull();
	});
});

// Options carry the heading of the kind they belong to, since a flat list of
// names gives no way to tell a person from a transaction.
describe('the about filter', () => {
	const option = (over: Partial<AboutOption> = {}): AboutOption => ({
		id: over.id ?? 'e1',
		name: over.name ?? 'Robert',
		meta: over.meta,
		groupLabel: over.groupLabel ?? 'People',
		count: over.count ?? 1
	});

	it('puts each option under its own heading, in the order the registry gave them', () => {
		const grouped = groupAboutOptions([
			option({ id: 'p1', name: 'Robert', groupLabel: 'People' }),
			option({ id: 'p2', name: 'Kseniya', groupLabel: 'People' }),
			option({ id: 'l1', name: 'Vinohrady mortgage', groupLabel: 'Loans' }),
			option({ id: 't1', name: 'Alza 2026-03-04', groupLabel: 'Transactions' })
		]);
		expect(grouped.map((g) => g.label)).toEqual(['People', 'Loans', 'Transactions']);
		expect(grouped[0].options.map((o) => o.name)).toEqual(['Robert', 'Kseniya']);
		expect(grouped[2].options.map((o) => o.id)).toEqual(['t1']);
	});

	it('offers no empty heading', () => {
		expect(groupAboutOptions([])).toEqual([]);
	});

	it('reads a name with its count, and a transaction with its amount between them', () => {
		// `meta` disambiguates same-name, same-day entries, e.g. two card payments.
		expect(aboutOptionLabel(option({ name: 'Robert', count: 4 }))).toBe('Robert · 4');
		expect(
			aboutOptionLabel(option({ name: 'Alza 2026-03-04', meta: '−1 234,50 CZK', count: 1 }))
		).toBe('Alza 2026-03-04 · −1 234,50 CZK · 1');
	});
});

const chipRow = (over: Partial<ChipRow> = {}): ChipRow => ({
	type: over.type ?? 'other',
	periodOn: over.periodOn ?? null,
	periodEndOn: over.periodEndOn ?? null,
	country: over.country ?? null,
	about: over.about ?? []
});

describe('periodLabel', () => {
	it('is null when the document covers nothing', () => {
		expect(periodLabel(null, null)).toBeNull();
	});

	it('reads one month when only the first day is set', () => {
		expect(periodLabel('2025-03-01', null)).toEqual({ text: 'Mar 2025', filter: '2025-03' });
	});

	it('reads one month when both ends sit in it', () => {
		expect(periodLabel('2025-03-01', '2025-03-31')).toEqual({
			text: 'Mar 2025',
			filter: '2025-03'
		});
	});

	// The reason a yearly document has to write BOTH ends: January alone is
	// January, and a tax return that read as January would be a lie on the row.
	it('reads January, not the year, when only January is covered', () => {
		expect(periodLabel('2025-01-01', null)).toEqual({ text: 'Jan 2025', filter: '2025-01' });
	});

	it('reads the year when January to December are covered', () => {
		expect(periodLabel('2025-01-01', '2025-12-31')).toEqual({ text: '2025', filter: '2025' });
	});

	it('reads a span inside one year with the year once', () => {
		expect(periodLabel('2025-04-01', '2025-06-30')).toEqual({
			text: 'Apr\u2013Jun 2025',
			filter: '2025-04'
		});
	});

	it('names both years when a span crosses one', () => {
		expect(periodLabel('2024-11-01', '2025-02-28')).toEqual({
			text: 'Nov 2024 \u2013 Feb 2025',
			filter: '2024-11'
		});
	});
});

describe('coversPeriod', () => {
	const doc = { periodOn: '2025-04-01', periodEndOn: '2025-06-30' };

	it('matches the year it sits in', () => {
		expect(coversPeriod(doc, '2025')).toBe(true);
	});

	it('matches any month inside the span', () => {
		expect(coversPeriod(doc, '2025-05')).toBe(true);
	});

	it('does not match a month outside it', () => {
		expect(coversPeriod(doc, '2025-07')).toBe(false);
	});

	it('treats a missing end as the single month of the start', () => {
		expect(coversPeriod({ periodOn: '2025-04-01', periodEndOn: null }, '2025-05')).toBe(false);
		expect(coversPeriod({ periodOn: '2025-04-01', periodEndOn: null }, '2025-04')).toBe(true);
	});

	it('never matches a document that covers nothing', () => {
		expect(coversPeriod({ periodOn: null, periodEndOn: null }, '2025')).toBe(false);
	});
});

describe('documentChips', () => {
	it('draws type, period, each link and country, in that order', () => {
		const chips = documentChips(
			chipRow({
				type: 'payslip',
				periodOn: '2025-03-01',
				country: 'CZ',
				about: [{ id: 'o1', name: 'Alphabet' }]
			})
		);
		expect(chips.map((c) => c.kind)).toEqual(['type', 'period', 'link', 'country']);
		expect(chips.map((c) => c.text)).toEqual([
			'Payslip',
			'Mar 2025',
			'Alphabet',
			'\u{1F1E8}\u{1F1FF} CZ'
		]);
	});

	it('gives every chip the search parameter it sets', () => {
		const chips = documentChips(
			chipRow({
				type: 'tax_document',
				periodOn: '2025-01-01',
				periodEndOn: '2025-12-31',
				country: 'CZ',
				about: [{ id: 'p1', name: 'Robert' }]
			})
		);
		expect(chips.map((c) => c.filter)).toEqual([
			{ key: 'type', value: 'tax_document' },
			{ key: 'period', value: '2025' },
			{ key: 'entity', value: 'p1' },
			{ key: 'country', value: 'CZ' }
		]);
	});

	it('draws one chip per link, in the order given', () => {
		const chips = documentChips(
			chipRow({
				about: [
					{ id: 'a', name: 'Robert' },
					{ id: 'b', name: 'Partner' },
					{ id: 'c', name: 'Alphabet' }
				]
			})
		);
		expect(chips.filter((c) => c.kind === 'link').map((c) => c.text)).toEqual([
			'Robert',
			'Partner',
			'Alphabet'
		]);
	});

	it('leaves out what the document does not say', () => {
		const chips = documentChips(chipRow({ type: 'receipt' }));
		expect(chips.map((c) => c.kind)).toEqual(['type']);
	});

	it('uses the household\u2019s own label for a type it renamed', () => {
		const chips = documentChips(chipRow({ type: 'payslip' }), {
			payslip: 'V\u00fdplatn\u00ed p\u00e1ska'
		});
		expect(chips[0].text).toBe('V\u00fdplatn\u00ed p\u00e1ska');
	});
});
