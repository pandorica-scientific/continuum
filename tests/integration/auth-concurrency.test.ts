import { rowId } from '../row-id';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '#lib/server/db/schema/index.ts';
import {
	claimInitialSetup,
	createSessionAtGeneration,
	initialSetupPeopleLimitError,
	runInitialSetup,
	revokeAuthenticationGeneration
} from '#lib/server/auth/generation.ts';
import { completeEnrollment } from '#lib/server/auth/enrollment.ts';
import { pruneExpiredSessions, validateSession } from '#lib/server/auth/index.ts';
import { verifyToken } from '#lib/server/api/tokens.ts';
import { hashToken } from '#lib/server/auth/token-hash.ts';
import type { Cookies } from '@sveltejs/kit';
import { ALL_MIGRATIONS, startPostgres, type Harness, type TestDb } from './harness';
import { makePerson } from './fixtures';

let harness: Harness;
let testDb: TestDb;

/** Ahead of `new Date()` on any run date, so a live token is not an expired one. */
const unexpiredAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

function testCookies(): Cookies {
	const values = new Map<string, string>();
	return {
		get: (name: string) => values.get(name),
		getAll: () => [...values].map(([name, value]) => ({ name, value })),
		set: (name: string, value: string) => values.set(name, value),
		delete: (name: string) => values.delete(name),
		serialize: () => '',
		parse: () => {
			throw new Error('not used by these tests');
		}
	} as Cookies;
}

beforeAll(async () => {
	harness = await startPostgres('auth-concurrency');
	testDb = harness.db;

	await harness.applyMigrations(ALL_MIGRATIONS);
}, 30_000);

beforeEach(async () => {
	await harness.sql.unsafe(`
		truncate table session, person, setup_claim, api_token
			restart identity cascade;
	`);
});

afterAll(async () => {
	await harness?.stop();
});

