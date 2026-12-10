// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The demo household's health record: enough history that every Health
 * screen has something true-looking on it.
 *
 * Jana has an underactive thyroid, found two and a half years ago, and the
 * results show what treatment did: TSH high at diagnosis, falling once
 * levothyroxine started, nudged by a dose change. Petr's cholesterol crept up
 * until a statin started. Values are entered the way a lab printed them, in
 * the lab's own units, and go through the same conversion and flagging a real
 * report does — so the demo also exercises the code it shows off.
 */
import { uuidv7 } from 'uuidv7';
import { db, type Db } from '#lib/server/db/index.ts';
import {
	healthCondition,
	healthProfile,
	healthVisit,
	labReport,
	labResult,
	medication,
	vaccination
} from '#lib/server/db/schema/index.ts';
import { catalogueAnalyte } from '#lib/health/catalogue.ts';
import { resolveRow } from '#lib/health/canonical.ts';
import { ageOn } from '#lib/health/ranges.ts';

const DAY = 86_400_000;
const isoDay = (offsetDays: number): string =>
	new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);

/** One printed line: name as the lab wrote it, value, unit, printed range. */
type Line = [
	analyte: string,
	rawName: string,
	value: number,
	unit: string,
	low: number | null,
	high: number | null
];

interface DemoReport {
	daysAgo: number;
	lab: string;
	lines: Line[];
}

const JANA_REPORTS: DemoReport[] = [
	{
		daysAgo: 905,
		lab: 'Synlab Praha',
		lines: [
			['tsh', 'S-TSH', 8.9, 'mIU/l', 0.27, 4.2],
			['ft4', 'S-fT4', 9.8, 'pmol/l', 12, 22],
			['anti_tpo', 'S-anti-TPO', 412, 'kIU/l', null, 34],
			['hgb', 'B-Hemoglobin', 124, 'g/l', 120, 160],
			['ferritin', 'S-Ferritin', 14, 'µg/l', 13, 150],
			['cholesterol', 'S-Cholesterol', 5.9, 'mmol/l', 2.9, 5.0],
			['glucose', 'S-Glukóza', 4.9, 'mmol/l', 3.9, 5.6]
		]
	},
	{
		daysAgo: 820,
		lab: 'Synlab Praha',
		lines: [
			['tsh', 'S-TSH', 5.1, 'mIU/l', 0.27, 4.2],
			['ft4', 'S-fT4', 12.6, 'pmol/l', 12, 22]
		]
	},
	{
		daysAgo: 640,
		lab: 'Synlab Praha',
		lines: [
			['tsh', 'S-TSH', 3.4, 'mIU/l', 0.27, 4.2],
			['ft4', 'S-fT4', 14.1, 'pmol/l', 12, 22],
			['hgb', 'B-Hemoglobin', 129, 'g/l', 120, 160],
			['ferritin', 'S-Ferritin', 22, 'µg/l', 13, 150]
		]
	},
	{
		daysAgo: 410,
		lab: 'Synlab Praha',
		lines: [
			['tsh', 'S-TSH', 4.8, 'mIU/l', 0.27, 4.2],
			['ft4', 'S-fT4', 12.2, 'pmol/l', 12, 22],
			['cholesterol', 'S-Cholesterol', 5.3, 'mmol/l', 2.9, 5.0],
			['vitamin_d', 'S-25-OH vitamin D', 18, 'ng/ml', 30, 100]
		]
	},
	{
		// A different lab, in other units — converted onto the same lines.
		daysAgo: 230,
		lab: 'Labor Berlin',
		lines: [
			['tsh', 'TSH basal', 2.1, 'mU/l', 0.4, 4.0],
			['ft4', 'fT4', 1.2, 'ng/dl', 0.93, 1.7],
			['hgb', 'Hämoglobin', 13.4, 'g/dl', 12, 16],
			['ferritin', 'Ferritin', 41, 'ng/ml', 15, 150],
			['vitamin_d', '25-OH-Vitamin D3', 34, 'ng/ml', 30, 100]
		]
	},
	{
		daysAgo: 24,
		lab: 'Synlab Praha',
		lines: [
			// Up again since the calcium tablets started: the pattern the
			// levothyroxine-with-binders rule is there to point out.
			['tsh', 'S-TSH', 4.6, 'mIU/l', 0.27, 4.2],
			['ft4', 'S-fT4', 13.4, 'pmol/l', 12, 22],
			['calcium', 'S-Vápník', 2.36, 'mmol/l', 2.15, 2.55],
			['albumin', 'S-Albumin', 44, 'g/l', 35, 52],
			['hgb', 'B-Hemoglobin', 133, 'g/l', 120, 160],
			['ferritin', 'S-Ferritin', 58, 'µg/l', 13, 150],
			['cholesterol', 'S-Cholesterol', 4.8, 'mmol/l', 2.9, 5.0],
			['glucose', 'S-Glukóza', 5.1, 'mmol/l', 3.9, 5.6],
			['vitamin_d', 'S-25-OH vitamin D', 41, 'ng/ml', 30, 100]
		]
	}
];

