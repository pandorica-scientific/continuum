// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Conditions, medication, vaccinations and visits: the parts of a health
 * record that are typed rather than read off paper.
 *
 * Each belongs to one person, and each is a row a document can be filed
 * against — conditions, visits and imaging studies are entities, so a
 * discharge letter links to the visit it came out of the same way a contract
 * links to a property. Medication and vaccinations are lines rather than
 * events with paperwork of their own, so they are not.
 */
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { db, type Queryable } from '#lib/server/db/index.ts';
import { loadRegistry } from './analytes';
import {
	healthCondition,
	healthVisit,
	medication,
	vaccination
} from '#lib/server/db/schema/index.ts';
import type { EnumValue } from '#lib/enums.ts';

// ---- Conditions ----

export interface ConditionRow {
	id: string;
	name: string;
	code: string;
	status: EnumValue<'health_condition.status'>;
	onsetOn: string | null;
	resolvedOn: string | null;
	notes: string;
	/** The tests chosen to follow it, in the order chosen. */
	analyteKeys: string[];
}

/** What the condition form edits; the tests are chosen apart from it. */
export type ConditionInput = Omit<ConditionRow, 'id' | 'analyteKeys'>;

/** More than this is a lab panel, not the few tests that tell one story. */
export const CONDITION_TESTS_MAX = 40;

const conditionColumns = {
	id: healthCondition.id,
	name: healthCondition.name,
	code: healthCondition.code,
	status: healthCondition.status,
	onsetOn: healthCondition.onsetOn,
	resolvedOn: healthCondition.resolvedOn,
	notes: healthCondition.notes,
	analyteKeys: healthCondition.analyteKeys
};

/**
 * A condition or visit id only if it is this person's own: a stale id, or one
 * of someone else's, links to nothing rather than across people or to a row
 * the foreign key would refuse.
 */
export async function ownLink(
	kind: 'condition' | 'visit',
	personId: string,
	id: string | null,
	handle: Queryable = db
): Promise<string | null> {
	if (!id) return null;
	const table = kind === 'condition' ? healthCondition : healthVisit;
	const [row] = await handle
		.select({ id: table.id })
		.from(table)
		.where(and(eq(table.id, id), eq(table.personId, personId)))
		.limit(1);
	return row?.id ?? null;
}

/** Active and chronic first, then what has been resolved, most recent first. */
export async function listConditions(
	personId: string,
	handle: Queryable = db
): Promise<ConditionRow[]> {
	return handle
		.select(conditionColumns)
		.from(healthCondition)
		.where(eq(healthCondition.personId, personId))
		.orderBy(
			sql`case ${healthCondition.status} when 'active' then 0 when 'chronic' then 1 else 2 end`,
			sql`${healthCondition.onsetOn} desc nulls last`,
			asc(healthCondition.name)
		);
}

/** One of this person's conditions, or null for an id that is not theirs. */
export async function loadCondition(
	personId: string,
	id: string,
	handle: Queryable = db
): Promise<ConditionRow | null> {
	const [row] = await handle
		.select(conditionColumns)
		.from(healthCondition)
		.where(and(eq(healthCondition.id, id), eq(healthCondition.personId, personId)))
		.limit(1);
	return row ?? null;
}

/**
 * Which tests follow a condition. Keys the registry does not know are dropped,
 * as are repeats; the order given is kept. False when the condition is not
 * this person's.
 */
export async function setConditionTests(
	personId: string,
	id: string,
	keys: readonly string[],
	handle: Queryable = db
): Promise<boolean> {
	return handle.transaction(async (tx) => {
		const [condition] = await tx
			.select({ id: healthCondition.id })
			.from(healthCondition)
			.where(and(eq(healthCondition.id, id), eq(healthCondition.personId, personId)))
			.for('update');
		if (!condition) return false;
		const registry = await loadRegistry(tx);
		const chosen = [...new Set(keys)]
			.filter((key) => registry.has(key))
			.slice(0, CONDITION_TESTS_MAX);
		await tx.update(healthCondition).set({ analyteKeys: chosen }).where(eq(healthCondition.id, id));
		return true;
	});
}

