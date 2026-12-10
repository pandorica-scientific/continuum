// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Who can sign in, how, and what the household has set.
 */

import {
	boolean,
	index,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	uuid
} from 'drizzle-orm/pg-core';
// Relative, not aliased: drizzle-kit loads these files outside Vite, so they
// do not lean on the `#lib` import map.
import type { OverviewPlacement } from '../../../overview/layout';
import type { TaxViewPrefs } from '../../../tax';
import { ENUMS, type EnumValue } from '../../../enums';

export const person = pgTable('person', {
	id: uuid('id').primaryKey(),
	name: text('name').notNull(),
	initials: text('initials').notNull(),
	// Permission, not household relationship: 'admin' may manage people and API
	// tokens, 'member' may not. These are the only two valid values.
	role: text('role').$type<'admin' | 'member'>().notNull().default('member'),
	birthYear: integer('birth_year'),
	// ISO 3166-1 alpha-2, upper case. The floor under tax residence: a year
	// with no filed statement and no role period still owes a return
	// somewhere, and without this the derivation resolves that year to
	// nothing and raises no obligation at all — silently, which is the worst
	// way for a screen about missing filings to be wrong. Null only on a
	// household created before this shipped; the Tax screen asks rather than
	// assuming one from a name or a bank.
	citizenship: text('citizenship'),
	// Null between "created by an admin" and "enrolled via the one-time link".
	// A null hash can never satisfy a sign-in — see verifyPassword.
	passwordHash: text('password_hash'),
	// Captured by sessions so work begun before a
	// revocation cannot create a new way in after it commits.
	authGeneration: integer('auth_generation').notNull().default(0),
	// Set to suspend sign-in without deleting a person other tables reference.
	deactivatedAt: timestamp('deactivated_at', { withTimezone: true }),
	// Each person arranges their own Overview board. Plumbing attached to the
	// profile, never a Settings entry and never in the config export. Null means
	// "never chosen" and shows the first-run picker on an empty board; an empty
	// array is a person who removed every panel, which is a different and
	// equally valid state, and reads as an empty board with no picker on it.
	// validateSession selects explicit columns, so this never rides the hot path.
	overviewLayout: jsonb('overview_layout').$type<OverviewPlacement[]>(),
	// How this person last left the Tax screen: chart mode, display currency and
	// which filer's figures are shown. Same reasoning and same storage as
	// overviewLayout — preferences that should follow them between devices.
	// Null means never chosen, which reads as the household's own defaults.
	taxView: jsonb('tax_view').$type<TaxViewPrefs>(),
	// Null until this person picks one, which reads as dark. Stored on the person
	// rather than in the browser so it follows them between devices; a cookie
	// mirrors it so the pre-paint script can apply it without a round trip.
	theme: text('theme').$type<EnumValue<'person.theme'>>(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const session = pgTable(
	'session',
	{
		// sha256 hash of the bearer token; the raw token never touches the database
		id: text('id').primaryKey(),
		personId: uuid('person_id')
			.notNull()
			.references(() => person.id, { onDelete: 'cascade' }),
		authGeneration: integer('auth_generation').notNull(),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull()
	},
	// Revoking every other session of one person reads by person_id, as does
	// deleting them when the person goes. Indexed like every comparable foreign
	// key in this schema.
	(table) => [
		index('session_person_idx').on(table.personId),
		index('session_expires_idx').on(table.expiresAt)
	]
);

// The primary key arbitrates concurrent initial setup requests in PostgreSQL.
export const setupClaim = pgTable('setup_claim', {
	claimed: boolean('claimed').primaryKey(),
	claimedAt: timestamp('claimed_at', { withTimezone: true }).notNull().defaultNow()
});

// A bearer token for the API. Only the hash is stored — the raw token is shown
// once at creation, exactly as session tokens are handled.
export const apiToken = pgTable('api_token', {
	// sha256 hex of the bearer token
	id: text('id').primaryKey(),
	label: text('label').notNull(),
	// Read-only unless someone chose otherwise: a token created before writes
	// existed was issued as read-only, and gaining write access must be a choice
	// made in Settings, never a side effect of an upgrade.
	access: text('access').$type<EnumValue<'api_token.access'>>().notNull().default('read'),
	/**
	 * The areas this token reaches (`ENUMS['api_token.area']`), or NULL for all
	 * of them — which is what every token issued before areas existed keeps.
	 * NULL and not an empty array for "everything", so that a token whose list
	 * has been emptied reaches nothing rather than the whole household.
	 */
	areas: text('areas').array().$type<EnumValue<'api_token.area'>[]>(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	lastUsedAt: timestamp('last_used_at', { withTimezone: true })
});

// A one-time link letting a new person set their own password, so the admin
// who created them never knows it. Only the hash is stored — the raw token
// appears once, exactly as sessions and API tokens are handled.
export const enrollmentToken = pgTable('enrollment_token', {
	// sha256 hex of the raw token
	id: text('id').primaryKey(),
	// Unique: one live link per person. createEnrollmentToken upserts against
	// this constraint, which is what makes reissuing atomic — without it two
	// racing reissues each left a spendable link behind.
	personId: uuid('person_id')
		.notNull()
		.unique()
		.references(() => person.id, { onDelete: 'cascade' }),
	expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
	usedAt: timestamp('used_at', { withTimezone: true })
});

// App-level configuration owned by the Settings screen (module toggles, base
// currency, household name, …). One row per key, value is JSON.
export const settings = pgTable('settings', {
	key: text('key').primaryKey(),
	value: jsonb('value').notNull()
});

// ---- SQL drizzle-kit cannot model ----

/**
 * Carried here rather than in the migration file, because it is a fact about
 * these tables and belongs beside them. `scripts/compose-baseline.mjs` collects
 * every block like this one into `drizzle/0000_baseline.sql`; nothing edits that
 * file by hand.
 */
export const authSql = `
-- One row, ever: the wizard is claimed or it is not.
ALTER TABLE setup_claim ADD CONSTRAINT setup_claim_singleton CHECK (claimed = true);
--> statement-breakpoint
-- Two upper-case letters, the same shape document.country, tax_statement.country
-- and tax_residence.country carry. One folding rule has to serve all of them,
-- or a person and their paper stop agreeing about which country is which.
ALTER TABLE person ADD CONSTRAINT person_citizenship_check
	CHECK (citizenship IS NULL OR citizenship ~ '^[A-Z]{2}$');
--> statement-breakpoint
-- An array, so the generated enum CHECKs (one value per column) cannot cover
-- it; written from the same list instead.
ALTER TABLE api_token ADD CONSTRAINT api_token_areas_check
	CHECK (areas IS NULL OR areas <@ ARRAY[${ENUMS['api_token.area'].map((area) => `'${area}'`).join(', ')}]::text[]);
`;