const PETR_REPORTS: DemoReport[] = [
	{
		daysAgo: 1100,
		lab: 'Synlab Praha',
		lines: [
			['cholesterol', 'S-Cholesterol', 5.6, 'mmol/l', 2.9, 5.0],
			['ldl', 'S-LDL cholesterol', 3.6, 'mmol/l', 1.2, 3.0],
			['hdl', 'S-HDL cholesterol', 1.1, 'mmol/l', 1.0, 2.1],
			['triglycerides', 'S-Triacylglyceroly', 1.9, 'mmol/l', 0.45, 1.7],
			['glucose', 'S-Glukóza', 5.4, 'mmol/l', 3.9, 5.6],
			['alt', 'S-ALT', 0.71, 'µkat/l', 0.1, 0.78]
		]
	},
	{
		daysAgo: 720,
		lab: 'Synlab Praha',
		lines: [
			['cholesterol', 'S-Cholesterol', 6.3, 'mmol/l', 2.9, 5.0],
			['ldl', 'S-LDL cholesterol', 4.2, 'mmol/l', 1.2, 3.0],
			['hdl', 'S-HDL cholesterol', 1.0, 'mmol/l', 1.0, 2.1],
			['triglycerides', 'S-Triacylglyceroly', 2.3, 'mmol/l', 0.45, 1.7],
			['glucose', 'S-Glukóza', 5.8, 'mmol/l', 3.9, 5.6],
			['hba1c', 'B-HbA1c', 39, 'mmol/mol', 20, 42]
		]
	},
	{
		daysAgo: 520,
		lab: 'Synlab Praha',
		lines: [
			['cholesterol', 'S-Cholesterol', 4.9, 'mmol/l', 2.9, 5.0],
			['ldl', 'S-LDL cholesterol', 2.8, 'mmol/l', 1.2, 3.0],
			['alt', 'S-ALT', 0.82, 'µkat/l', 0.1, 0.78],
			['ck', 'S-CK', 2.9, 'µkat/l', 0.5, 3.2]
		]
	},
	{
		daysAgo: 300,
		lab: 'Synlab Praha',
		lines: [
			['alt', 'S-ALT', 0.86, 'µkat/l', 0.1, 0.78],
			['ast', 'S-AST', 0.62, 'µkat/l', 0.1, 0.72]
		]
	},
	{
		daysAgo: 60,
		lab: 'Synlab Praha',
		lines: [
			// A Czech lab's aPTT: a ratio, no seconds anywhere on the paper.
			['aptt_ratio', 'APTT', 1.04, 'R', 0.8, 1.2],
			['cholesterol', 'S-Cholesterol', 4.4, 'mmol/l', 2.9, 5.0],
			['ldl', 'S-LDL cholesterol', 2.3, 'mmol/l', 1.2, 3.0],
			['hdl', 'S-HDL cholesterol', 1.2, 'mmol/l', 1.0, 2.1],
			['triglycerides', 'S-Triacylglyceroly', 1.5, 'mmol/l', 0.45, 1.7],
			['glucose', 'S-Glukóza', 5.5, 'mmol/l', 3.9, 5.6],
			['hba1c', 'B-HbA1c', 40, 'mmol/mol', 20, 42],
			// Still a little above range a year on from the first: the
			// persistent-ALT trend, on a statin whose label asks for liver tests.
			['alt', 'S-ALT', 0.91, 'µkat/l', 0.1, 0.78]
		]
	}
];

