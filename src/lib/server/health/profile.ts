// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Who the Health screens are about, and what ranges need to know about them.
 */
import { asc, eq, isNull } from 'drizzle-orm';
import { db, type Queryable } from '#lib/server/db/index.ts';
import { healthProfile, person } from '#lib/server/db/schema/index.ts';
import { ageOn, type RangeSubject } from '#lib/health/ranges.ts';
import type { EnumValue } from '#lib/enums.ts';

export interface HealthPerson {
	id: string;
	name: string;
}

export interface HealthProfile {
	personId: string;
	name: string;
	sex: EnumValue<'health_profile.sex'> | null;
	bornOn: string | null;
	/** From the household screen; the fallback when no birth date is given here. */
	birthYear: number | null;
	bloodType: string;
	allergies: string;
	notes: string;
}

/** Everybody the household still has, in the order Settings lists them. */
export async function healthPeople(handle: Queryable = db): Promise<HealthPerson[]> {
	return handle
		.select({ id: person.id, name: person.name })
		.from(person)
		.where(isNull(person.deactivatedAt))
		.orderBy(asc(person.createdAt), asc(person.name));
}

/**
 * The person a Health screen opens on: the one named in `?person=`, else the
 * person signed in, else the first. A stale id in a bookmark falls back
 * rather than 404ing — the screen is still useful about somebody.
 */
export function choosePerson(
	people: readonly HealthPerson[],
	requested: string | null,
	signedIn: string | null
): HealthPerson | null {
	return (
		people.find((p) => p.id === requested) ??
		people.find((p) => p.id === signedIn) ??
		people[0] ??
		null
	);
}

export async function loadProfile(
	personId: string,
	handle: Queryable = db
): Promise<HealthProfile | null> {
	const [row] = await handle
		.select({
			personId: person.id,
			name: person.name,
			birthYear: person.birthYear,
			sex: healthProfile.sex,
			bornOn: healthProfile.bornOn,
			bloodType: healthProfile.bloodType,
			allergies: healthProfile.allergies,
			notes: healthProfile.notes
		})
		.from(person)
		.leftJoin(healthProfile, eq(healthProfile.personId, person.id))
		.where(eq(person.id, personId))
		.limit(1);
	if (!row) return null;
	return {
		personId: row.personId,
		name: row.name,
		birthYear: row.birthYear,
		sex: row.sex ?? null,
		bornOn: row.bornOn ?? null,
		bloodType: row.bloodType ?? '',
		allergies: row.allergies ?? '',
		notes: row.notes ?? ''
	};
}

export interface ProfileInput {
	sex: EnumValue<'health_profile.sex'> | null;
	bornOn: string | null;
	bloodType: string;
	allergies: string;
	notes: string;
}

export async function saveProfile(
	personId: string,
	input: ProfileInput,
	handle: Queryable = db
): Promise<void> {
	const values = { ...input, updatedAt: new Date() };
	await handle
		.insert(healthProfile)
		.values({ personId, ...values })
		.onConflictDoUpdate({ target: healthProfile.personId, set: values });
}

/** Sex and age on a given day, for choosing a typical range. */
export function rangeSubjectOn(profile: HealthProfile | null, on: string | null): RangeSubject {
	if (!profile) return { sex: null, age: null };
	const day = on ?? new Date().toISOString().slice(0, 10);
	return {
		sex: profile.sex,
		age: ageOn(day, { date: profile.bornOn, year: profile.birthYear })
	};
}

/**
 * The person a form posted, if they are still in the household. Every Health
 * action carries the person it is about, so a tab left open on one person
 * cannot write to whoever the cookie says now.
 */
export async function postedPerson(raw: unknown, handle: Queryable = db): Promise<string | null> {
	if (typeof raw !== 'string' || raw === '') return null;
	const people = await healthPeople(handle);
	return people.find((p) => p.id === raw)?.id ?? null;
}
