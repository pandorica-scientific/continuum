// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Reading the Health forms. Every field is optional text to the browser; these
 * turn it into what a column holds, and junk into nothing rather than an error
 * from the database.
 */
import { ENUMS, type EnumKey, type EnumValue } from '#lib/enums.ts';
import { asRowId, NO_SUCH_ROW } from '#lib/ids.ts';

export function textField(form: FormData, name: string, max = 4000): string {
	return String(form.get(name) ?? '')
		.trim()
		.slice(0, max);
}

/** A calendar date, or null for empty or not a date. */
export function dateField(form: FormData, name: string): string | null {
	const raw = textField(form, name, 10);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
	const parsed = new Date(`${raw}T00:00:00Z`);
	return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw ? null : raw;
}

export function boolField(form: FormData, name: string): boolean {
	const raw = form.get(name);
	return raw === 'on' || raw === 'true' || raw === '1';
}

export function enumField<K extends EnumKey>(
	form: FormData,
	name: string,
	key: K,
	fallback: EnumValue<K>
): EnumValue<K> {
	const raw = textField(form, name, 64);
	return (ENUMS[key] as readonly string[]).includes(raw) ? (raw as EnumValue<K>) : fallback;
}

/** An optional reference: empty is null, junk is null too. */
export function optionalId(form: FormData, name: string): string | null {
	const raw = form.get(name);
	if (raw === null || raw === '') return null;
	const id = asRowId(raw);
	return id === NO_SUCH_ROW ? null : id;
}

/** The record a form edits, or null for a new one. */
export function editedId(form: FormData): string | null {
	return optionalId(form, 'id');
}
