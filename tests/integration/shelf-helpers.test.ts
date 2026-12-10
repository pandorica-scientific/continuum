import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { shelfIdByKey, systemShelfId } from '#lib/server/documents/shelves.ts';
import { ALL_MIGRATIONS, startPostgres, type Harness } from './harness';

/**
 * A shelf key is resolved in one place, and an unknown one is loud: a
 * fallback to inbox would file a document nobody looks for and drift
 * silently from the set the database accepts.
 */
let harness: Harness;

beforeAll(async () => {
	harness = await startPostgres('shelf-helpers', { max: 1 });
	await harness.applyMigrations(ALL_MIGRATIONS);
}, 180_000);

afterAll(async () => {
	await harness?.stop();
});

describe('shelf helpers', () => {
	it('resolves a key to the seeded row', async () => {
		const id = await shelfIdByKey('income_tax', harness.db);
		const [row] = await harness.sql<{ key: string }[]>`select key from shelf where id = ${id}`;
		expect(row.key).toBe('income_tax');
	});

	it('throws on a key nobody seeded, rather than filing into nowhere', async () => {
		// A missing key is a defect in this repo, not a user's mistake.
		await expect(shelfIdByKey('payslips', harness.db)).rejects.toThrow(/payslips/);
	});

	it('resolves the two system shelves', async () => {
		const inbox = await systemShelfId('inbox', harness.db);
		const statements = await systemShelfId('statements', harness.db);
		expect(inbox).not.toBe(statements);
		const rows = await harness.sql<{ system: boolean }[]>`
			select system from shelf where id in (${inbox}, ${statements})`;
		expect(rows.every((r) => r.system)).toBe(true);
	});
});
