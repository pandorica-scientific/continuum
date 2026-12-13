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
 * `#lib/health/names.ts` also accepts a shortened form whose words are prefixes of
 * a name's words ("Chol. celk." for "Cholesterol celkový") and a one-letter
 * slip in a long name — so the aliases are the spellings those rules cannot
 * reach: the acronyms, and names that are a different word altogether.
 *
 * Canonical unit: the one most labs print, so a chart reads in the unit the
 * paper does. SI wherever Europe reports it that way, which is everywhere
 * except the enzymes (U/L, not µkat/l — the Czech habit converts exactly) and
 * the handful where mass units are the norm (ferritin, CRP, PSA).
 *
 * Reference ranges live in `reference.ts`, by sex and age with their sources,
 * and are joined on here: used only when a report printed none, and labelled
 * as such on screen. The range printed on a report is that lab's, for that
 * method, and always wins. Antibody tests, urine tests and the sample's own
 * indices have no typical range at all (`printedRangeOnly`): the cut-off
 * belongs to the kit or the dipstick a lab uses, so only the range it printed
 * means anything. LOINC codes are given where the code for the canonical
 * unit's property is certain and omitted otherwise: a missing code is a gap, a
 * wrong one is a lie.
 */
import type { ConversionFacts } from './units';
import { REFERENCE } from './reference';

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
	urine: 'Urine',
	serology: 'Antibodies & infections',
	sample: 'Sample quality',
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
	/**
	 * No typical range exists: the cut-off and often the unit are the test
	 * kit's own, so a value is only ever held against the range its report
	 * printed. Antibody tests, urine tests and the sample-quality indices.
	 */
	printedRangeOnly?: true;
	/**
	 * Measured in urine. A name printed with a urine code ("U-Glukóza") is
	 * matched only to these; one printed without it is matched to these only
	 * when no blood test has the name, or when the result is a word — blood
	 * glucose is never "negat.", urine glucose usually is (`names.ts`).
	 */
	specimen?: 'urine';
}

// An antibody test against one germ, in the classes labs measure. An alias
// names the class where `{ig}` stands, or else after itself. Each
// kit sets its own scale, so the canonical unit is the one the household's
// lab prints: a lab printing another scale (IU/ml, RU/ml) shows its value at
// review and does not chart it, rather than charting a number on another scale.
function antibodies(
	stem: string,
	germ: { en: string; cs: string; pl: string; de: string; es: string },
	aliases: string[],
	classes: readonly ('IgG' | 'IgA' | 'IgM')[],
	canonicalUnit: string,
	decimals: number,
	plausible: readonly [number, number]
): Omit<Analyte, 'ranges'>[] {
	return classes.map((ig) => ({
		key: `${stem}_${ig.toLowerCase()}`,
		category: 'serology',
		names: Object.fromEntries(
			Object.entries(germ).map(([lang, name]) => [lang, `${name} ${ig}`])
		) as unknown as AnalyteNames,
		aliases: aliases.map((alias) =>
			alias.includes('{ig}') ? alias.replace('{ig}', ig) : `${alias} ${ig}`
		),
		canonicalUnit,
		decimals,
		plausible,
		printedRangeOnly: true
	}));
}

// Urine tests: their own category and specimen, and no typical range.
function urine(
	entries: Omit<Analyte, 'ranges' | 'category' | 'specimen' | 'printedRangeOnly'>[]
): Omit<Analyte, 'ranges'>[] {
	return entries.map((entry) => ({
		...entry,
		category: 'urine',
		specimen: 'urine',
		printedRangeOnly: true
	}));
}

// The white-cell differential is printed twice, as a share and as a count, and
// labs print both under the same word. The two analytes share every name; the
// unit decides between them (see `names.ts`), and the `pct`/`abs` token a
// normalised name carries for `%`, `rel.`, `#` and `abs.` decides when it can.
function differential(
	stem: string,
	names: AnalyteNames,
	aliases: string[],
	pct: { loinc: string },
	abs: { loinc: string }
): Omit<Analyte, 'ranges'>[] {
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
			plausible: [0, 300]
		}
	];
}

