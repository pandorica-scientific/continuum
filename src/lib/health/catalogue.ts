// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The blood tests a household is likely to have printed on a report, and what
 * is known about each one regardless of which lab measured it.
 *
 * Facts about substances, not about a household — which is why this is a list
 * in code and not rows somebody seeded: a molar mass does not change because a
 * family prefers different words for it. What a household DOES get a say in is
 * kept elsewhere: the wording a particular lab used is learned from every
 * confirmed report (`lab_alias`), and a test this list does not know becomes an
 * analyte of the household's own (`lab_analyte`).
 *
 * Names: English, Czech, Polish, German and Spanish, plus every abbreviation a
 * lab is known to print. A name does not have to be here to be matched —
 * `$lib/health/names` also accepts a shortened form whose words are prefixes of
 * a name's words ("Chol. celk." for "Cholesterol celkový") and a one-letter
 * slip in a long name — so the aliases are the spellings those rules cannot
 * reach: the acronyms, and names that are a different word altogether.
 *
 * Canonical unit: the one most labs print, so a chart reads in the unit the
 * paper does. SI wherever Europe reports it that way, which is everywhere
 * except the enzymes (U/L, not µkat/l — the Czech habit converts exactly) and
 * the handful where mass units are the norm (ferritin, CRP, PSA).
 *
 * Reference ranges: TYPICAL adult and paediatric ranges, used only when a
 * report printed none, and labelled as such on screen. The range printed on a
 * report is that lab's, for that method, and always wins. LOINC codes are given
 * where the code for the canonical unit's property is certain and omitted
 * otherwise: a missing code is a gap, a wrong one is a lie.
 */
import type { ConversionFacts } from './units';

export type Sex = 'female' | 'male';

/** One band of a reference range. `ageFrom` inclusive, `ageTo` exclusive, in years. */
export interface RangeRule {
	sex?: Sex;
	ageFrom?: number;
	ageTo?: number;
	low?: number;
	high?: number;
}

export const ANALYTE_CATEGORIES = {
	blood_count: 'Blood count',
	differential: 'White cell differential',
	metabolic: 'Glucose & metabolism',
	kidney: 'Kidneys',
	electrolytes: 'Electrolytes & minerals',
	liver: 'Liver',
	pancreas: 'Pancreas & muscle',
	lipids: 'Lipids',
	thyroid: 'Thyroid',
	iron: 'Iron',
	vitamins: 'Vitamins',
	inflammation: 'Inflammation',
	coagulation: 'Coagulation',
	hormones: 'Hormones',
	cardiac: 'Heart',
	other: 'Other'
} as const;

export type AnalyteCategory = keyof typeof ANALYTE_CATEGORIES;

export interface AnalyteNames {
	en: string;
	cs?: string;
	pl?: string;
	de?: string;
	es?: string;
}

export interface Analyte extends ConversionFacts {
	key: string;
	category: AnalyteCategory;
	names: AnalyteNames;
	/** Abbreviations and other spellings, in any language. */
	aliases: readonly string[];
	/** Digits a value is shown with in the canonical unit. */
	decimals: number;
	loinc?: string;
	ranges: readonly RangeRule[];
	/**
	 * What a living person can have, in the canonical unit. A reading outside
	 * this is almost certainly a misread — a decimal comma lost, a unit wrong —
	 * and the review form says so rather than charting it.
	 */
	plausible: readonly [number, number];
}

// The white-cell differential is printed twice, as a share and as a count, and
// labs print both under the same word. The two analytes share every name; the
// unit decides between them (see `names.ts`), and the `pct`/`abs` token a
// normalised name carries for `%`, `rel.`, `#` and `abs.` decides when it can.
function differential(
	stem: string,
	names: AnalyteNames,
	aliases: string[],
	pct: { loinc: string; ranges: RangeRule[] },
	abs: { loinc: string; ranges: RangeRule[] }
): Analyte[] {
	const all = [...Object.values(names), ...aliases];
	return [
		{
			key: `${stem}_pct`,
			category: 'differential',
			names: Object.fromEntries(
				Object.entries(names).map(([lang, name]) => [lang, `${name} %`])
			) as unknown as AnalyteNames,
			aliases: [...all, ...all.map((name) => `${name} pct`)],
			canonicalUnit: '%',
			decimals: 1,
			loinc: pct.loinc,
			ranges: pct.ranges,
			plausible: [0, 100]
		},
		{
			key: `${stem}_abs`,
			category: 'differential',
			names: Object.fromEntries(
				Object.entries(names).map(([lang, name]) => [lang, `${name} #`])
			) as unknown as AnalyteNames,
			aliases: [...all, ...all.map((name) => `${name} abs`)],
			canonicalUnit: '10^9/L',
			decimals: 2,
			loinc: abs.loinc,
			ranges: abs.ranges,
			plausible: [0, 300]
		}
	];
}