export async function saveCondition(
	personId: string,
	id: string | null,
	input: ConditionInput,
	handle: Queryable = db
): Promise<string> {
	// Resolved means it has an end; an end means it is resolved.
	const values = {
		...input,
		status: input.resolvedOn ? 'resolved' : input.status,
		resolvedOn: input.status === 'resolved' || input.resolvedOn ? input.resolvedOn : null
	} satisfies ConditionInput;
	if (id) {
		await handle
			.update(healthCondition)
			.set(values)
			.where(and(eq(healthCondition.id, id), eq(healthCondition.personId, personId)));
		return id;
	}
	const newId = uuidv7();
	await handle.insert(healthCondition).values({ id: newId, personId, ...values });
	return newId;
}

export async function deleteCondition(personId: string, id: string, handle: Queryable = db) {
	await handle
		.delete(healthCondition)
		.where(and(eq(healthCondition.id, id), eq(healthCondition.personId, personId)));
}

// ---- Medication ----

export interface MedicationRow {
	id: string;
	name: string;
	strength: string;
	dose: string;
	asNeeded: boolean;
	reason: string;
	conditionId: string | null;
	conditionName: string | null;
	prescriber: string;
	startedOn: string | null;
	stoppedOn: string | null;
	notes: string;
}

export type MedicationInput = Omit<MedicationRow, 'id' | 'conditionName'>;

/** Is this being taken on `today`? Not yet started and already stopped are both no. */
export function isCurrent(
	row: Pick<MedicationRow, 'startedOn' | 'stoppedOn'>,
	today: string
): boolean {
	if (row.startedOn && row.startedOn > today) return false;
	return !row.stoppedOn || row.stoppedOn >= today;
}

export async function listMedications(
	personId: string,
	handle: Queryable = db
): Promise<MedicationRow[]> {
	return handle
		.select({
			id: medication.id,
			name: medication.name,
			strength: medication.strength,
			dose: medication.dose,
			asNeeded: medication.asNeeded,
			reason: medication.reason,
			conditionId: medication.conditionId,
			conditionName: healthCondition.name,
			prescriber: medication.prescriber,
			startedOn: medication.startedOn,
			stoppedOn: medication.stoppedOn,
			notes: medication.notes
		})
		.from(medication)
		.leftJoin(healthCondition, eq(healthCondition.id, medication.conditionId))
		.where(eq(medication.personId, personId))
		.orderBy(
			sql`${medication.stoppedOn} desc nulls first`,
			sql`${medication.startedOn} desc nulls last`,
			asc(medication.name)
		);
}

export async function saveMedication(
	personId: string,
	id: string | null,
	input: MedicationInput,
	handle: Queryable = db
): Promise<string> {
	input = {
		...input,
		conditionId: await ownLink('condition', personId, input.conditionId, handle)
	};
	if (id) {
		await handle
			.update(medication)
			.set(input)
			.where(and(eq(medication.id, id), eq(medication.personId, personId)));
		return id;
	}
	const newId = uuidv7();
	await handle.insert(medication).values({ id: newId, personId, ...input });
	return newId;
}

/** Stop taking something: the row stays, as history the trend charts mark. */
export async function stopMedication(
	personId: string,
	id: string,
	on: string,
	handle: Queryable = db
): Promise<void> {
	await handle
		.update(medication)
		.set({ stoppedOn: sql`greatest(${on}::date, coalesce(${medication.startedOn}, ${on}::date))` })
		.where(and(eq(medication.id, id), eq(medication.personId, personId)));
}

export async function deleteMedication(personId: string, id: string, handle: Queryable = db) {
	await handle
		.delete(medication)
		.where(and(eq(medication.id, id), eq(medication.personId, personId)));
}

// ---- Vaccinations ----

export interface VaccinationRow {
	id: string;
	vaccine: string;
	doseLabel: string;
	givenOn: string;
	nextDueOn: string | null;
	lot: string;
	givenBy: string;
	notes: string;
}