const ENTRIES: readonly Omit<Analyte, 'ranges'>[] = [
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
		plausible: [3, 25]
	},

	// ---- Differential ----
	...differential(
		'neut',
		{ en: 'Neutrophils', cs: 'Neutrofily', pl: 'Neutrofile', de: 'Neutrophile', es: 'Neutrófilos' },
		['NEU', 'NEUT', 'Neutrophile Granulozyten', 'Granulocyty neutrofilní', 'Segmenty'],
		{ loinc: '770-8' },
		{
			loinc: '751-8'
		}
	),
	...differential(
		'lymph',
		{ en: 'Lymphocytes', cs: 'Lymfocyty', pl: 'Limfocyty', de: 'Lymphozyten', es: 'Linfocitos' },
		['LYM', 'LYMPH', 'LY'],
		{
			loinc: '736-9'
		},
		{
			loinc: '731-0'
		}
	),
	...differential(
		'mono',
		{ en: 'Monocytes', cs: 'Monocyty', pl: 'Monocyty', de: 'Monozyten', es: 'Monocitos' },
		['MON', 'MONO', 'MO'],
		{ loinc: '5905-5' },
		{ loinc: '742-7' }
	),
	...differential(
		'eos',
		{ en: 'Eosinophils', cs: 'Eozinofily', pl: 'Eozynofile', de: 'Eosinophile', es: 'Eosinófilos' },
		['EOS', 'EO', 'Eosinophils'],
		{ loinc: '713-8' },
		{ loinc: '711-2' }
	),
	...differential(
		'baso',
		{ en: 'Basophils', cs: 'Bazofily', pl: 'Bazofile', de: 'Basophile', es: 'Basófilos' },
		['BAS', 'BASO', 'BA'],
		{ loinc: '706-2' },
		{ loinc: '704-7' }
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
		plausible: [0.1, 30]
	},
	{
		// (total − HDL) / HDL in Czech labs, total / HDL (Castelli) in others,
		// log(TG / HDL) in a few: one name for several formulas, so a value is
		// only ever held against the range its own report printed.
		key: 'atherogenic_index',
		category: 'lipids',
		names: {
			en: 'Atherogenic index',
			cs: 'Index aterogenity',
			pl: 'Wskaźnik aterogenności',
			de: 'Atherogener Index',
			es: 'Índice aterogénico'
		},
		aliases: ['Aterogenní index', 'Index of atherogenicity', 'Atherogenic index of plasma'],
		canonicalUnit: '',
		decimals: 2,
		plausible: [0, 30],
		printedRangeOnly: true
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
		// "8 mm": the millimetres the cells fell in the first hour.
		conversions: [{ unit: 'mm', factor: 1 }],
		decimals: 0,
		loinc: '4537-7',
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
		plausible: [10, 250]
	},
	{
		// The same test as a ratio to the lab's normal plasma, as Czech labs
		// report it. Seconds cannot be turned into a ratio without that normal,
		// so it is a test of its own; the two share their names and the printed
		// unit decides, a line with no unit at all being the ratio.
		key: 'aptt_ratio',
		category: 'coagulation',
		names: {
			en: 'aPTT ratio',
			cs: 'Aktivovaný parciální tromboplastinový test',
			pl: 'Czas kaolinowo-kefalinowy',
			de: 'Partielle Thromboplastinzeit',
			es: 'Tiempo de tromboplastina parcial activada'
		},
		aliases: [
			'aPTT',
			'APTT',
			'PTT',
			'TTPA',
			'TTPa',
			'Activated partial thromboplastin time',
			'Aktivovaný parciální tromboplastinový čas',
			'APTT-R',
			'APTT R',
			'aPTT ratio',
			'APTT ratio',
			'Ratio APTT',
			'APTT poměr',
			'aPTT-Ratio',
			'Ratio TTPA'
		],
		canonicalUnit: '',
		decimals: 2,
		plausible: [0.3, 10]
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
		plausible: [0, 200000]
	},

	// ---- Urine ----
	// The dipstick and the sediment. Most results are words ("negat.", "1+"),
	// and every lab grades its own way, so none has a typical range. The names
	// a blood test shares (glucose, protein, bilirubin, leukocytes) are aliases
	// here too: `names.ts` tells the two apart.
	...urine([
		{
			key: 'urine_ph',
			names: { en: 'Urine pH', cs: 'pH moči', pl: 'pH moczu', de: 'Urin-pH', es: 'pH en orina' },
			aliases: ['pH', 'Reakce', 'Reaktion'],
			canonicalUnit: '',
			decimals: 1,
			plausible: [4, 9.5]
		},
		{
			key: 'urine_sg',
			names: {
				en: 'Urine specific gravity',
				cs: 'Specifická hustota moči',
				pl: 'Ciężar właściwy moczu',
				de: 'Spezifisches Gewicht im Urin',
				es: 'Densidad de la orina'
			},
			aliases: [
				'Specifická hustota',
				'Specif. hustota',
				'Hustota',
				'SG',
				'Specific gravity',
				'Spezifisches Gewicht',
				'Ciężar właściwy',
				'Densidad'
			],
			canonicalUnit: '',
			// A relative density, which labs print as a density in g/ml or kg/l
			// (the same figure), or, mistakenly, g/l.
			conversions: [
				{ unit: 'g/ml', factor: 1 },
				{ unit: 'kg/l', factor: 1 },
				{ unit: 'g/l', factor: 1 }
			],
			decimals: 3,
			plausible: [1, 1.06]
		},
		{
			key: 'urine_protein',
			names: {
				en: 'Urine protein',
				cs: 'Bílkovina v moči',
				pl: 'Białko w moczu',
				de: 'Eiweiß im Urin',
				es: 'Proteínas en orina'
			},
			aliases: ['Bílkovina', 'Protein', 'Proteiny', 'Eiweiß', 'Białko', 'Proteínas', 'PRO'],
			canonicalUnit: 'g/L',
			decimals: 2,
			plausible: [0, 30]
		},
		{
			key: 'urine_glucose',
			names: {
				en: 'Urine glucose',
				cs: 'Glukóza v moči',
				pl: 'Glukoza w moczu',
				de: 'Glukose im Urin',
				es: 'Glucosa en orina'
			},
			aliases: ['Glukóza', 'Glukosa', 'Glucose', 'Glukose', 'Glukoza', 'Glucosa', 'GLU'],
			canonicalUnit: 'mmol/L',
			molarMass: 180.16,
			decimals: 1,
			plausible: [0, 200]
		},
		{
			key: 'urine_ketones',
			names: {
				en: 'Urine ketones',
				cs: 'Ketolátky v moči',
				pl: 'Ciała ketonowe w moczu',
				de: 'Ketonkörper im Urin',
				es: 'Cuerpos cetónicos en orina'
			},
			aliases: ['Ketolátky', 'Ketony', 'Ketones', 'Ketone', 'Ketonkörper', 'Ciała ketonowe', 'KET'],
			canonicalUnit: 'mmol/L',
			// As acetoacetate, which is what the dipstick reacts to.
			molarMass: 102.09,
			decimals: 1,
			plausible: [0, 20]
		},
		{
			key: 'urine_bilirubin',
			names: {
				en: 'Urine bilirubin',
				cs: 'Bilirubin v moči',
				pl: 'Bilirubina w moczu',
				de: 'Bilirubin im Urin',
				es: 'Bilirrubina en orina'
			},
			aliases: ['Bilirubin', 'Bilirubina', 'Bilirrubina', 'BIL'],
			canonicalUnit: 'µmol/L',
			molarMass: 584.66,
			decimals: 0,
			plausible: [0, 200]
		},
		{
			key: 'urine_urobilinogen',
			names: {
				en: 'Urobilinogen',
				cs: 'Urobilinogen',
				pl: 'Urobilinogen',
				de: 'Urobilinogen',
				es: 'Urobilinógeno'
			},
			aliases: ['UBG', 'URO'],
			canonicalUnit: 'µmol/L',
			molarMass: 590.72,
			decimals: 1,
			plausible: [0, 300]
		},
		{
			key: 'urine_blood',
			names: {
				en: 'Blood in urine',
				cs: 'Krev v moči',
				pl: 'Krew w moczu',
				de: 'Blut im Urin',
				es: 'Sangre en orina'
			},
			aliases: [
				'Krev',
				'Blood',
				'Blut',
				'Krew',
				'Sangre',
				'Erytrocyty',
				'Erythrocytes',
				'Erythrozyten',
				'Hemoglobin',
				'BLD',
				'ERY'
			],
			canonicalUnit: '/µL',
			decimals: 0,
			plausible: [0, 100000]
		},
		{
			key: 'urine_leukocytes',
			names: {
				en: 'Leukocytes in urine',
				cs: 'Leukocyty v moči',
				pl: 'Leukocyty w moczu',
				de: 'Leukozyten im Urin',
				es: 'Leucocitos en orina'
			},
			aliases: ['Leukocyty', 'Leukocytes', 'Leukozyten', 'Leucocitos', 'LEU'],
			canonicalUnit: '/µL',
			decimals: 0,
			plausible: [0, 100000]
		},
		{
			key: 'urine_nitrite',
			names: {
				en: 'Urine nitrite',
				cs: 'Nitrity v moči',
				pl: 'Azotyny w moczu',
				de: 'Nitrit im Urin',
				es: 'Nitritos en orina'
			},
			aliases: ['Nitrity', 'Nitrit', 'Nitrite', 'Azotyny', 'Nitritos', 'NIT'],
			canonicalUnit: '',
			decimals: 0,
			plausible: [0, 10]
		},
		{
			key: 'urine_bacteria',
			names: {
				en: 'Bacteria in urine',
				cs: 'Bakterie v moči',
				pl: 'Bakterie w moczu',
				de: 'Bakterien im Urin',
				es: 'Bacterias en orina'
			},
			aliases: ['Bakterie', 'Bacteria', 'Bakterien', 'Bacterias', 'BACT'],
			canonicalUnit: '10^6/L',
			decimals: 0,
			plausible: [0, 1e7]
		},
		{
			key: 'urine_mucus',
			names: {
				en: 'Mucus in urine',
				cs: 'Hlen v moči',
				pl: 'Śluz w moczu',
				de: 'Schleim im Urin',
				es: 'Moco en orina'
			},
			aliases: ['Hlen', 'Mucus', 'Schleim', 'Śluz', 'Moco', 'MUC'],
			canonicalUnit: 'AU/ml',
			decimals: 0,
			plausible: [0, 100000]
		}
	]),

	// ---- Antibodies & infections ----
	// Czech labs abbreviate the germ ("B.pertussis", "Mycoplasma p.",
	// "Ch. pne/IgM MIF"); a leading B is read as a blood specimen code and
	// dropped, so the bare species name is an alias too.
	...antibodies(
		'pertussis',
		{
			en: 'Bordetella pertussis',
			cs: 'Bordetella pertussis',
			pl: 'Bordetella pertussis',
			de: 'Bordetella pertussis',
			es: 'Bordetella pertussis'
		},
		[
			'Pertussis',
			'B. pertussis',
			'Anti-B. pertussis',
			'Anti-Bordetella pertussis',
			'Pertuse',
			'Černý kašel',
			'Keuchhusten',
			'Krztusiec',
			'Tos ferina'
		],
		['IgG', 'IgA', 'IgM'],
		'AU/ml',
		1,
		[0, 10000]
	),
	...antibodies(
		'parapertussis',
		{
			en: 'Bordetella parapertussis',
			cs: 'Bordetella parapertussis',
			pl: 'Bordetella parapertussis',
			de: 'Bordetella parapertussis',
			es: 'Bordetella parapertussis'
		},
		['Parapertussis', 'B. parapertussis', 'Anti-B. parapertussis', 'Anti-Bordetella parapertussis'],
		['IgG', 'IgA', 'IgM'],
		'kU/l',
		2,
		[0, 1000]
	),
	...antibodies(
		'mycoplasma',
		{
			en: 'Mycoplasma pneumoniae',
			cs: 'Mycoplasma pneumoniae',
			pl: 'Mycoplasma pneumoniae',
			de: 'Mycoplasma pneumoniae',
			es: 'Mycoplasma pneumoniae'
		},
		['Mycoplasma', 'M. pneumoniae', 'Anti-Mycoplasma pneumoniae', 'Mykoplazma', 'Mykoplasmen'],
		['IgG', 'IgA', 'IgM'],
		'AU/ml',
		1,
		[0, 10000]
	),
	// Often by microimmunofluorescence (MIF): a titre or just a verdict, and the
	// method printed after the class ("Ch. pne/IgM MIF").
	...antibodies(
		'chlamydia_pneumoniae',
		{
			en: 'Chlamydia pneumoniae',
			cs: 'Chlamydia pneumoniae',
			pl: 'Chlamydia pneumoniae',
			de: 'Chlamydia pneumoniae',
			es: 'Chlamydia pneumoniae'
		},
		[
			'Chlamydia pneumoniae {ig} MIF',
			'Chlamydophila pneumoniae',
			'C. pneumoniae',
			'Anti-Chlamydia pneumoniae'
		],
		['IgG', 'IgA', 'IgM'],
		'',
		0,
		[0, 100000]
	),

	// ---- Sample quality ----
	// How the tube arrived: red from burst cells, milky from fat, yellow from
	// bilirubin. A high index can skew other results on the same report. An
	// index, or a verdict such as "negat".
	{
		key: 'hemolysis_index',
		category: 'sample',
		names: {
			en: 'Haemolysis index',
			cs: 'Hemolytický index',
			pl: 'Indeks hemolizy',
			de: 'Hämolyse-Index',
			es: 'Índice de hemólisis'
		},
		aliases: ['Hemolýza-index', 'Index hemolýzy', 'Hemolysis index', 'H-Index', 'Hämolyseindex'],
		canonicalUnit: '',
		decimals: 0,
		plausible: [0, 100000],
		printedRangeOnly: true
	},
	{
		key: 'lipemia_index',
		category: 'sample',
		names: {
			en: 'Lipaemia index',
			cs: 'Lipemický index',
			pl: 'Indeks lipemii',
			de: 'Lipämie-Index',
			es: 'Índice de lipemia'
		},
		aliases: [
			'Chylóza-index',
			'Index chylózy',
			'Chylozita',
			'Lipemia index',
			'Lipemic index',
			'L-Index',
			'Lipämieindex'
		],
		canonicalUnit: '',
		decimals: 0,
		plausible: [0, 100000],
		printedRangeOnly: true
	},
	{
		key: 'icterus_index',
		category: 'sample',
		names: {
			en: 'Icterus index',
			cs: 'Ikterický index',
			pl: 'Indeks ikteryczności',
			de: 'Ikterus-Index',
			es: 'Índice de ictericia'
		},
		aliases: ['Ikterita-index', 'Index ikterity', 'Icteric index', 'I-Index', 'Ikterusindex'],
		canonicalUnit: '',
		decimals: 0,
		plausible: [0, 100000],
		printedRangeOnly: true
	}
];

/** Every test, with its typical ranges from `reference.ts`. */
export const CATALOGUE: readonly Analyte[] = ENTRIES.map((entry) => ({
	...entry,
	ranges: REFERENCE[entry.key]?.ranges ?? []
}));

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