describe('authentication concurrency', () => {
	it('allows exactly one initial setup transaction to claim the instance', async () => {
		const attempts = await Promise.all(
			['first-admin', 'second-admin'].map((name) =>
				testDb.transaction(async (tx) => {
					if (!(await claimInitialSetup(tx))) return false;
					await makePerson(tx, { id: rowId(name), name, initials: 'A', role: 'admin' });
					return true;
				})
			)
		);

		expect(attempts.filter(Boolean)).toHaveLength(1);
		expect(await testDb.select().from(schema.person)).toHaveLength(1);
	});

	it('runs expensive setup work only for the winning claim and caps household rows', async () => {
		let initializersRun = 0;
		const attempts = await Promise.all(
			['first-admin', 'second-admin'].map((name) =>
				runInitialSetup(testDb, async (tx) => {
					initializersRun++;
					await makePerson(tx, { id: rowId(name), name, initials: 'A', role: 'admin' });
					return name;
				})
			)
		);

		expect(attempts.filter((attempt) => attempt.claimed)).toHaveLength(1);
		expect(initializersRun).toBe(1);
		expect(initialSetupPeopleLimitError(20)).toBeNull();
		expect(initialSetupPeopleLimitError(21)).toBe('Setup supports at most 20 people.');
	});

	it('leaves no session when revocation races its creation', async () => {
		await makePerson(testDb, {
			id: rowId('person-a'),
			name: 'Person A',
			initials: 'PA',
			passwordHash: 'old-hash'
		});

		await Promise.all([
			testDb.transaction((tx) => revokeAuthenticationGeneration(tx, rowId('person-a'))),
			createSessionAtGeneration(testDb, {
				id: 'session-a',
				personId: rowId('person-a'),
				authGeneration: 0,
				expiresAt: new Date('2026-09-15T00:00:00Z')
			})
		]);

		expect(await testDb.select().from(schema.session)).toHaveLength(0);
	});

	it('cannot finish in-flight authentication work after deactivation commits', async () => {
		await makePerson(testDb, {
			id: rowId('person-a'),
			name: 'Person A',
			initials: 'PA',
			authGeneration: 0
		});

		// Work captured while active must not create a session after deactivation commits.
		await testDb
			.update(schema.person)
			.set({ deactivatedAt: new Date('2026-08-15T12:00:00Z') })
			.where(eq(schema.person.id, rowId('person-a')));

		const sessionCreated = await createSessionAtGeneration(testDb, {
			id: 'session-after-deactivation',
			personId: rowId('person-a'),
			authGeneration: 0,
			expiresAt: new Date('2026-09-15T00:00:00Z')
		});

		expect(sessionCreated).toBe(false);
		expect(await testDb.select().from(schema.session)).toHaveLength(0);
	});

	it('does not consume enrollment or set a password/session for an inactive person', async () => {
		const raw = 'inactive-person-enrollment-token';
		await makePerson(testDb, {
			id: rowId('person-a'),
			name: 'Person A',
			initials: 'PA',
			deactivatedAt: new Date('2026-08-15T12:00:00Z')
		});
		await testDb.insert(schema.enrollmentToken).values({
			id: hashToken(raw),
			personId: rowId('person-a'),
			expiresAt: unexpiredAt
		});
		const cookies = testCookies();

		expect(await completeEnrollment(raw, 'long-enough-password', cookies, testDb)).toBe(false);

		const people = await testDb
			.select({ passwordHash: schema.person.passwordHash })
			.from(schema.person);
		expect(people[0].passwordHash).toBeNull();
		const tokens = await testDb
			.select({ usedAt: schema.enrollmentToken.usedAt })
			.from(schema.enrollmentToken);
		expect(tokens[0].usedAt).toBeNull();
		expect(await testDb.select().from(schema.session)).toHaveLength(0);
		expect(cookies.get('continuum_session')).toBeUndefined();
	});

	it('allows one concurrent enrollment to commit password, token, and first session', async () => {
		const raw = 'active-person-enrollment-token';
		await makePerson(testDb, {
			id: rowId('person-a'),
			name: 'Person A',
			initials: 'PA'
		});
		await testDb.insert(schema.enrollmentToken).values({
			id: hashToken(raw),
			personId: rowId('person-a'),
			expiresAt: unexpiredAt
		});
		const firstCookies = testCookies();
		const secondCookies = testCookies();

		const attempts = await Promise.all([
			completeEnrollment(raw, 'long-enough-password', firstCookies, testDb),
			completeEnrollment(raw, 'another-long-password', secondCookies, testDb)
		]);
		expect(attempts.filter(Boolean)).toHaveLength(1);

		const people = await testDb
			.select({ passwordHash: schema.person.passwordHash })
			.from(schema.person);
		expect(people[0].passwordHash).not.toBeNull();
		const tokens = await testDb
			.select({ usedAt: schema.enrollmentToken.usedAt })
			.from(schema.enrollmentToken);
		expect(tokens[0].usedAt).not.toBeNull();
		expect(await testDb.select().from(schema.session)).toHaveLength(1);
		expect(
			[firstCookies, secondCookies].filter((cookies) => cookies.get('continuum_session')).length
		).toBe(1);
	});

	it('clears an invalid session cookie and prunes expired rows in bounded batches', async () => {
		await makePerson(testDb, { id: rowId('person-a'), name: 'Person A', initials: 'PA' });
		const cookies = testCookies();
		cookies.set('continuum_session', 'expired-token', { path: '/' });
		await testDb.insert(schema.session).values(
			Array.from({ length: 70 }, (_, index) => ({
				id: index === 0 ? hashToken('expired-token') : `expired-${index}`,
				personId: rowId('person-a'),
				authGeneration: 0,
				expiresAt: new Date('2026-01-01T00:00:00Z')
			}))
		);

		expect(await validateSession(cookies, testDb)).toBeNull();
		expect(cookies.get('continuum_session')).toBeUndefined();
		expect(await pruneExpiredSessions(testDb, 32)).toBe(32);
		expect(await testDb.select().from(schema.session)).toHaveLength(37);
	});

	it('refuses and clears a session from an older authentication generation', async () => {
		await makePerson(testDb, {
			id: rowId('person-a'),
			name: 'Person A',
			initials: 'PA',
			authGeneration: 1
		});
		const cookies = testCookies();
		cookies.set('continuum_session', 'stale-token', { path: '/' });
		await testDb.insert(schema.session).values({
			id: hashToken('stale-token'),
			personId: rowId('person-a'),
			authGeneration: 0,
			expiresAt: unexpiredAt
		});

		expect(await validateSession(cookies, testDb)).toBeNull();
		expect(cookies.get('continuum_session')).toBeUndefined();
		expect(await testDb.select().from(schema.session)).toHaveLength(0);
	});

	it('recognises recent API tokens without refreshing their usage row on every read', async () => {
		const raw = 'api-token-for-refresh-test';
		const initialUse = new Date('2026-08-15T10:00:00.000Z');
		await testDb.insert(schema.apiToken).values({
			id: hashToken(raw),
			label: 'test',
			lastUsedAt: initialUse
		});

		expect(await verifyToken(raw, testDb, new Date('2026-08-15T10:01:00.000Z'))).toEqual({
			access: 'read',
			areas: null
		});
		let rows = await testDb.select().from(schema.apiToken);
		expect(rows[0].lastUsedAt).toEqual(initialUse);

		const laterUse = new Date('2026-08-15T10:10:00.000Z');
		expect(await verifyToken(raw, testDb, laterUse)).toEqual({ access: 'read', areas: null });
		rows = await testDb.select().from(schema.apiToken);
		expect(rows[0].lastUsedAt).toEqual(laterUse);
	});
});