async function seedReports(
	personId: string,
	sex: 'female' | 'male',
	bornOn: string,
	reports: DemoReport[],
	handle: Db
): Promise<void> {
	for (const report of reports) {
		const reportId = uuidv7();
		const collectedOn = isoDay(-report.daysAgo);
		await handle.insert(labReport).values({
			id: reportId,
			personId,
			collectedOn,
			labName: report.lab,
			status: 'confirmed',
			source: 'manual',
			confirmedAt: new Date(Date.now() - (report.daysAgo - 2) * DAY)
		});
		const subject = { sex, age: ageOn(collectedOn, { date: bornOn, year: null }) };
		await handle.insert(labResult).values(
			report.lines.map(([key, rawName, value, unit, low, high], sort) => {
				const analyte = catalogueAnalyte(key)!;
				const resolved = resolveRow(
					{
						value,
						comparator: null,
						valueText: null,
						unit,
						rangeLow: low,
						rangeHigh: high,
						printedFlag: null
					},
					analyte,
					subject
				);
				const range =
					low !== null && high !== null ? `${low} - ${high}` : high !== null ? `< ${high}` : null;
				return {
					id: uuidv7(),
					reportId,
					sort,
					rawName,
					rawValue: String(value).replace('.', ','),
					rawUnit: unit,
					rawRange: range,
					line: [rawName, value, unit, range ?? ''].join('\t'),
					analyteKey: key,
					matchedBy: 'exact',
					value,
					unit,
					rangeLow: low,
					rangeHigh: high,
					canonicalValue: resolved.canonicalValue,
					canonicalLow: resolved.canonicalLow,
					canonicalHigh: resolved.canonicalHigh,
					flag: resolved.flag,
					warnings: resolved.warnings,
					included: true
				};
			})
		);
	}
}