export type VaccinationInput = Omit<VaccinationRow, 'id'>;

export async function listVaccinations(
	personId: string,
	handle: Queryable = db
): Promise<VaccinationRow[]> {
	return handle
		.select({
			id: vaccination.id,
			vaccine: vaccination.vaccine,
			doseLabel: vaccination.doseLabel,
			givenOn: vaccination.givenOn,
			nextDueOn: vaccination.nextDueOn,
			lot: vaccination.lot,
			givenBy: vaccination.givenBy,
			notes: vaccination.notes
		})
		.from(vaccination)
		.where(eq(vaccination.personId, personId))
		.orderBy(desc(vaccination.givenOn), asc(vaccination.vaccine));
}

export async function saveVaccination(
	personId: string,
	id: string | null,
	input: VaccinationInput,
	handle: Queryable = db
): Promise<string> {
	if (id) {
		await handle
			.update(vaccination)
			.set(input)
			.where(and(eq(vaccination.id, id), eq(vaccination.personId, personId)));
		return id;
	}
	const newId = uuidv7();
	await handle.insert(vaccination).values({ id: newId, personId, ...input });
	return newId;
}

export async function deleteVaccination(personId: string, id: string, handle: Queryable = db) {
	await handle
		.delete(vaccination)
		.where(and(eq(vaccination.id, id), eq(vaccination.personId, personId)));
}

/**
 * The next dose of each vaccine, where one is due: only the latest dose of a
 * vaccine counts, so a booster given since does not leave the old reminder.
 */
export function dueVaccinations(
	rows: readonly VaccinationRow[]
): { vaccine: string; dueOn: string; lastOn: string }[] {
	const latest = new Map<string, VaccinationRow>();
	for (const row of rows) {
		const key = row.vaccine.trim().toLowerCase();
		const seen = latest.get(key);
		if (!seen || row.givenOn > seen.givenOn) latest.set(key, row);
	}
	return [...latest.values()]
		.filter((row) => row.nextDueOn)
		.map((row) => ({ vaccine: row.vaccine, dueOn: row.nextDueOn!, lastOn: row.givenOn }))
		.sort((a, b) => a.dueOn.localeCompare(b.dueOn));
}

// ---- Visits ----

export interface VisitRow {
	id: string;
	visitedOn: string;
	kind: EnumValue<'health_visit.kind'>;
	provider: string;
	specialty: string;
	reason: string;
	notes: string;
	conditionId: string | null;
	conditionName: string | null;
}

export type VisitInput = Omit<VisitRow, 'id' | 'conditionName'>;

export async function listVisits(personId: string, handle: Queryable = db): Promise<VisitRow[]> {
	return handle
		.select({
			id: healthVisit.id,
			visitedOn: healthVisit.visitedOn,
			kind: healthVisit.kind,
			provider: healthVisit.provider,
			specialty: healthVisit.specialty,
			reason: healthVisit.reason,
			notes: healthVisit.notes,
			conditionId: healthVisit.conditionId,
			conditionName: healthCondition.name
		})
		.from(healthVisit)
		.leftJoin(healthCondition, eq(healthCondition.id, healthVisit.conditionId))
		.where(eq(healthVisit.personId, personId))
		.orderBy(desc(healthVisit.visitedOn), desc(healthVisit.createdAt));
}

export async function saveVisit(
	personId: string,
	id: string | null,
	input: VisitInput,
	handle: Queryable = db
): Promise<string> {
	input = {
		...input,
		conditionId: await ownLink('condition', personId, input.conditionId, handle)
	};
	if (id) {
		await handle
			.update(healthVisit)
			.set(input)
			.where(and(eq(healthVisit.id, id), eq(healthVisit.personId, personId)));
		return id;
	}
	const newId = uuidv7();
	await handle.insert(healthVisit).values({ id: newId, personId, ...input });
	return newId;
}

export async function deleteVisit(personId: string, id: string, handle: Queryable = db) {
	await handle
		.delete(healthVisit)
		.where(and(eq(healthVisit.id, id), eq(healthVisit.personId, personId)));
}
