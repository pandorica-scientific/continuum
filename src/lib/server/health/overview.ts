// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * One person's health on one screen: what is going on now, and what happened.
 *
 * Built from the other modules' lists rather than its own queries, so the
 * Overview cannot disagree with the screen a tile links to.
 */
import { db, type Queryable } from '#lib/server/db/index.ts';
import { analyteSummaries, listReports, type AnalyteSummary } from './labs';
import {
	dueVaccinations,
	isCurrent,
	listConditions,
	listMedications,
	listVaccinations,
	listVisits,
	type ConditionRow,
	type MedicationRow
} from './records';
import { listStudies } from './imaging';

export type TimelineKind = 'lab' | 'visit' | 'imaging' | 'condition' | 'medication' | 'vaccine';

export interface TimelineEntry {
	on: string;
	kind: TimelineKind;
	title: string;
	detail: string;
	href: string;
}

export interface HealthOverview {
	conditions: ConditionRow[];
	medications: MedicationRow[];
	/** Latest value of every analyte whose latest value is outside its range. */
	outOfRange: AnalyteSummary[];
	analyteCount: number;
	lastLabOn: string | null;
	draftReports: number;
	vaccinesDue: { vaccine: string; dueOn: string; lastOn: string }[];
	timeline: TimelineEntry[];
}

const TIMELINE_LENGTH = 16;

export async function healthOverview(
	personId: string,
	today: string,
	query: string,
	handle: Queryable = db
): Promise<HealthOverview> {
	const [conditions, medications, vaccinations, visits, reports, summaries, studies] =
		await Promise.all([
			listConditions(personId, handle),
			listMedications(personId, handle),
			listVaccinations(personId, handle),
			listVisits(personId, handle),
			listReports(personId, handle),
			analyteSummaries(personId, handle),
			listStudies(personId, handle)
		]);

	const timeline: TimelineEntry[] = [];
	for (const report of reports) {
		if (report.status !== 'confirmed' || !report.collectedOn) continue;
		timeline.push({
			on: report.collectedOn,
			kind: 'lab',
			title: report.labName ? `Lab results · ${report.labName}` : 'Lab results',
			detail:
				report.flagged > 0
					? `${report.results} results, ${report.flagged} outside range`
					: `${report.results} results`,
			href: `/health/labs/${report.id}${query}`
		});
	}
	for (const visit of visits) {
		timeline.push({
			on: visit.visitedOn,
			kind: 'visit',
			title: visit.specialty || visit.provider || 'Visit',
			detail: visit.reason,
			href: `/health/visits${query}`
		});
	}
	for (const study of studies) {
		if (!study.takenOn) continue;
		timeline.push({
			on: study.takenOn,
			kind: 'imaging',
			title: study.title,
			detail: study.findings,
			href: `/health/imaging${query}`
		});
	}
	for (const condition of conditions) {
		if (condition.onsetOn) {
			timeline.push({
				on: condition.onsetOn,
				kind: 'condition',
				title: condition.name,
				detail: 'Diagnosed',
				href: `/health/conditions${query}`
			});
		}
		if (condition.resolvedOn) {
			timeline.push({
				on: condition.resolvedOn,
				kind: 'condition',
				title: condition.name,
				detail: 'Resolved',
				href: `/health/conditions${query}`
			});
		}
	}
	for (const row of medications) {
		const label = [row.name, row.strength].filter(Boolean).join(' ');
		if (row.startedOn) {
			timeline.push({
				on: row.startedOn,
				kind: 'medication',
				title: label,
				detail: 'Started',
				href: `/health/medications${query}`
			});
		}
		if (row.stoppedOn && row.stoppedOn <= today) {
			timeline.push({
				on: row.stoppedOn,
				kind: 'medication',
				title: label,
				detail: 'Stopped',
				href: `/health/medications${query}`
			});
		}
	}
	for (const row of vaccinations) {
		timeline.push({
			on: row.givenOn,
			kind: 'vaccine',
			title: row.vaccine,
			detail: row.doseLabel,
			href: `/health/visits${query}`
		});
	}
	timeline.sort((a, b) => b.on.localeCompare(a.on));

	const confirmed = reports.filter((report) => report.status === 'confirmed' && report.collectedOn);
	return {
		conditions: conditions.filter((row) => row.status !== 'resolved'),
		medications: medications.filter((row) => isCurrent(row, today)),
		outOfRange: summaries.filter((summary) =>
			['low', 'high', 'abnormal'].includes(summary.latest.flag ?? '')
		),
		analyteCount: summaries.length,
		lastLabOn: confirmed.reduce<string | null>(
			(latest, report) => (!latest || report.collectedOn! > latest ? report.collectedOn : latest),
			null
		),
		draftReports: reports.filter((report) => report.status === 'draft').length,
		vaccinesDue: dueVaccinations(vaccinations),
		timeline: timeline.filter((entry) => entry.on <= today).slice(0, TIMELINE_LENGTH)
	};
}