export async function seedDemoHealth(
	people: { jana: string; petr: string },
	handle: Db = db
): Promise<void> {
	const janaBirth = '1988-04-17';
	const petrBirth = '1985-11-02';
	await handle.insert(healthProfile).values([
		{
			personId: people.jana,
			sex: 'female',
			bornOn: janaBirth,
			bloodType: 'A+',
			allergies: 'Penicillin (rash)'
		},
		{ personId: people.petr, sex: 'male', bornOn: petrBirth, bloodType: '0+', allergies: '' }
	]);

	// ---- Jana ----
	const thyroid = uuidv7();
	await handle.insert(healthCondition).values([
		{
			id: thyroid,
			personId: people.jana,
			name: 'Hypothyroidism (Hashimoto’s)',
			code: 'E06.3',
			status: 'chronic',
			onsetOn: isoDay(-900),
			notes: 'Found on a routine check-up after months of tiredness. Anti-TPO strongly positive.'
		},
		{
			id: uuidv7(),
			personId: people.jana,
			name: 'Iron deficiency',
			code: 'E61.1',
			status: 'resolved',
			onsetOn: isoDay(-905),
			resolvedOn: isoDay(-230)
		}
	]);
	await handle.insert(medication).values([
		{
			id: uuidv7(),
			personId: people.jana,
			name: 'Euthyrox',
			strength: '50 µg',
			dose: '1 tablet in the morning, 30 minutes before breakfast',
			conditionId: thyroid,
			prescriber: 'MUDr. Svobodová',
			startedOn: isoDay(-880),
			stoppedOn: isoDay(-400)
		},
		{
			id: uuidv7(),
			personId: people.jana,
			name: 'Euthyrox',
			strength: '75 µg',
			dose: '1 tablet in the morning, 30 minutes before breakfast',
			conditionId: thyroid,
			prescriber: 'MUDr. Svobodová',
			startedOn: isoDay(-399)
		},
		{
			id: uuidv7(),
			personId: people.jana,
			name: 'Ferrous sulfate',
			strength: '100 mg',
			dose: '1 tablet daily',
			reason: 'Low ferritin',
			startedOn: isoDay(-880),
			stoppedOn: isoDay(-500)
		},
		{
			id: uuidv7(),
			personId: people.jana,
			name: 'Vitamin D3',
			strength: '2000 IU',
			dose: '1 capsule daily, October to April',
			startedOn: isoDay(-400)
		},
		{
			id: uuidv7(),
			personId: people.jana,
			name: 'Calcichew D3',
			strength: '500 mg / 400 IU',
			dose: '1 tablet with breakfast',
			reason: 'Low bone density',
			startedOn: isoDay(-200)
		},
		{
			id: uuidv7(),
			personId: people.jana,
			name: 'Ibuprofen',
			strength: '400 mg',
			asNeeded: true,
			reason: 'Headaches',
			startedOn: isoDay(-2000)
		}
	]);
	await handle.insert(healthVisit).values([
		{
			id: uuidv7(),
			personId: people.jana,
			visitedOn: isoDay(-898),
			kind: 'specialist',
			specialty: 'Endocrinology',
			provider: 'MUDr. Svobodová',
			reason: 'Raised TSH on a routine check',
			notes: 'Hashimoto’s confirmed by ultrasound and antibodies. Start levothyroxine 50 µg.',
			conditionId: thyroid
		},
		{
			id: uuidv7(),
			personId: people.jana,
			visitedOn: isoDay(-402),
			kind: 'specialist',
			specialty: 'Endocrinology',
			provider: 'MUDr. Svobodová',
			reason: 'TSH drifting up again',
			notes: 'Dose raised to 75 µg. Recheck in six months.',
			conditionId: thyroid
		},
		{
			id: uuidv7(),
			personId: people.jana,
			visitedOn: isoDay(-22),
			kind: 'checkup',
			specialty: 'General practice',
			provider: 'MUDr. Král',
			reason: 'Yearly check-up'
		}
	]);
	await seedReports(people.jana, 'female', janaBirth, JANA_REPORTS, handle);

	// ---- Petr ----
	await handle.insert(medication).values({
		id: uuidv7(),
		personId: people.petr,
		name: 'Atorvastatin',
		strength: '20 mg',
		dose: '1 tablet in the evening',
		reason: 'Raised LDL cholesterol',
		prescriber: 'MUDr. Král',
		startedOn: isoDay(-700)
	});
	await handle.insert(healthVisit).values({
		id: uuidv7(),
		personId: people.petr,
		visitedOn: isoDay(-705),
		kind: 'checkup',
		specialty: 'General practice',
		provider: 'MUDr. Král',
		reason: 'Cholesterol results',
		notes:
			'LDL 4.2 on diet alone. Start atorvastatin 20 mg, recheck lipids and liver in three months.'
	});
	await seedReports(people.petr, 'male', petrBirth, PETR_REPORTS, handle);

	// ---- Both ----
	await handle.insert(vaccination).values([
		{
			id: uuidv7(),
			personId: people.jana,
			vaccine: 'Tetanus, diphtheria',
			doseLabel: 'booster',
			givenOn: isoDay(-3300),
			nextDueOn: isoDay(-3300 + 3650),
			givenBy: 'MUDr. Král'
		},
		{
			id: uuidv7(),
			personId: people.jana,
			vaccine: 'Influenza',
			doseLabel: '2025/26',
			givenOn: isoDay(-50),
			nextDueOn: isoDay(-50 + 365)
		},
		{
			id: uuidv7(),
			personId: people.petr,
			vaccine: 'Tick-borne encephalitis',
			doseLabel: 'booster',
			givenOn: isoDay(-1900),
			nextDueOn: isoDay(-1900 + 1825)
		},
		{
			id: uuidv7(),
			personId: people.petr,
			vaccine: 'Influenza',
			doseLabel: '2025/26',
			givenOn: isoDay(-48),
			nextDueOn: isoDay(-48 + 365)
		}
	]);
}
