// SPDX-License-Identifier: AGPL-3.0-or-later
import { eq } from 'drizzle-orm';
import { db, type Db } from '#lib/server/db/index.ts';
import { document, loan, tenancy } from '#lib/server/db/schema/index.ts';
import { bindingIsWritable, type OriginBinding } from '#lib/calendar/keys.ts';
import { recordConflict } from '#lib/server/calendar/conflicts.ts';

// Write-back: a date moved in Google or iCloud, applied to the ledger row that
// produced it. The one path where a calendar client edits ledger data — kept
// narrow to DATE fields on scheduling-fact rows, and every write is recorded.

// WRITABLE_BINDINGS lives in #lib/calendar/keys, not here, so the pure merge
// and this file share one source of truth for which fields are writable.
export { bindingIsWritable };

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * What to store for a given binding and a new date.
 *
 * `loan.paymentDay` is a day-of-month integer rather than a date, so a move to
 * the 20th stores 20 — which is also why moving one month's payment moves every
 * month's. See applyWriteBack.
 */
export function writeBackValue(
	binding: OriginBinding | null,
	newDate: string
): string | number | null {
	if (!bindingIsWritable(binding)) return null;
	if (!ISO_DAY.test(newDate) || Number.isNaN(new Date(newDate).getTime())) return null;

	if (binding!.table === 'loan' && binding!.field === 'paymentDay') {
		return Number(newDate.slice(8, 10));
	}
	return newDate;
}

interface WriteBackResult {
	ok: boolean;
	/** Human-readable, and shown in the briefing. */
	message: string;
}

/**
 * Apply a remote date move to the ledger, and record that it happened.
 *
 * The write and the record are one transaction: a change to a mortgage's payment
 * day that nobody can trace afterwards is worse than not making it.
 */
export async function applyWriteBack(
	binding: OriginBinding,
	newDate: string,
	context: { localKey: string; accountId: string; ours: unknown; theirs: unknown },
	handle: Db = db
): Promise<WriteBackResult> {
	const value = writeBackValue(binding, newDate);
	if (value === null) {
		return { ok: false, message: 'That change is not one a calendar edit can make.' };
	}

	return handle.transaction(async (tx) => {
		let message: string;

		if (binding.table === 'loan') {
			const [row] = await tx.select().from(loan).where(eq(loan.id, binding.rowId)).limit(1);
			if (!row) return { ok: false, message: 'The loan behind that event is gone.' };

			await tx
				.update(loan)
				.set({ paymentDay: value as number })
				.where(eq(loan.id, binding.rowId));

			// paymentDay is a day-of-month: moving one month's payment moves them all.
			message =
				`${row.name}: the payment day changed from ${row.paymentDay} to ${value} — ` +
				`every month, from a calendar edit.`;
		} else if (binding.table === 'tenancy') {
			const [row] = await tx.select().from(tenancy).where(eq(tenancy.id, binding.rowId)).limit(1);
			if (!row) return { ok: false, message: 'The tenancy behind that event is gone.' };

			const field = binding.field === 'endsOn' ? 'endsOn' : 'renewalNoticeOn';
			await tx
				.update(tenancy)
				.set({ [field]: value as string })
				.where(eq(tenancy.id, binding.rowId));

			message =
				field === 'endsOn'
					? `${row.tenantName}: the lease end moved to ${value}, from a calendar edit.`
					: `${row.tenantName}: the renewal notice date moved to ${value}, from a calendar edit.`;
		} else {
			const [row] = await tx.select().from(document).where(eq(document.id, binding.rowId)).limit(1);
			if (!row) return { ok: false, message: 'The document behind that event is gone.' };

			await tx
				.update(document)
				.set({ expiresOn: value as string })
				.where(eq(document.id, binding.rowId));

			message = `${row.name}: the expiry moved to ${value}, from a calendar edit.`;
		}

		await recordConflict(tx, {
			localKey: context.localKey,
			accountId: context.accountId,
			ours: context.ours,
			theirs: context.theirs,
			resolution: 'wrote-back'
		});

		return { ok: true, message };
	});
}
