// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Health: what was measured, what was prescribed, what was wrong and what was
 * seen — per person, over years.
 *
 * Lab values are doubles, not integers: unlike money they carry no exactness
 * a float loses, and a lab prints them to the precision it measured, which
 * `decimals` in the analyte catalogue restores on the way out.
 *
 * Every result keeps what the paper said beside what it was read as. The raw
 * columns are the evidence and never change; the canonical ones are derived
 * from them and the catalogue, so a better unit table or alias list can
 * re-derive history instead of asking for the reports again.
 */

import {
	boolean,
	date,
	doublePrecision,
	index,
	integer,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid
} from 'drizzle-orm/pg-core';
import { person } from './auth';
import { document } from './documents';
import type { EnumValue } from '../../../enums';

/**
 * What ranges and ages need to know about a person that the household screen
 * does not ask: sex and a full birth date. A row of its own rather than two
 * columns on `person`, because only this module reads them — and a birth year
 * on `person` is still the fallback when no date is given here.
 */
export const healthProfile = pgTable('health_profile', {
	personId: uuid('person_id')
		.primaryKey()
		.references(() => person.id, { onDelete: 'cascade' }),
	sex: text('sex').$type<EnumValue<'health_profile.sex'>>(),
	bornOn: date('born_on'),
	bloodType: text('blood_type').notNull().default(''),
	allergies: text('allergies').notNull().default(''),
	notes: text('notes').notNull().default(''),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

/**
 * A test the catalogue does not know, added by the household.
 *
 * Keyed by a text `key` that shares one namespace with the catalogue's keys
 * (`custom_` prefixed, so the two can never collide), which is what lets a
 * result point at either through one column.
 */
export const labAnalyte = pgTable('lab_analyte', {
	id: uuid('id').primaryKey(),
	key: text('key').notNull().unique(),
	name: text('name').notNull(),
	category: text('category').notNull().default('other'),
	canonicalUnit: text('canonical_unit').notNull().default(''),
	decimals: integer('decimals').notNull().default(1),
	aliases: text('aliases').array().notNull().default([]),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

/**
 * One report: one sample, one day, one person, one piece of paper.
 *
 * `document_id` is the filed original on the Health shelf. SET NULL rather
 * than cascade: deleting the scan from the archive should not silently delete
 * years of confirmed values that were read from it.
 */
export const labReport = pgTable(
	'lab_report',
	{
		id: uuid('id').primaryKey(),
		personId: uuid('person_id')
			.notNull()
			.references(() => person.id, { onDelete: 'cascade' }),
		documentId: uuid('document_id').references(() => document.id, { onDelete: 'set null' }),
		collectedOn: date('collected_on'),
		labName: text('lab_name').notNull().default(''),
		status: text('status').$type<EnumValue<'lab_report.status'>>().notNull().default('draft'),
		source: text('source').$type<EnumValue<'lab_report.source'>>(),
		/** Mean OCR confidence 0–100, when OCR read it. */
		confidence: doublePrecision('confidence'),
		note: text('note').notNull().default(''),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		confirmedAt: timestamp('confirmed_at', { withTimezone: true })
	},
	(table) => [
		index('lab_report_person_idx').on(table.personId, table.collectedOn),
		index('lab_report_document_idx').on(table.documentId)
	]
);

export const labResult = pgTable(
	'lab_result',
	{
		id: uuid('id').primaryKey(),
		reportId: uuid('report_id')
			.notNull()
			.references(() => labReport.id, { onDelete: 'cascade' }),
		sort: integer('sort').notNull().default(0),
		page: integer('page'),
		/** The line it was read from, as the reader saw it. Empty when typed. */
		line: text('line').notNull().default(''),
		rawName: text('raw_name').notNull(),
		rawValue: text('raw_value').notNull().default(''),
		rawUnit: text('raw_unit'),
		rawRange: text('raw_range'),
		/** A catalogue key or a `lab_analyte.key`; null until somebody says which. */
		analyteKey: text('analyte_key'),
		matchedBy: text('matched_by'),
		value: doublePrecision('value'),
		comparator: text('comparator').$type<EnumValue<'lab_result.comparator'>>(),
		valueText: text('value_text'),
		/** The unit as corrected in review, in which `value` and the range are. */
		unit: text('unit'),
		rangeLow: doublePrecision('range_low'),
		rangeHigh: doublePrecision('range_high'),
		canonicalValue: doublePrecision('canonical_value'),
		canonicalLow: doublePrecision('canonical_low'),
		canonicalHigh: doublePrecision('canonical_high'),
		flag: text('flag').$type<EnumValue<'lab_result.flag'>>(),
		warnings: text('warnings').array().notNull().default([]),
		/** Unticked in review: kept as read, never charted. */
		included: boolean('included').notNull().default(true)
	},
	(table) => [
		index('lab_result_report_idx').on(table.reportId, table.sort),
		index('lab_result_analyte_idx').on(table.analyteKey)
	]
);

/**
 * A wording a household confirmed: this lab's `S-Glc` is glucose.
 *
 * `lab_key` is the normalised lab name, or empty for a wording learned across
 * every lab. Both are written on confirm; the lab's own is tried first, so two
 * labs that use one abbreviation for different tests do not overrule each
 * other.
 */
export const labAlias = pgTable(
	'lab_alias',
	{
		id: uuid('id').primaryKey(),
		rawKey: text('raw_key').notNull(),
		labKey: text('lab_key').notNull().default(''),
		analyteKey: text('analyte_key').notNull(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [uniqueIndex('lab_alias_unique').on(table.rawKey, table.labKey)]
);

export const healthCondition = pgTable(
	'health_condition',
	{
		id: uuid('id').primaryKey(),
		personId: uuid('person_id')
			.notNull()
			.references(() => person.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		/** ICD-10 where somebody knows it. Free text is the record; a code is a convenience. */
		code: text('code').notNull().default(''),
		status: text('status')
			.$type<EnumValue<'health_condition.status'>>()
			.notNull()
			.default('active'),
		onsetOn: date('onset_on'),
		resolvedOn: date('resolved_on'),
		notes: text('notes').notNull().default(''),
		/**
		 * The tests that follow this condition, as analyte keys: a catalogue key
		 * or a `lab_analyte.key`. A test rather than a result, so a report
		 * confirmed later shows on the condition without anybody linking it.
		 */
		analyteKeys: text('analyte_keys').array().notNull().default([]),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('health_condition_person_idx').on(table.personId)]
);

export const medication = pgTable(
	'medication',
	{
		id: uuid('id').primaryKey(),
		personId: uuid('person_id')
			.notNull()
			.references(() => person.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		/** "50 µg", "500 mg" — what one unit contains. */
		strength: text('strength').notNull().default(''),
		/** "1 tablet in the morning". */
		dose: text('dose').notNull().default(''),
		asNeeded: boolean('as_needed').notNull().default(false),
		reason: text('reason').notNull().default(''),
		conditionId: uuid('condition_id').references(() => healthCondition.id, {
			onDelete: 'set null'
		}),
		prescriber: text('prescriber').notNull().default(''),
		startedOn: date('started_on'),
		stoppedOn: date('stopped_on'),
		notes: text('notes').notNull().default(''),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('medication_person_idx').on(table.personId),
		index('medication_condition_idx').on(table.conditionId)
	]
);

export const vaccination = pgTable(
	'vaccination',
	{
		id: uuid('id').primaryKey(),
		personId: uuid('person_id')
			.notNull()
			.references(() => person.id, { onDelete: 'cascade' }),
		vaccine: text('vaccine').notNull(),
		/** "1/3", "booster". */
		doseLabel: text('dose_label').notNull().default(''),
		givenOn: date('given_on').notNull(),
		nextDueOn: date('next_due_on'),
		lot: text('lot').notNull().default(''),
		givenBy: text('given_by').notNull().default(''),
		notes: text('notes').notNull().default(''),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('vaccination_person_idx').on(table.personId, table.givenOn)]
);

export const healthVisit = pgTable(
	'health_visit',
	{
		id: uuid('id').primaryKey(),
		personId: uuid('person_id')
			.notNull()
			.references(() => person.id, { onDelete: 'cascade' }),
		visitedOn: date('visited_on').notNull(),
		kind: text('kind').$type<EnumValue<'health_visit.kind'>>().notNull().default('checkup'),
		provider: text('provider').notNull().default(''),
		specialty: text('specialty').notNull().default(''),
		reason: text('reason').notNull().default(''),
		notes: text('notes').notNull().default(''),
		conditionId: uuid('condition_id').references(() => healthCondition.id, {
			onDelete: 'set null'
		}),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('health_visit_person_idx').on(table.personId, table.visitedOn),
		index('health_visit_condition_idx').on(table.conditionId)
	]
);

export const imagingStudy = pgTable(
	'imaging_study',
	{
		id: uuid('id').primaryKey(),
		personId: uuid('person_id')
			.notNull()
			.references(() => person.id, { onDelete: 'cascade' }),
		takenOn: date('taken_on'),
		modality: text('modality')
			.$type<EnumValue<'imaging_study.modality'>>()
			.notNull()
			.default('xray'),
		bodyPart: text('body_part').notNull().default(''),
		title: text('title').notNull(),
		findings: text('findings').notNull().default(''),
		visitId: uuid('visit_id').references(() => healthVisit.id, { onDelete: 'set null' }),
		conditionId: uuid('condition_id').references(() => healthCondition.id, {
			onDelete: 'set null'
		}),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('imaging_study_person_idx').on(table.personId, table.takenOn),
		index('imaging_study_visit_idx').on(table.visitId),
		index('imaging_study_condition_idx').on(table.conditionId)
	]
);

/**
 * One picture in a study. `stored_name` is the upload exactly as given;
 * `preview_name` a PNG made from it when a browser cannot draw the original
 * (TIFF, BMP, HEIC), null when it can.
 */
export const imagingImage = pgTable(
	'imaging_image',
	{
		id: uuid('id').primaryKey(),
		studyId: uuid('study_id')
			.notNull()
			.references(() => imagingStudy.id, { onDelete: 'cascade' }),
		storedName: text('stored_name').notNull(),
		previewName: text('preview_name'),
		originalName: text('original_name').notNull().default(''),
		caption: text('caption').notNull().default(''),
		width: integer('width'),
		height: integer('height'),
		sort: integer('sort').notNull().default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('imaging_image_study_idx').on(table.studyId, table.sort)]
);

// ---- SQL drizzle-kit cannot model ----

/**
 * Spans that end before they begin, and a value with a bound but no figure.
 * Each is a state the screens would draw as nonsense — a bar of negative
 * width on the medication timeline — and a CHECK is cheaper than every reader
 * defending against it.
 */
export const healthCheckSql = `
ALTER TABLE health_condition ADD CONSTRAINT health_condition_dates_check
	CHECK (resolved_on IS NULL OR onset_on IS NULL OR resolved_on >= onset_on);
--> statement-breakpoint
ALTER TABLE medication ADD CONSTRAINT medication_dates_check
	CHECK (stopped_on IS NULL OR started_on IS NULL OR stopped_on >= started_on);
--> statement-breakpoint
ALTER TABLE vaccination ADD CONSTRAINT vaccination_due_check
	CHECK (next_due_on IS NULL OR next_due_on >= given_on);
--> statement-breakpoint
-- "<0.5" is a figure with a bound; a bound alone says nothing.
ALTER TABLE lab_result ADD CONSTRAINT lab_result_bound_check
	CHECK (comparator IS NULL OR value IS NOT NULL);
--> statement-breakpoint
-- A household's own test can never be mistaken for one the catalogue ships.
ALTER TABLE lab_analyte ADD CONSTRAINT lab_analyte_key_check
	CHECK (key ~ '^custom_[a-z0-9_]+$');
--> statement-breakpoint
ALTER TABLE health_profile ADD CONSTRAINT health_profile_blood_type_check
	CHECK (blood_type IN ('', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-'));
`;