export const CATALOGUE: readonly Analyte[] = [
	// ---- Blood count ----
	{
		key: 'wbc',
		category: 'blood_count',
		names: {
			en: 'White blood cells',
			cs: 'Leukocyty',
			pl: 'Leukocyty',
			de: 'Leukozyten',
			es: 'Leucocitos'
		},
		aliases: [
			'WBC',
			'Leu',
			'Leuko',
			'Leukocytes',
			'Leucocytes',
			'Krwinki białe',
			'Glóbulos blancos'
		],
		canonicalUnit: '10^9/L',
		decimals: 1,
		loinc: '6690-2',
		ranges: [
			{ ageTo: 1, low: 6, high: 17.5 },
			{ ageFrom: 1, ageTo: 6, low: 5, high: 15.5 },
			{ ageFrom: 6, ageTo: 12, low: 4.5, high: 13.5 },
			{ ageFrom: 12, ageTo: 18, low: 4.5, high: 11 },
			{ ageFrom: 18, low: 4, high: 10 }
		],
		plausible: [0.1, 500]
	},
	{
		key: 'rbc',
		category: 'blood_count',
		names: {
			en: 'Red blood cells',
			cs: 'Erytrocyty',
			pl: 'Erytrocyty',
			de: 'Erythrozyten',
			es: 'Hematíes'
		},
		aliases: [
			'RBC',
			'Ery',
			'Erys',
			'Erythrocytes',
			'Krwinki czerwone',
			'Eritrocitos',
			'Glóbulos rojos'
		],
		canonicalUnit: '10^12/L',
		decimals: 2,
		loinc: '789-8',
		ranges: [
			{ ageFrom: 1, ageTo: 12, low: 3.9, high: 5.3 },
			{ ageFrom: 12, ageTo: 18, sex: 'female', low: 3.8, high: 5.1 },
			{ ageFrom: 12, ageTo: 18, sex: 'male', low: 4.1, high: 5.5 },
			{ ageFrom: 18, sex: 'female', low: 3.8, high: 5.2 },
			{ ageFrom: 18, sex: 'male', low: 4, high: 5.8 }
		],
		plausible: [0.5, 10]
	},
	{
		key: 'hgb',
		category: 'blood_count',
		names: {
			en: 'Haemoglobin',
			cs: 'Hemoglobin',
			pl: 'Hemoglobina',
			de: 'Hämoglobin',
			es: 'Hemoglobina'
		},
		aliases: ['HGB', 'Hb', 'Hgb', 'Hemoglobin', 'Haemoglobin', 'Hämoglobin'],
		canonicalUnit: 'g/L',
		decimals: 0,
		// Some German and Dutch labs print mmol/L, counted per haem.
		molarMass: 16114,
		loinc: '718-7',
		ranges: [
			{ ageFrom: 0.5, ageTo: 6, low: 105, high: 140 },
			{ ageFrom: 6, ageTo: 12, low: 115, high: 155 },
			{ ageFrom: 12, ageTo: 18, sex: 'female', low: 120, high: 160 },
			{ ageFrom: 12, ageTo: 18, sex: 'male', low: 130, high: 160 },
			{ ageFrom: 18, sex: 'female', low: 120, high: 160 },
			{ ageFrom: 18, sex: 'male', low: 135, high: 175 }
		],
		plausible: [20, 260]
	},
	{
		key: 'hct',
		category: 'blood_count',
		names: {
			en: 'Haematocrit',
			cs: 'Hematokrit',
			pl: 'Hematokryt',
			de: 'Hämatokrit',
			es: 'Hematocrito'
		},
		aliases: ['HCT', 'Hct', 'Ht', 'Hk', 'Hkt', 'Hematocrit', 'PCV'],
		canonicalUnit: '%',
		decimals: 1,
		loinc: '4544-3',
		ranges: [
			{ ageFrom: 1, ageTo: 12, low: 33, high: 44 },
			{ ageFrom: 12, ageTo: 18, sex: 'female', low: 35, high: 46 },
			{ ageFrom: 12, ageTo: 18, sex: 'male', low: 37, high: 49 },
			{ ageFrom: 18, sex: 'female', low: 35, high: 47 },
			{ ageFrom: 18, sex: 'male', low: 40, high: 50 }
		],
		plausible: [10, 75]
	},
	{
		key: 'mcv',
		category: 'blood_count',
		names: {
			en: 'Mean cell volume',
			cs: 'Střední objem erytrocytu',
			pl: 'Średnia objętość krwinki czerwonej',
			de: 'Mittleres korpuskuläres Volumen',
			es: 'Volumen corpuscular medio'
		},
		aliases: ['MCV', 'VCM', 'Stř. objem ery', 'Objem erytrocytu'],
		canonicalUnit: 'fL',
		decimals: 1,
		loinc: '787-2',
		ranges: [
			{ ageFrom: 1, ageTo: 12, low: 75, high: 90 },
			{ ageFrom: 12, low: 82, high: 98 }
		],
		plausible: [40, 160]
	},
	{
		key: 'mch',
		category: 'blood_count',
		names: {
			en: 'Mean cell haemoglobin',
			cs: 'Střední množství hemoglobinu v erytrocytu',
			pl: 'Średnia masa hemoglobiny w krwince',
			de: 'Mittlerer korpuskulärer Hämoglobingehalt',
			es: 'Hemoglobina corpuscular media'
		},
		aliases: ['MCH', 'HCM', 'Stř. barvivo ery', 'Hemoglobin v erytrocytu'],
		canonicalUnit: 'pg',
		decimals: 1,
		loinc: '785-6',
		ranges: [
			{ ageFrom: 1, ageTo: 12, low: 24, high: 31 },
			{ ageFrom: 12, low: 28, high: 34 }
		],
		plausible: [10, 50]
	},
	{
		key: 'mchc',
		category: 'blood_count',
		names: {
			en: 'Mean cell haemoglobin concentration',
			cs: 'Střední koncentrace hemoglobinu v erytrocytech',
			pl: 'Średnie stężenie hemoglobiny w krwince',
			de: 'Mittlere korpuskuläre Hämoglobinkonzentration',
			es: 'Concentración de hemoglobina corpuscular media'
		},
		aliases: ['MCHC', 'CHCM', 'Stř. konc. hemoglobinu'],
		canonicalUnit: 'g/L',
		decimals: 0,
		loinc: '786-4',
		ranges: [{ low: 320, high: 360 }],
		plausible: [200, 450]
	},
	{
		key: 'rdw',
		category: 'blood_count',
		names: {
			en: 'Red cell distribution width',
			cs: 'Distribuční šíře erytrocytů',
			pl: 'Wskaźnik zmienności objętości krwinek',
			de: 'Erythrozytenverteilungsbreite',
			es: 'Amplitud de distribución eritrocitaria'
		},
		aliases: ['RDW', 'RDW-CV', 'RDW CV', 'ADE', 'EVB', 'Distribuce erytrocytů'],
		canonicalUnit: '%',
		decimals: 1,
		loinc: '788-0',
		ranges: [{ low: 10, high: 15.2 }],
		plausible: [5, 40]
	},
	{
		key: 'plt',
		category: 'blood_count',
		names: {
			en: 'Platelets',
			cs: 'Trombocyty',
			pl: 'Płytki krwi',
			de: 'Thrombozyten',
			es: 'Plaquetas'
		},
		aliases: ['PLT', 'Thr', 'Trombo', 'Thrombocytes', 'Trombocyty', 'Thrombo'],
		canonicalUnit: '10^9/L',
		decimals: 0,
		loinc: '777-3',
		ranges: [
			{ ageTo: 18, low: 150, high: 450 },
			{ ageFrom: 18, low: 150, high: 400 }
		],
		plausible: [1, 2500]
	},
	{
		key: 'mpv',
		category: 'blood_count',
		names: {
			en: 'Mean platelet volume',
			cs: 'Střední objem trombocytu',
			pl: 'Średnia objętość płytki krwi',
			de: 'Mittleres Thrombozytenvolumen',
			es: 'Volumen plaquetario medio'
		},
		aliases: ['MPV', 'VPM', 'Stř. objem trombocytu'],
		canonicalUnit: 'fL',
		decimals: 1,
		loinc: '32623-1',
		ranges: [{ low: 7.5, high: 12.5 }],
		plausible: [3, 25]
	},

	// ---- Differential ----
	...differential(
		'neut',
		{ en: 'Neutrophils', cs: 'Neutrofily', pl: 'Neutrofile', de: 'Neutrophile', es: 'Neutrófilos' },
		['NEU', 'NEUT', 'Neutrophile Granulozyten', 'Granulocyty neutrofilní', 'Segmenty'],
		{ loinc: '770-8', ranges: [{ low: 45, high: 70 }] },
		{
			loinc: '751-8',
			ranges: [
				{ ageFrom: 1, ageTo: 6, low: 1.5, high: 8.5 },
				{ ageFrom: 6, ageTo: 18, low: 1.8, high: 8 },
				{ ageFrom: 18, low: 2, high: 7 }
			]
		}
	),
	...differential(
		'lymph',
		{ en: 'Lymphocytes', cs: 'Lymfocyty', pl: 'Limfocyty', de: 'Lymphozyten', es: 'Linfocitos' },
		['LYM', 'LYMPH', 'LY'],
		{
			loinc: '736-9',
			ranges: [
				{ ageFrom: 1, ageTo: 6, low: 35, high: 65 },
				{ ageFrom: 6, ageTo: 18, low: 25, high: 50 },
				{ ageFrom: 18, low: 20, high: 45 }
			]
		},
		{
			loinc: '731-0',
			ranges: [
				{ ageFrom: 1, ageTo: 6, low: 2, high: 8 },
				{ ageFrom: 6, ageTo: 18, low: 1.2, high: 5.2 },
				{ ageFrom: 18, low: 0.8, high: 4 }
			]
		}
	),
	...differential(
		'mono',
		{ en: 'Monocytes', cs: 'Monocyty', pl: 'Monocyty', de: 'Monozyten', es: 'Monocitos' },
		['MON', 'MONO', 'MO'],
		{ loinc: '5905-5', ranges: [{ low: 2, high: 12 }] },
		{ loinc: '742-7', ranges: [{ low: 0.08, high: 1.2 }] }
	),
	...differential(
		'eos',
		{ en: 'Eosinophils', cs: 'Eozinofily', pl: 'Eozynofile', de: 'Eosinophile', es: 'Eosinófilos' },
		['EOS', 'EO', 'Eosinophils'],
		{ loinc: '713-8', ranges: [{ low: 0, high: 5 }] },
		{ loinc: '711-2', ranges: [{ low: 0, high: 0.5 }] }
	),
	...differential(
		'baso',
		{ en: 'Basophils', cs: 'Bazofily', pl: 'Bazofile', de: 'Basophile', es: 'Basófilos' },
		['BAS', 'BASO', 'BA'],
		{ loinc: '706-2', ranges: [{ low: 0, high: 1.5 }] },
		{ loinc: '704-7', ranges: [{ low: 0, high: 0.2 }] }
	),

	// ---- Glucose & metabolism ----
	{
		key: 'glucose',
		category: 'metabolic',
		names: { en: 'Glucose', cs: 'Glukóza', pl: 'Glukoza', de: 'Glukose', es: 'Glucosa' },
		aliases: [
			'GLU',
			'GLUC',
			'Glukosa',
			'Glucose',
			'Glykémie',
			'Glykemie',
			'Glikemia',
			'Blutzucker',
			'Blood sugar',
			'Glucemia'
		],
		canonicalUnit: 'mmol/L',
		decimals: 1,
		molarMass: 180.16,
		loinc: '14749-6',
		// Fasting. A report that names a random or post-prandial sample prints its own.
		ranges: [{ low: 3.9, high: 5.6 }],
		plausible: [0.5, 60]
	},
	{
		key: 'hba1c',
		category: 'metabolic',
		names: {
			en: 'HbA1c',
			cs: 'Glykovaný hemoglobin',
			pl: 'Hemoglobina glikowana',
			de: 'Glykiertes Hämoglobin',
			es: 'Hemoglobina glicosilada'
		},
		aliases: [
			'HbA1c',
			'Hb A1c',
			'A1c',
			'HbA1c IFCC',
			'Glykohemoglobin',
			'Glykovaný Hb',
			'Hemoglobina glicada',
			'Glycated haemoglobin',
			'Glycated hemoglobin',
			'HbA1'
		],
		canonicalUnit: 'mmol/mol',
		decimals: 0,
		loinc: '59261-8',
		// The DCCT/NGSP percentage is related to IFCC mmol/mol by the master
		// equation, which has an offset: IFCC = 10.929 × (NGSP − 2.15).
		conversions: [{ unit: '%', factor: 10.929, offset: -23.497 }],
		ranges: [{ low: 20, high: 42 }],
		plausible: [10, 200]
	},
	{
		key: 'insulin',
		category: 'metabolic',
		names: { en: 'Insulin', cs: 'Inzulín', pl: 'Insulina', de: 'Insulin', es: 'Insulina' },
		aliases: ['INS', 'Inzulin', 'Insulin nüchtern'],
		canonicalUnit: 'mIU/L',
		decimals: 1,
		loinc: '20448-7',
		// Moles and international units are not one dimension; 6 pmol per µIU
		// is the conversion the WHO standard and most labs use.
		conversions: [{ unit: 'pmol/L', factor: 1 / 6 }],
		ranges: [{ low: 2.6, high: 24.9 }],
		plausible: [0.1, 1000]
	},

	// ---- Kidneys ----
	{
		key: 'creatinine',
		category: 'kidney',
		names: {
			en: 'Creatinine',
			cs: 'Kreatinin',
			pl: 'Kreatynina',
			de: 'Kreatinin',
			es: 'Creatinina'
		},
		aliases: ['CREA', 'Crea', 'CRE', 'CREAT', 'Kreat', 'Krea'],
		canonicalUnit: 'µmol/L',
		decimals: 0,
		molarMass: 113.12,
		loinc: '14682-9',
		ranges: [
			{ ageFrom: 1, ageTo: 6, low: 15, high: 40 },
			{ ageFrom: 6, ageTo: 12, low: 25, high: 60 },
			{ ageFrom: 12, ageTo: 18, low: 40, high: 90 },
			{ ageFrom: 18, sex: 'female', low: 49, high: 90 },
			{ ageFrom: 18, sex: 'male', low: 64, high: 104 }
		],
		plausible: [5, 2500]
	},
	{
		key: 'urea',
		category: 'kidney',
		names: { en: 'Urea', cs: 'Močovina', pl: 'Mocznik', de: 'Harnstoff', es: 'Urea' },
		aliases: ['UREA', 'Urea'],
		canonicalUnit: 'mmol/L',
		decimals: 1,
		molarMass: 60.06,
		ranges: [
			{ ageTo: 18, low: 1.8, high: 6.4 },
			{ ageFrom: 18, ageTo: 50, low: 2.8, high: 8 },
			{ ageFrom: 50, low: 3.2, high: 8.2 }
		],
		plausible: [0.5, 80]
	},
	{
		key: 'egfr',
		category: 'kidney',
		names: {
			en: 'eGFR',
			cs: 'Odhad glomerulární filtrace',
			pl: 'Filtracja kłębuszkowa',
			de: 'Glomeruläre Filtrationsrate',
			es: 'Filtrado glomerular estimado'
		},
		aliases: [
			'eGFR',
			'GFR',
			'eGF',
			'Odhad GF',
			'eGFR CKD-EPI',
			'GFR CKD-EPI',
			'CKD-EPI',
			'Glomerulární filtrace',
			'eGFR MDRD',
			'FGe',
			'Estimated GFR'
		],
		canonicalUnit: 'mL/min/1.73m²',
		decimals: 0,
		loinc: '98979-8',
		ranges: [{ low: 90 }],
		plausible: [1, 200]
	},
	{
		key: 'uric_acid',
		category: 'kidney',
		names: {
			en: 'Uric acid',
			cs: 'Kyselina močová',
			pl: 'Kwas moczowy',
			de: 'Harnsäure',
			es: 'Ácido úrico'
		},
		aliases: ['UA', 'URIC', 'Urát', 'Urate', 'KM', 'Kys. močová'],
		canonicalUnit: 'µmol/L',
		decimals: 0,
		molarMass: 168.11,
		loinc: '14933-6',
		ranges: [
			{ ageTo: 12, low: 120, high: 330 },
			{ ageFrom: 12, sex: 'female', low: 142, high: 339 },
			{ ageFrom: 12, sex: 'male', low: 202, high: 416 }
		],
		plausible: [30, 1500]
	},

	// ---- Electrolytes & minerals ----
	{
		key: 'sodium',
		category: 'electrolytes',
		names: { en: 'Sodium', cs: 'Sodík', pl: 'Sód', de: 'Natrium', es: 'Sodio' },
		aliases: ['Na', 'Na+'],
		canonicalUnit: 'mmol/L',
		decimals: 0,
		loinc: '2951-2',
		ranges: [{ low: 136, high: 145 }],
		plausible: [90, 200]
	},
	{
		key: 'potassium',
		category: 'electrolytes',
		names: { en: 'Potassium', cs: 'Draslík', pl: 'Potas', de: 'Kalium', es: 'Potasio' },
		aliases: ['K', 'K+'],
		canonicalUnit: 'mmol/L',
		decimals: 1,
		loinc: '2823-3',
		ranges: [{ low: 3.5, high: 5.1 }],
		plausible: [1, 10]
	},
	{
		key: 'chloride',
		category: 'electrolytes',
		names: { en: 'Chloride', cs: 'Chloridy', pl: 'Chlorki', de: 'Chlorid', es: 'Cloro' },
		aliases: ['Cl', 'Cl-', 'Chlor', 'Cloruro'],
		canonicalUnit: 'mmol/L',
		decimals: 0,
		loinc: '2075-0',
		ranges: [{ low: 98, high: 107 }],
		plausible: [60, 150]
	},
	{
		key: 'calcium',
		category: 'electrolytes',
		names: { en: 'Calcium', cs: 'Vápník', pl: 'Wapń', de: 'Kalzium', es: 'Calcio' },
		aliases: ['Ca', 'Ca2+', 'Calcium celk.', 'Vápník celkový', 'Wapń całkowity', 'Calcium gesamt'],
		canonicalUnit: 'mmol/L',
		decimals: 2,
		molarMass: 40.078,
		loinc: '17861-6',
		ranges: [
			{ ageTo: 18, low: 2.2, high: 2.7 },
			{ ageFrom: 18, low: 2.15, high: 2.55 }
		],
		plausible: [0.5, 5]
	},
	{
		key: 'magnesium',
		category: 'electrolytes',
		names: { en: 'Magnesium', cs: 'Hořčík', pl: 'Magnez', de: 'Magnesium', es: 'Magnesio' },
		aliases: ['Mg', 'Mg2+'],
		canonicalUnit: 'mmol/L',
		decimals: 2,
		molarMass: 24.305,
		ranges: [{ low: 0.66, high: 1.07 }],
		plausible: [0.1, 4]
	},
	{
		key: 'phosphate',
		category: 'electrolytes',
		names: { en: 'Phosphate', cs: 'Fosfor', pl: 'Fosfor', de: 'Phosphat', es: 'Fósforo' },
		aliases: [
			'P',
			'PHOS',
			'Fosfáty',
			'Fosforany',
			'Phosphor',
			'Phosphorus',
			'Anorganický fosfát',
			'Fosfato'
		],
		canonicalUnit: 'mmol/L',
		decimals: 2,
		// Reported as elemental phosphorus.
		molarMass: 30.974,
		ranges: [
			{ ageFrom: 1, ageTo: 18, low: 1, high: 1.9 },
			{ ageFrom: 18, low: 0.81, high: 1.45 }
		],
		plausible: [0.1, 6]
	},

	// ---- Liver ----
	{
		key: 'alt',
		category: 'liver',
		names: {
			en: 'ALT',
			cs: 'Alaninaminotransferáza',
			pl: 'Aminotransferaza alaninowa',
			de: 'Alanin-Aminotransferase',
			es: 'Alanina aminotransferasa'
		},
		aliases: [
			'ALT',
			'ALAT',
			'GPT',
			'SGPT',
			'ALT (GPT)',
			'GPT (ALT)',
			'Alanine aminotransferase',
			'Alaninaminotransferase'
		],
		canonicalUnit: 'U/L',
		decimals: 0,
		loinc: '1742-6',
		ranges: [
			{ ageTo: 18, low: 0, high: 40 },
			{ ageFrom: 18, sex: 'female', low: 0, high: 35 },
			{ ageFrom: 18, sex: 'male', low: 0, high: 50 }
		],
		plausible: [0, 20000]
	},
	{
		key: 'ast',
		category: 'liver',
		names: {
			en: 'AST',
			cs: 'Aspartátaminotransferáza',
			pl: 'Aminotransferaza asparaginianowa',
			de: 'Aspartat-Aminotransferase',
			es: 'Aspartato aminotransferasa'
		},
		aliases: [
			'AST',
			'ASAT',
			'GOT',
			'SGOT',
			'AST (GOT)',
			'GOT (AST)',
			'Aspartate aminotransferase',
			'Aspartataminotransferase'
		],
		canonicalUnit: 'U/L',
		decimals: 0,
		loinc: '1920-8',
		ranges: [
			{ ageTo: 18, low: 0, high: 45 },
			{ ageFrom: 18, sex: 'female', low: 0, high: 35 },
			{ ageFrom: 18, sex: 'male', low: 0, high: 50 }
		],
		plausible: [0, 20000]
	},
	{
		key: 'ggt',
		category: 'liver',
		names: {
			en: 'Gamma-GT',
			cs: 'Gamaglutamyltransferáza',
			pl: 'Gamma-glutamylotranspeptydaza',
			de: 'Gamma-Glutamyltransferase',
			es: 'Gamma glutamil transferasa'
		},
		aliases: [
			'GGT',
			'GMT',
			'GGTP',
			'γ-GT',
			'gamma-GT',
			'Gama-GT',
			'Gamma GT',
			'GGT (GMT)',
			'Gamma-glutamyl transferase',
			'Gamaglutamyltransferasa'
		],
		canonicalUnit: 'U/L',
		decimals: 0,
		loinc: '2324-2',
		ranges: [
			{ ageTo: 18, low: 0, high: 30 },
			{ ageFrom: 18, sex: 'female', low: 0, high: 40 },
			{ ageFrom: 18, sex: 'male', low: 0, high: 60 }
		],
		plausible: [0, 10000]
	},
	{
		key: 'alp',
		category: 'liver',
		names: {
			en: 'Alkaline phosphatase',
			cs: 'Alkalická fosfatáza',
			pl: 'Fosfataza alkaliczna',
			de: 'Alkalische Phosphatase',
			es: 'Fosfatasa alcalina'
		},
		aliases: ['ALP', 'ALKP', 'AP', 'ALK', 'ALKF', 'FA', 'Alk. fosfatáza', 'ALP IFCC'],
		canonicalUnit: 'U/L',
		decimals: 0,
		loinc: '6768-6',
		// Bone growth: children run several times the adult range.
		ranges: [
			{ ageFrom: 1, ageTo: 10, low: 140, high: 400 },
			{ ageFrom: 10, ageTo: 16, low: 100, high: 500 },
			{ ageFrom: 16, ageTo: 18, low: 50, high: 220 },
			{ ageFrom: 18, low: 40, high: 130 }
		],
		plausible: [5, 5000]
	},
	{
		key: 'bilirubin',
		category: 'liver',
		names: {
			en: 'Bilirubin, total',
			cs: 'Bilirubin celkový',
			pl: 'Bilirubina całkowita',
			de: 'Gesamtbilirubin',
			es: 'Bilirrubina total'
		},
		aliases: [
			'BIL',
			'BILI',
			'T-BIL',
			'TBIL',
			'Bili',
			'Bilirubin',
			'Bilirubina',
			'Bilirubin gesamt',
			'Total bilirubin',
			'Bilirubin total'
		],
		canonicalUnit: 'µmol/L',
		decimals: 1,
		molarMass: 584.66,
		loinc: '14631-6',
		ranges: [{ low: 0, high: 21 }],
		plausible: [0, 1000]
	},
	{
		key: 'bilirubin_direct',
		category: 'liver',
		names: {
			en: 'Bilirubin, direct',
			cs: 'Bilirubin konjugovaný',
			pl: 'Bilirubina bezpośrednia',
			de: 'Direktes Bilirubin',
			es: 'Bilirrubina directa'
		},
		aliases: [
			'D-BIL',
			'DBIL',
			'Bilirubin přímý',
			'Bilirubin konj.',
			'Konjugovaný bilirubin',
			'Bilirubin direkt',
			'Direct bilirubin',
			'Conjugated bilirubin',
			'Bilirubina sprzężona'
		],
		canonicalUnit: 'µmol/L',
		decimals: 1,
		molarMass: 584.66,
		loinc: '14629-0',
		ranges: [{ low: 0, high: 5 }],
		plausible: [0, 700]
	},
	{
		key: 'albumin',
		category: 'liver',
		names: { en: 'Albumin', cs: 'Albumin', pl: 'Albumina', de: 'Albumin', es: 'Albúmina' },
		aliases: ['ALB', 'Albumin'],
		canonicalUnit: 'g/L',
		decimals: 1,
		loinc: '1751-7',
		ranges: [{ low: 35, high: 52 }],
		plausible: [5, 70]
	},
	{
		key: 'total_protein',
		category: 'liver',
		names: {
			en: 'Total protein',
			cs: 'Celková bílkovina',
			pl: 'Białko całkowite',
			de: 'Gesamteiweiß',
			es: 'Proteínas totales'
		},
		aliases: [
			'TP',
			'CB',
			'Bílkovina celková',
			'Celk. bílkovina',
			'Gesamtprotein',
			'Protein total',
			'Proteina total',
			'Total proteins'
		],
		canonicalUnit: 'g/L',
		decimals: 1,
		loinc: '2885-2',
		ranges: [{ low: 64, high: 83 }],
		plausible: [20, 140]
	},

	// ---- Pancreas & muscle ----
	{
		key: 'ldh',
		category: 'pancreas',
		names: {
			en: 'Lactate dehydrogenase',
			cs: 'Laktátdehydrogenáza',
			pl: 'Dehydrogenaza mleczanowa',
			de: 'Laktatdehydrogenase',
			es: 'Lactato deshidrogenasa'
		},
		aliases: ['LD', 'LDH', 'LD (LDH)'],
		canonicalUnit: 'U/L',
		decimals: 0,
		loinc: '2532-0',
		ranges: [{ ageFrom: 18, low: 135, high: 225 }],
		plausible: [10, 30000]
	},
	{
		key: 'ck',
		category: 'pancreas',
		names: {
			en: 'Creatine kinase',
			cs: 'Kreatinkináza',
			pl: 'Kinaza kreatynowa',
			de: 'Kreatinkinase',
			es: 'Creatina quinasa'
		},
		aliases: ['CK', 'CPK', 'CK celk.', 'CK total', 'Creatinquinasa', 'Creatine phosphokinase'],
		canonicalUnit: 'U/L',
		decimals: 0,
		loinc: '2157-6',
		ranges: [
			{ ageFrom: 18, sex: 'female', low: 0, high: 170 },
			{ ageFrom: 18, sex: 'male', low: 0, high: 190 }
		],
		plausible: [0, 200000]
	},
	{
		key: 'amylase',
		category: 'pancreas',
		names: { en: 'Amylase', cs: 'Amyláza', pl: 'Amylaza', de: 'Amylase', es: 'Amilasa' },
		aliases: ['AMS', 'AMY', 'AMYL', 'Alfa-amyláza', 'Alpha-Amylase'],
		canonicalUnit: 'U/L',
		decimals: 0,
		loinc: '1798-8',
		ranges: [{ low: 28, high: 100 }],
		plausible: [1, 20000]
	},
	{
		key: 'lipase',
		category: 'pancreas',
		names: { en: 'Lipase', cs: 'Lipáza', pl: 'Lipaza', de: 'Lipase', es: 'Lipasa' },
		aliases: ['LPS', 'LIP', 'LIPA'],
		canonicalUnit: 'U/L',
		decimals: 0,
		loinc: '3040-3',
		ranges: [{ low: 13, high: 60 }],
		plausible: [1, 20000]
	},

	// ---- Lipids ----
	{
		key: 'cholesterol',
		category: 'lipids',
		names: {
			en: 'Cholesterol, total',
			cs: 'Cholesterol celkový',
			pl: 'Cholesterol całkowity',
			de: 'Gesamtcholesterin',
			es: 'Colesterol total'
		},
		aliases: [
			'CHOL',
			'TC',
			'CHOL-T',
			'Cholesterol',
			'Cholesterin',
			'Cholesterin gesamt',
			'Total cholesterol',
			'Colesterol',
			'Celkový cholesterol'
		],
		canonicalUnit: 'mmol/L',
		decimals: 2,
		molarMass: 386.65,
		loinc: '14647-2',
		ranges: [
			{ ageTo: 18, low: 0, high: 4.4 },
			{ ageFrom: 18, low: 0, high: 5 }
		],
		plausible: [0.5, 30]
	},
	{
		key: 'hdl',
		category: 'lipids',
		names: {
			en: 'HDL cholesterol',
			cs: 'HDL cholesterol',
			pl: 'Cholesterol HDL',
			de: 'HDL-Cholesterin',
			es: 'Colesterol HDL'
		},
		aliases: [
			'HDL',
			'HDL-C',
			'HDL-CH',
			'HDL chol.',
			'Cholesterol HDL',
			'HDL Cholesterin',
			'HDL-cholesterol'
		],
		canonicalUnit: 'mmol/L',
		decimals: 2,
		molarMass: 386.65,
		loinc: '14646-4',
		ranges: [
			{ sex: 'female', low: 1.2 },
			{ sex: 'male', low: 1 }
		],
		plausible: [0.1, 6]
	},
	{
		key: 'ldl',
		category: 'lipids',
		names: {
			en: 'LDL cholesterol',
			cs: 'LDL cholesterol',
			pl: 'Cholesterol LDL',
			de: 'LDL-Cholesterin',
			es: 'Colesterol LDL'
		},
		aliases: [
			'LDL',
			'LDL-C',
			'LDL-CH',
			'LDL chol.',
			'Cholesterol LDL',
			'LDL Cholesterin',
			'LDL-cholesterol',
			'LDL vypočtený',
			'LDL kalk.',
			'LDL calc'
		],
		canonicalUnit: 'mmol/L',
		decimals: 2,
		molarMass: 386.65,
		ranges: [
			{ ageTo: 18, low: 0, high: 2.8 },
			{ ageFrom: 18, low: 0, high: 3 }
		],
		plausible: [0.05, 25]
	},
	{
		key: 'non_hdl',
		category: 'lipids',
		names: {
			en: 'Non-HDL cholesterol',
			cs: 'Non-HDL cholesterol',
			pl: 'Cholesterol nie-HDL',
			de: 'Non-HDL-Cholesterin',
			es: 'Colesterol no HDL'
		},
		aliases: ['non-HDL', 'nonHDL', 'Non HDL-C', 'Cholesterol non-HDL', 'Non-HDL-C'],
		canonicalUnit: 'mmol/L',
		decimals: 2,
		molarMass: 386.65,
		ranges: [{ low: 0, high: 3.8 }],
		plausible: [0.1, 30]
	},
	{
		key: 'triglycerides',
		category: 'lipids',
		names: {
			en: 'Triglycerides',
			cs: 'Triacylglyceroly',
			pl: 'Triglicerydy',
			de: 'Triglyceride',
			es: 'Triglicéridos'
		},
		aliases: ['TG', 'TAG', 'TRIG', 'TRIGL', 'Triglyceridy', 'Triglyceride', 'Triacylglyceroly'],
		canonicalUnit: 'mmol/L',
		decimals: 2,
		molarMass: 885.7,
		loinc: '14927-8',
		ranges: [{ low: 0, high: 1.7 }],
		plausible: [0.1, 120]
	},

	// ---- Thyroid ----
	{
		key: 'tsh',
		category: 'thyroid',
		names: {
			en: 'TSH',
			cs: 'Tyreotropin',
			pl: 'Tyreotropina',
			de: 'Thyreotropin',
			es: 'Tirotropina'
		},
		aliases: [
			'TSH',
			'hTSH',
			'TSH III',
			's-TSH',
			'Tyreotropní hormon',
			'Thyroid stimulating hormone',
			'Thyrotropin',
			'Hormona estimulante del tiroides'
		],
		canonicalUnit: 'mIU/L',
		decimals: 2,
		loinc: '3016-3',
		ranges: [
			{ ageFrom: 1, ageTo: 6, low: 0.7, high: 5.97 },
			{ ageFrom: 6, ageTo: 12, low: 0.6, high: 4.84 },
			{ ageFrom: 12, ageTo: 18, low: 0.51, high: 4.3 },
			{ ageFrom: 18, low: 0.27, high: 4.2 }
		],
		plausible: [0.001, 500]
	},
	{
		key: 'ft4',
		category: 'thyroid',
		names: {
			en: 'Free T4',
			cs: 'Volný tyroxin',
			pl: 'Wolna tyroksyna',
			de: 'Freies Thyroxin',
			es: 'Tiroxina libre'
		},
		aliases: [
			'fT4',
			'FT4',
			'T4 free',
			'Volný T4',
			'Freies T4',
			'T4 libre',
			'Free thyroxine',
			'T4 volný'
		],
		canonicalUnit: 'pmol/L',
		decimals: 1,
		molarMass: 776.87,
		loinc: '14920-3',
		ranges: [{ low: 12, high: 22 }],
		plausible: [1, 150]
	},
	{
		key: 'ft3',
		category: 'thyroid',
		names: {
			en: 'Free T3',
			cs: 'Volný trijodtyronin',
			pl: 'Wolna trójjodotyronina',
			de: 'Freies Trijodthyronin',
			es: 'Triyodotironina libre'
		},
		aliases: [
			'fT3',
			'FT3',
			'T3 free',
			'Volný T3',
			'Freies T3',
			'T3 libre',
			'Free triiodothyronine',
			'T3 volný'
		],
		canonicalUnit: 'pmol/L',
		decimals: 2,
		molarMass: 650.97,
		loinc: '14928-6',
		ranges: [{ low: 3.1, high: 6.8 }],
		plausible: [0.5, 60]
	},
	{
		key: 'anti_tpo',
		category: 'thyroid',
		names: {
			en: 'Anti-TPO antibodies',
			cs: 'Protilátky proti tyreoperoxidáze',
			pl: 'Przeciwciała anty-TPO',
			de: 'TPO-Antikörper',
			es: 'Anticuerpos anti-TPO'
		},
		aliases: [
			'Anti-TPO',
			'aTPO',
			'anti TPO',
			'TPO Ab',
			'TPOAb',
			'TPO-AK',
			'MAK',
			'Anti-TPO protilátky',
			'Thyroid peroxidase antibodies',
			'ATPO'
		],
		canonicalUnit: 'IU/mL',
		decimals: 1,
		loinc: '8099-4',
		ranges: [{ low: 0, high: 34 }],
		plausible: [0, 20000]
	},

	// ---- Iron ----
	{
		key: 'iron',
		category: 'iron',
		names: { en: 'Iron', cs: 'Železo', pl: 'Żelazo', de: 'Eisen', es: 'Hierro' },
		aliases: ['Fe', 'Serum iron', 'Fe sérum'],
		canonicalUnit: 'µmol/L',
		decimals: 1,
		molarMass: 55.845,
		loinc: '14798-3',
		ranges: [
			{ sex: 'female', low: 9, high: 30 },
			{ sex: 'male', low: 11, high: 30 }
		],
		plausible: [0.5, 120]
	},
	{
		key: 'ferritin',
		category: 'iron',
		names: { en: 'Ferritin', cs: 'Ferritin', pl: 'Ferrytyna', de: 'Ferritin', es: 'Ferritina' },
		aliases: ['FERR', 'FER', 'Feritin'],
		canonicalUnit: 'µg/L',
		decimals: 0,
		loinc: '2276-4',
		ranges: [
			{ ageTo: 18, low: 10, high: 140 },
			{ ageFrom: 18, sex: 'female', low: 13, high: 150 },
			{ ageFrom: 18, sex: 'male', low: 30, high: 400 }
		],
		plausible: [0.5, 100000]
	},
	{
		key: 'transferrin',
		category: 'iron',
		names: {
			en: 'Transferrin',
			cs: 'Transferin',
			pl: 'Transferyna',
			de: 'Transferrin',
			es: 'Transferrina'
		},
		aliases: ['TRF', 'TRANSF', 'Transferrin'],
		canonicalUnit: 'g/L',
		decimals: 2,
		loinc: '3034-6',
		ranges: [{ low: 2, high: 3.6 }],
		plausible: [0.2, 8]
	},
	{
		key: 'tsat',
		category: 'iron',
		names: {
			en: 'Transferrin saturation',
			cs: 'Saturace transferinu',
			pl: 'Wysycenie transferyny',
			de: 'Transferrinsättigung',
			es: 'Saturación de transferrina'
		},
		aliases: [
			'TSAT',
			'TfS',
			'Sat. transferinu',
			'Saturacja transferyny',
			'Índice de saturación de transferrina',
			'IST'
		],
		canonicalUnit: '%',
		decimals: 0,
		loinc: '2502-3',
		ranges: [
			{ sex: 'female', low: 15, high: 50 },
			{ sex: 'male', low: 20, high: 50 }
		],
		plausible: [1, 100]
	},

	// ---- Vitamins ----
	{
		key: 'vitamin_d',
		category: 'vitamins',
		names: {
			en: '25-OH vitamin D',
			cs: 'Vitamín D (25-OH)',
			pl: 'Witamina D (25-OH)',
			de: '25-OH-Vitamin D',
			es: '25-hidroxivitamina D'
		},
		aliases: [
			'Vitamin D',
			'Vitamín D',
			'Vit. D',
			'Vit D',
			'25-OH-D',
			'25(OH)D',
			'25-OH vit. D',
			'25-OH D3',
			'Kalcidiol',
			'Calcidiol',
			'Witamina D',
			'Vitamina D',
			'Vitamin D3',
			'25-hydroxyvitamin D',
			'Vitamin D 25-OH',
			'Vitamin D (25-OH)'
		],
		canonicalUnit: 'nmol/L',
		decimals: 0,
		molarMass: 400.64,
		// Sufficiency rather than a population range: half the population sits
		// below 75 in a northern winter, which is the point of measuring it.
		ranges: [{ low: 75, high: 250 }],
		plausible: [2, 1000]
	},
	{
		key: 'vitamin_b12',
		category: 'vitamins',
		names: {
			en: 'Vitamin B12',
			cs: 'Vitamín B12',
			pl: 'Witamina B12',
			de: 'Vitamin B12',
			es: 'Vitamina B12'
		},
		aliases: [
			'B12',
			'Vit. B12',
			'Vit B12',
			'Kobalamin',
			'Cobalamin',
			'Cobalamina',
			'Kobalamina',
			'Cyanocobalamin'
		],
		canonicalUnit: 'pmol/L',
		decimals: 0,
		molarMass: 1355.37,
		loinc: '14685-2',
		ranges: [{ low: 145, high: 569 }],
		plausible: [20, 6000]
	},
	{
		key: 'folate',
		category: 'vitamins',
		names: {
			en: 'Folate',
			cs: 'Kyselina listová',
			pl: 'Kwas foliowy',
			de: 'Folsäure',
			es: 'Ácido fólico'
		},
		aliases: [
			'FOL',
			'FOLA',
			'Folát',
			'Folat',
			'Folato',
			'Folic acid',
			'Foliová kyselina',
			'Vitamin B9'
		],
		canonicalUnit: 'nmol/L',
		decimals: 1,
		molarMass: 441.4,
		loinc: '14732-2',
		ranges: [{ low: 10, high: 42 }],
		plausible: [1, 200]
	},

	// ---- Inflammation ----
	{
		key: 'crp',
		category: 'inflammation',
		names: {
			en: 'C-reactive protein',
			cs: 'C-reaktivní protein',
			pl: 'Białko C-reaktywne',
			de: 'C-reaktives Protein',
			es: 'Proteína C reactiva'
		},
		aliases: [
			'CRP',
			'hsCRP',
			'hs-CRP',
			'CRP hs',
			'PCR',
			'C-reaktywne białko',
			'C reactive protein'
		],
		canonicalUnit: 'mg/L',
		decimals: 1,
		loinc: '1988-5',
		ranges: [{ low: 0, high: 5 }],
		plausible: [0, 700]
	},
	{
		key: 'esr',
		category: 'inflammation',
		names: {
			en: 'Erythrocyte sedimentation rate',
			cs: 'Sedimentace erytrocytů',
			pl: 'Odczyn Biernackiego',
			de: 'Blutsenkungsgeschwindigkeit',
			es: 'Velocidad de sedimentación globular'
		},
		aliases: [
			'ESR',
			'FW',
			'FW 1h',
			'FW 1. hod',
			'Sedimentace',
			'OB',
			'BSG',
			'BSR',
			'BSG 1h',
			'Blutsenkung',
			'VSG',
			'VSG 1h',
			'Sed rate'
		],
		canonicalUnit: 'mm/h',
		decimals: 0,
		loinc: '4537-7',
		ranges: [
			{ ageTo: 18, low: 0, high: 10 },
			{ ageFrom: 18, ageTo: 50, sex: 'female', low: 0, high: 20 },
			{ ageFrom: 18, ageTo: 50, sex: 'male', low: 0, high: 15 },
			{ ageFrom: 50, sex: 'female', low: 0, high: 30 },
			{ ageFrom: 50, sex: 'male', low: 0, high: 20 }
		],
		plausible: [0, 200]
	},

	// ---- Coagulation ----
	{
		key: 'inr',
		category: 'coagulation',
		names: { en: 'INR', cs: 'INR', pl: 'INR', de: 'INR', es: 'INR' },
		aliases: [
			'PT-INR',
			'PT INR',
			'Quick INR',
			'INR (PT)',
			'Protrombinový čas INR',
			'Czas protrombinowy INR'
		],
		canonicalUnit: '',
		decimals: 2,
		loinc: '6301-6',
		ranges: [{ low: 0.8, high: 1.2 }],
		plausible: [0.5, 15]
	},
	{
		key: 'aptt',
		category: 'coagulation',
		names: {
			en: 'aPTT',
			cs: 'Aktivovaný parciální tromboplastinový čas',
			pl: 'Czas kaolinowo-kefalinowy',
			de: 'Partielle Thromboplastinzeit',
			es: 'Tiempo de tromboplastina parcial activada'
		},
		aliases: [
			'aPTT',
			'APTT',
			'PTT',
			'APTT čas',
			'TTPA',
			'TTPa',
			'aPTT sec',
			'Activated partial thromboplastin time'
		],
		canonicalUnit: 's',
		decimals: 1,
		loinc: '3173-2',
		ranges: [{ low: 25, high: 37 }],
		plausible: [10, 250]
	},
	{
		key: 'fibrinogen',
		category: 'coagulation',
		names: {
			en: 'Fibrinogen',
			cs: 'Fibrinogen',
			pl: 'Fibrynogen',
			de: 'Fibrinogen',
			es: 'Fibrinógeno'
		},
		aliases: ['FBG', 'FIB', 'FIBR', 'Fbg'],
		canonicalUnit: 'g/L',
		decimals: 2,
		loinc: '3255-7',
		ranges: [{ low: 1.8, high: 4.2 }],
		plausible: [0.2, 15]
	},
	{
		key: 'd_dimer',
		category: 'coagulation',
		names: { en: 'D-dimer', cs: 'D-dimery', pl: 'D-dimery', de: 'D-Dimere', es: 'Dímero D' },
		aliases: ['DD', 'D-Dimer', 'D dimer', 'D-dimery FEU', 'D-Dimer FEU', 'Dímero-D'],
		canonicalUnit: 'mg/L',
		decimals: 2,
		loinc: '48065-7',
		ranges: [{ low: 0, high: 0.5 }],
		plausible: [0, 120]
	},

	// ---- Hormones ----
	{
		key: 'testosterone',
		category: 'hormones',
		names: {
			en: 'Testosterone',
			cs: 'Testosteron',
			pl: 'Testosteron',
			de: 'Testosteron',
			es: 'Testosterona'
		},
		aliases: [
			'TESTO',
			'Testosteron celkový',
			'Total testosterone',
			'Testosteron gesamt',
			'Testosteron całkowity'
		],
		canonicalUnit: 'nmol/L',
		decimals: 2,
		molarMass: 288.42,
		loinc: '14913-8',
		ranges: [
			{ ageFrom: 18, sex: 'female', low: 0.29, high: 1.67 },
			{ ageFrom: 18, sex: 'male', low: 8.6, high: 29 }
		],
		plausible: [0.01, 150]
	},
	{
		key: 'cortisol',
		category: 'hormones',
		names: { en: 'Cortisol', cs: 'Kortizol', pl: 'Kortyzol', de: 'Cortisol', es: 'Cortisol' },
		aliases: ['CORT', 'Kortisol', 'Cortisol ranní', 'Kortizol ranní', 'Morning cortisol'],
		canonicalUnit: 'nmol/L',
		decimals: 0,
		molarMass: 362.46,
		// A morning sample; an evening one prints its own, much lower, range.
		ranges: [{ low: 166, high: 507 }],
		plausible: [1, 3500]
	},
	{
		key: 'psa',
		category: 'hormones',
		names: {
			en: 'PSA',
			cs: 'Prostatický specifický antigen',
			pl: 'Antygen swoisty dla prostaty',
			de: 'Prostataspezifisches Antigen',
			es: 'Antígeno prostático específico'
		},
		aliases: [
			'PSA',
			'tPSA',
			'PSA celkový',
			'PSA total',
			'PSA gesamt',
			'PSA całkowity',
			'Total PSA',
			'APE'
		],
		canonicalUnit: 'µg/L',
		decimals: 2,
		loinc: '2857-1',
		ranges: [
			{ ageFrom: 18, ageTo: 50, sex: 'male', low: 0, high: 2.5 },
			{ ageFrom: 50, ageTo: 60, sex: 'male', low: 0, high: 3.5 },
			{ ageFrom: 60, ageTo: 70, sex: 'male', low: 0, high: 4.5 },
			{ ageFrom: 70, sex: 'male', low: 0, high: 6.5 }
		],
		plausible: [0, 20000]
	},

	// ---- Heart ----
	{
		key: 'nt_probnp',
		category: 'cardiac',
		names: { en: 'NT-proBNP', cs: 'NT-proBNP', pl: 'NT-proBNP', de: 'NT-proBNP', es: 'NT-proBNP' },
		aliases: ['NTproBNP', 'NT-pro BNP', 'NT pro-BNP', 'proBNP'],
		canonicalUnit: 'ng/L',
		decimals: 0,
		loinc: '33762-6',
		ranges: [
			{ ageTo: 75, low: 0, high: 125 },
			{ ageFrom: 75, low: 0, high: 450 }
		],
		plausible: [0, 200000]
	}
];

const BY_KEY = new Map(CATALOGUE.map((analyte) => [analyte.key, analyte]));

export function catalogueAnalyte(key: string): Analyte | undefined {
	return BY_KEY.get(key);
}

/** Every name an analyte answers to, English first, for a picker's search. */
export function allNames(analyte: Pick<Analyte, 'names' | 'aliases'>): string[] {
	return [...new Set([...Object.values(analyte.names), ...analyte.aliases])].filter(
		(name): name is string => typeof name === 'string' && name.length > 0
	);
}
