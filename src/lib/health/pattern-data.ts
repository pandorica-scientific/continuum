// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The data `$lib/health/patterns` runs on: derived values, rules over
 * combinations of results, medicines and what they are known to move, and
 * trends. Each item names the guideline, paper or product information it was
 * taken from.
 *
 * Compiled from a research pass over clinical guidelines (NICE, KDIGO, ESC/EAS,
 * ETA/ATA, WHO, ADA), the primary papers behind each formula, and the Czech
 * and Spanish medicine registers (SÚKL, CIMA). Wording is for a household,
 * descriptive and never a diagnosis: each text says what a result or
 * combination is often seen with and what guidelines describe, never what to
 * do. Also here: what below and above range mean per test, with the span of
 * published critical-value lists; tests that usually move together; and the
 * reference change values that decide whether a result moved.
 *
 * Every rule and formula is parsed when the module loads; a name that is
 * neither a test nor a derived value fails `tests/unit/health-pattern-data`.
 */
import type { PatternData } from './patterns';

export const PATTERN_DATA: PatternData = {
	derived: [
		{
			key: 'calcium_corrected',
			name: 'Calcium, albumin-adjusted',
			unit: 'mmol/L',
			decimals: 2,
			inputs: ['calcium', 'albumin'],
			windowDays: 0,
			formula: 'calcium + 0.02 * (40 - albumin)',
			ranges: [
				{
					low: 2.15,
					high: 2.55
				}
			],
			note: 'Use only when both come from the same sample. Use the measured calcium when albumin is within range. Adjustment is unreliable when albumin < 20 g/L, in advanced CKD and in acid-base disturbance; ionised calcium is the reference method. Many labs report their own locally derived adjusted calcium; prefer it when present. A 2025 population study (22,658 paired samples) found unadjusted total calcium agreed with ionised calcium better than either Payne formula, especially when albumin < 30 g/L, so treat the adjusted value with caution when albumin is low.',
			sources: [
				"Payne RB et al. BMJ 1973;4:643-6 derived the original adjustment (Ca - albumin + 4.0 in mg/100 mL, ~0.025 mmol/L per g/L). The formula used here, Ca + 0.02 x (40 - albumin), is the widely used 'simplified Payne' variant (named as such in JAMA Netw Open 2025, PMID 39836424)",
				'Society for Endocrinology Endocrine Emergency Guidance: acute hypercalcaemia (Walsh J et al., Endocr Connect 2016;5:G9-G11)',
				'NICE NG132 Hyperparathyroidism (primary): diagnosis, assessment and initial management (2019) - measure PTH if adjusted Ca >= 2.6 once or >= 2.5 on two occasions'
			]
		},
		{
			key: 'globulin',
			name: 'Globulin (calculated)',
			unit: 'g/L',
			decimals: 0,
			inputs: ['total_protein', 'albumin'],
			windowDays: 0,
			formula: 'total_protein - albumin',
			ranges: [
				{
					low: 20,
					high: 35
				}
			],
			note: 'Raised by inflammation, chronic liver disease and immunoglobulin excess (including paraproteins); low in antibody deficiency. Range is laboratory dependent.',
			sources: [
				'Standard clinical chemistry teaching: globulin = total protein - albumin, typical adult range about 20-35 g/L (laboratory dependent)'
			]
		},
		{
			key: 'egfr_calc',
			name: 'eGFR, CKD-EPI 2021 (creatinine)',
			unit: 'mL/min/1.73m²',
			decimals: 0,
			inputs: ['creatinine'],
			windowDays: 0,
			formula:
				'142 / pow(min(creatinine / (88.4 * (0.7 * female + 0.9 * male)), 1), 0.241 * female + 0.302 * male) / pow(max(creatinine / (88.4 * (0.7 * female + 0.9 * male)), 1), 1.2) * pow(0.9938, age) * (1.012 * female + male)',
			validIf: 'age >= 18',
			ranges: [
				{
					low: 60
				}
			],
			note: 'Adults (age >= 18) only. Prefer the lab-reported egfr when present. Inaccurate with very high or low muscle mass, amputation, creatine supplements, a high-meat meal before sampling, and in acute kidney injury. Cystatin C (missing test) confirms. Negative exponents are written as division (x^-a = 1 / pow(x, a)) so the formula needs no unary minus. Creatinine is converted from umol/L to mg/dL with 88.4.',
			sources: [
				'Inker LA et al. New creatinine- and cystatin C-based equations to estimate GFR without race. N Engl J Med 2021;385:1737-49 (CKD-EPI 2021)',
				'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD. Kidney Int 2024;105(4S):S117-S314'
			]
		},
		{
			key: 'urea_creatinine_ratio',
			name: 'Urea:creatinine ratio (SI)',
			unit: 'mmol/mmol',
			decimals: 0,
			inputs: ['urea', 'creatinine'],
			windowDays: 0,
			formula: 'urea / creatinine * 1000',
			ranges: [
				{
					low: 40,
					high: 100
				}
			],
			note: '> 100 is often seen with dehydration/reduced kidney blood flow, upper GI bleeding, high protein intake, corticosteroids or tissue breakdown; < 40 with low protein intake, liver disease or (in context) intrinsic kidney disease. Supporting information only.',
			sources: [
				'Higgins C. Urea and creatinine concentration, the urea:creatinine ratio. acutecaretesting.org 2016; and standard clinical chemistry teaching (Marshall WJ et al., Clinical Chemistry, 9th ed.)'
			]
		},
		{
			key: 'non_hdl_calc',
			name: 'Non-HDL cholesterol (calculated)',
			unit: 'mmol/L',
			decimals: 2,
			inputs: ['cholesterol', 'hdl'],
			windowDays: 0,
			formula: 'cholesterol - hdl',
			ranges: [
				{
					high: 3.8
				}
			],
			note: 'Valid non-fasting. Use when the report gives no non_hdl. ESC/EAS 2019 secondary target; FH should be considered at non-HDL > 5.9 untreated. Targets depend on cardiovascular risk.',
			sources: [
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			]
		},
		{
			key: 'ldl_friedewald',
			name: 'LDL cholesterol (Friedewald)',
			unit: 'mmol/L',
			decimals: 2,
			inputs: ['cholesterol', 'hdl', 'triglycerides'],
			windowDays: 0,
			formula: 'cholesterol - hdl - triglycerides / 2.2',
			validIf: 'triglycerides <= 4.5',
			ranges: [
				{
					high: 3.0
				}
			],
			note: 'Underestimates LDL when LDL is low (< 1.8) or TG 2-4.5. Prefer the Sampson value. Do not compute when TG > 4.5 mmol/L. 2.2 is the conventional rounding of the exact mmol/L factor 2.18.',
			sources: [
				'Friedewald WT et al. Clin Chem 1972;18:499-502 (LDL = TC - HDL - TG/2.2 in mmol/L; invalid TG > 4.5 mmol/L)',
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			]
		},
		{
			key: 'ldl_sampson',
			name: 'LDL cholesterol (Sampson/NIH eq. 2)',
			unit: 'mmol/L',
			decimals: 2,
			inputs: ['cholesterol', 'hdl', 'triglycerides'],
			windowDays: 0,
			formula:
				'(cholesterol * 38.67 / 0.948 - hdl * 38.67 / 0.971 - (triglycerides * 88.57 / 8.56 + triglycerides * 88.57 * (cholesterol - hdl) * 38.67 / 2140 - pow(triglycerides * 88.57, 2) / 16100) - 9.44) / 38.67',
			validIf: 'triglycerides <= 9.0',
			ranges: [
				{
					high: 3.0
				}
			],
			note: 'The equation is defined in mg/dL. The formula converts in (cholesterol x 38.67, TG x 88.57) and back. More accurate than Friedewald at low LDL and TG up to 9 mmol/L (800 mg/dL). A directly measured ldl from the report always wins.',
			sources: [
				'Sampson M et al. A new equation for calculation of LDL-C in patients with normolipidemia and/or hypertriglyceridemia. JAMA Cardiol 2020;5:540-8 (NIH equation 2, valid TG <= 800 mg/dL)'
			]
		},
		{
			key: 'tg_hdl_ratio',
			name: 'Triglyceride:HDL ratio',
			unit: 'ratio',
			decimals: 2,
			inputs: ['triglycerides', 'hdl'],
			windowDays: 0,
			formula: 'triglycerides / hdl',
			note: 'No guideline cut-off. The ratio on a mmol/L basis is 2.29 times smaller than on a mg/dL basis. Useful as a trend; the app should not raise a flag from this value alone.',
			sources: [
				'McLaughlin T et al. Use of metabolic markers to identify overweight individuals who are insulin resistant. Ann Intern Med 2003;139:802-9'
			]
		},
		{
			key: 'tc_hdl_ratio',
			name: 'Total cholesterol:HDL ratio',
			unit: 'ratio',
			decimals: 2,
			inputs: ['cholesterol', 'hdl'],
			windowDays: 0,
			formula: 'cholesterol / hdl',
			note: 'Input to QRISK3 cardiovascular risk scores (NICE NG238). No stand-alone flag.',
			sources: [
				'NICE NG238 Cardiovascular disease: risk assessment and reduction, including lipid modification (2023)'
			]
		},
		{
			key: 'ast_alt_ratio',
			name: 'AST:ALT ratio (De Ritis)',
			unit: 'ratio',
			decimals: 2,
			inputs: ['ast', 'alt'],
			windowDays: 0,
			formula: 'ast / alt',
			note: 'Only meaningful when AST and/or ALT are raised. Muscle injury (high CK) raises AST more than ALT.',
			sources: [
				'Kwo PY, Cohen SM, Lim JK. ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries. Am J Gastroenterol 2017;112:18-35 (R ratio >5 hepatocellular, <2 cholestatic; borderline <2x, mild 2-5x, moderate 5-15x, severe >15x ULN)'
			]
		},
		{
			key: 'r_factor',
			name: 'R factor (liver injury pattern)',
			unit: 'ratio',
			decimals: 2,
			inputs: ['alt', 'alp'],
			windowDays: 0,
			formula: '(alt / alt.high) / (alp / alp.high)',
			note: 'Only interpret when ALT or ALP is above its upper limit. In children and adolescents ALP is high from bone growth, so use the age-specific bound.',
			sources: [
				'Kwo PY, Cohen SM, Lim JK. ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries. Am J Gastroenterol 2017;112:18-35 (R ratio >5 hepatocellular, <2 cholestatic; borderline <2x, mild 2-5x, moderate 5-15x, severe >15x ULN)'
			]
		},
		{
			key: 'fib4',
			name: 'FIB-4 fibrosis index',
			unit: 'score',
			decimals: 2,
			inputs: ['ast', 'alt', 'plt'],
			windowDays: 30,
			formula: 'age * ast / (plt * sqrt(alt))',
			validIf: 'age >= 35',
			note: 'Less reliable under 35 and in acute hepatitis. Intermediate results need a second test (elastography or ELF).',
			sources: [
				'Sterling RK et al. Development of a simple noninvasive index to predict significant fibrosis (FIB-4). Hepatology 2006;43:1317-25',
				'EASL Clinical Practice Guidelines on non-invasive tests for evaluation of liver disease severity and prognosis - 2021 update. J Hepatol 2021;75:659-89 (FIB-4 <1.3 low, >2.67 high; <2.0 low if age >= 65)',
				'EASL-EASD-EASO Clinical Practice Guidelines on MASLD. J Hepatol 2024;81:492-542'
			]
		},
		{
			key: 'bilirubin_direct_fraction',
			name: 'Direct (conjugated) share of bilirubin',
			unit: 'fraction',
			decimals: 2,
			inputs: ['bilirubin_direct', 'bilirubin'],
			windowDays: 0,
			formula: 'bilirubin_direct / bilirubin',
			note: 'Only meaningful when total bilirubin is raised.',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			key: 'homa_ir',
			name: 'HOMA-IR',
			unit: 'score',
			decimals: 2,
			inputs: ['glucose', 'insulin'],
			windowDays: 0,
			formula: 'glucose * insulin / 22.5',
			note: 'Fasting samples only. Not valid on insulin treatment. No guideline endorses a single cut-off.',
			sources: [
				'Matthews DR et al. Homeostasis model assessment. Diabetologia 1985;28:412-9 (HOMA-IR = glucose mmol/L x insulin mU/L / 22.5)'
			]
		},
		{
			key: 'hba1c_percent',
			name: 'HbA1c (NGSP %)',
			unit: '%',
			decimals: 1,
			inputs: ['hba1c'],
			windowDays: 0,
			formula: '0.09148 * hba1c + 2.152',
			note: 'Display convenience for people who know % values (48 mmol/mol = 6.5%).',
			sources: [
				'IFCC-NGSP master equation: NGSP % = 0.09148 x IFCC mmol/mol + 2.152 (Hoelzel W et al., Clin Chem 2004;50:166-74)'
			]
		},
		{
			key: 'eag',
			name: 'Estimated average glucose',
			unit: 'mmol/L',
			decimals: 2,
			inputs: ['hba1c'],
			windowDays: 0,
			formula: '1.59 * (0.09148 * hba1c + 2.152) - 2.59',
			note: 'Approximate; HbA1c is affected by red-cell lifespan (anaemia, iron deficiency, haemoglobin variants, CKD, pregnancy).',
			sources: [
				'Nathan DM et al. (ADAG) Translating the A1C assay into estimated average glucose values. Diabetes Care 2008;31:1473-8 (eAG mmol/L = 1.59 x A1C% - 2.59)',
				'IFCC-NGSP master equation: NGSP % = 0.09148 x IFCC mmol/mol + 2.152 (Hoelzel W et al., Clin Chem 2004;50:166-74)'
			]
		},
		{
			key: 'nlr',
			name: 'Neutrophil:lymphocyte ratio',
			unit: 'ratio',
			decimals: 2,
			inputs: ['neut_abs', 'lymph_abs'],
			windowDays: 0,
			formula: 'neut_abs / lymph_abs',
			ranges: [
				{
					low: 0.78,
					high: 3.53
				}
			],
			note: "A marker of physiological stress and inflammation. Rises with infection, corticosteroids and exercise. No diagnostic cut-off; show it, don't flag it alone.",
			sources: [
				'Forget P et al. What is the normal value of the neutrophil-to-lymphocyte ratio? BMC Res Notes 2017;10:12 (adult NLR 0.78-3.53)'
			]
		},
		{
			key: 'mentzer_index',
			name: 'Mentzer index',
			unit: 'ratio',
			decimals: 2,
			inputs: ['mcv', 'rbc'],
			windowDays: 0,
			formula: 'mcv / rbc',
			note: 'Only meaningful when MCV is low.',
			sources: [
				'Mentzer WC. Differentiation of iron deficiency from thalassaemia trait. Lancet 1973;1:882 (MCV/RBC < 13 favours thalassaemia trait)'
			]
		},
		{
			key: 'tsat_calc',
			name: 'Transferrin saturation (calculated)',
			unit: '%',
			decimals: 1,
			inputs: ['iron', 'transferrin'],
			windowDays: 0,
			formula: 'iron / (transferrin * 25.1) * 100',
			ranges: [
				{
					low: 20,
					high: 45
				}
			],
			note: 'Use when the report gives no tsat. Morning fasting sample preferred (serum iron varies diurnally and after meals or supplements).',
			sources: [
				'Standard clinical chemistry: TIBC (umol/L) ~= transferrin (g/L) x 25.1; TSAT % = iron / TIBC x 100 (ICSH Expert Panel on Iron, 1990)'
			]
		},
		{
			key: 'osmolality_calc',
			name: 'Calculated serum osmolality',
			unit: 'mmol/kg',
			decimals: 0,
			inputs: ['sodium', 'glucose', 'urea'],
			windowDays: 0,
			formula: '2 * sodium + glucose + urea',
			ranges: [
				{
					low: 275,
					high: 295
				}
			],
			note: 'Helps judge low sodium; measured osmolality is needed to classify hyponatraemia properly.',
			sources: [
				'Calculated serum osmolality = 2 x Na + glucose + urea (all mmol/L); Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia. Eur J Endocrinol 2014;170:G1-G47'
			]
		}
	],
	rules: [
		{
			id: 'thyroid_primary_hypo',
			title: 'TSH high with FT4 low',
			severity: 'attention',
			inputs: ['tsh', 'ft4'],
			when: 'tsh > tsh.high AND ft4 < ft4.low',
			windowDays: 30,
			says: 'A high TSH together with a low free T4 is often seen when the thyroid is underactive. Doctors commonly read this pair together with any recent illness or medicine changes.',
			unless:
				'Levothyroxine started or dose changed less than 6 weeks before; recovery phase after a serious illness (TSH can overshoot briefly).',
			sources: [
				'Jonklaas J et al. Guidelines for the treatment of hypothyroidism (American Thyroid Association). Thyroid 2014;24:1670-751',
				'NICE NG145 Thyroid disease: assessment and management (2019)'
			]
		},
		{
			id: 'thyroid_subclinical_hypo_mild',
			title: 'TSH mildly high, FT4 normal',
			severity: 'info',
			inputs: ['tsh', 'ft4'],
			when: 'tsh > tsh.high AND tsh < 10 AND ft4 >= ft4.low AND ft4 <= ft4.high',
			windowDays: 30,
			unlessMedication: ['thyroid_hormone'],
			says: 'TSH is a little high while free T4 is normal. This is common and often settles. Guidelines describe repeating TSH, free T4 and anti-TPO after 2-3 months as the usual step before any decision.',
			unless:
				'Older adults (TSH normally drifts up with age); recovery from illness; on levothyroxine (see levothyroxine rules); biotin supplements.',
			sources: [
				'Pearce SHS et al. 2013 ETA Guideline: Management of subclinical hypothyroidism. Eur Thyroid J 2013;2:215-28',
				'NICE NG145 Thyroid disease: assessment and management (2019)'
			]
		},
		{
			id: 'thyroid_subclinical_hypo_tsh10',
			title: 'TSH 10 or higher with FT4 normal',
			severity: 'attention',
			inputs: ['tsh', 'ft4'],
			when: 'tsh >= 10 AND ft4 >= ft4.low AND ft4 <= ft4.high',
			windowDays: 30,
			unlessMedication: ['thyroid_hormone'],
			says: 'TSH is 10 or higher while free T4 is still normal. UK guidance describes a repeat test after about 3 months; if TSH is still 10 or higher, treatment is usually discussed, especially under about 65-70.',
			unless: 'Recovery after an illness; recent iodine contrast.',
			sources: [
				'Pearce SHS et al. 2013 ETA Guideline: Management of subclinical hypothyroidism. Eur Thyroid J 2013;2:215-28',
				'NICE NG145 Thyroid disease: assessment and management (2019)'
			]
		},
		{
			id: 'thyroid_subclinical_hypo_tpo',
			title: 'High TSH with positive anti-TPO',
			severity: 'attention',
			inputs: ['tsh', 'ft4', 'anti_tpo'],
			when: 'tsh > tsh.high AND ft4 >= ft4.low AND ft4 <= ft4.high AND anti_tpo > anti_tpo.high',
			windowDays: 365,
			unlessMedication: ['thyroid_hormone'],
			says: "A raised TSH with thyroid antibodies (anti-TPO) is often seen when the immune system is slowly affecting the thyroid (Hashimoto's). It makes a move to an underactive thyroid more likely over the years. Guidelines give this combination particular attention around planning a pregnancy.",
			unless:
				'Antibody result older than a year (antibodies are fairly stable, so 365 days is allowed).',
			sources: [
				'Pearce SHS et al. 2013 ETA Guideline: Management of subclinical hypothyroidism. Eur Thyroid J 2013;2:215-28',
				'Vanderpump MPJ et al. The incidence of thyroid disorders in the community: a twenty-year follow-up of the Whickham Survey. Clin Endocrinol 1995;43:55-68 (TSH raised + TPOAb positive: ~4.3%/yr progression to overt hypothyroidism)',
				'Jonklaas J et al. Guidelines for the treatment of hypothyroidism (American Thyroid Association). Thyroid 2014;24:1670-751'
			]
		},
		{
			id: 'thyroid_primary_hyper',
			title: 'TSH low with FT4 or FT3 high',
			severity: 'attention',
			inputs: ['tsh'],
			optionalInputs: ['ft4', 'ft3'],
			when: 'tsh < tsh.low AND (ft4 > ft4.high OR ft3 > ft3.high)',
			windowDays: 30,
			unlessMedication: ['thyroid_hormone', 'biotin'],
			says: 'A low TSH with a high free T4 or free T3 is often seen when the thyroid is overactive. Doctors usually treat this pattern as one to look at promptly rather than at a routine visit, particularly alongside a racing heart, weight loss or tremor.',
			unless:
				'Taking too much levothyroxine (see levothyroxine_tsh_suppressed); biotin supplements (falsely low TSH / high FT4); first trimester of pregnancy.',
			sources: [
				'Ross DS et al. 2016 ATA Guidelines for diagnosis and management of hyperthyroidism and other causes of thyrotoxicosis. Thyroid 2016;26:1343-421',
				'NICE NG145 Thyroid disease: assessment and management (2019)'
			]
		},
		{
			id: 'thyroid_subclinical_hyper_grade2',
			title: 'TSH below 0.1 with normal FT4/FT3',
			severity: 'attention',
			inputs: ['tsh', 'ft4'],
			optionalInputs: ['ft3'],
			when: 'tsh < 0.1 AND ft4 <= ft4.high AND ft4 >= ft4.low',
			windowDays: 30,
			unlessMedication: ['thyroid_hormone', 'biotin'],
			says: 'TSH is fully suppressed (below 0.1) while thyroid hormones are normal. When this lasts, it is linked to a higher chance of an irregular heartbeat and bone thinning, especially after 65. Guidance describes a repeat test after about 3 months as the usual way to confirm it.',
			unless:
				'Recent illness, high-dose steroids, first trimester of pregnancy; FT3 high (then thyroid_primary_hyper applies).',
			sources: [
				'Biondi B et al. 2015 ETA Guidelines for the management of endogenous subclinical hyperthyroidism. Eur Thyroid J 2015;4:149-63'
			]
		},
		{
			id: 'thyroid_central_pattern',
			title: 'FT4 low without a raised TSH',
			severity: 'attention',
			inputs: ['tsh', 'ft4'],
			when: 'ft4 < ft4.low AND tsh <= tsh.high',
			windowDays: 0,
			unlessMedication: ['thyroid_hormone', 'antithyroid'],
			says: 'A low free T4 normally makes TSH rise. When TSH stays normal or low the signal may be coming from the pituitary gland rather than the thyroid. This pattern also appears after a serious illness or with some medicines.',
			unless:
				'Within weeks of a serious illness or hospital stay (non-thyroidal illness); recently treated overactive thyroid (TSH lags for months); taking liothyronine (T3) only.',
			sources: [
				'Persani L et al. 2018 ETA Guidelines on the diagnosis and management of central hypothyroidism. Eur Thyroid J 2018;7:225-37',
				'Koulouri O et al. Pitfalls in the measurement and interpretation of thyroid function tests. Best Pract Res Clin Endocrinol Metab 2013;27:745-62'
			]
		},
		{
			id: 'thyroid_discordant_high_ft4',
			title: 'FT4 high without a suppressed TSH',
			severity: 'attention',
			inputs: ['tsh', 'ft4'],
			when: 'ft4 > ft4.high AND tsh >= tsh.low',
			windowDays: 0,
			says: 'Free T4 is high but TSH is not low, which is an unusual mix. It is most often a laboratory effect (biotin, interfering antibodies) or levothyroxine taken shortly before the blood test, and only rarely a pituitary cause. A repeat on a different lab method is the usual way this is sorted out.',
			unless:
				'Levothyroxine taken on the morning of the test; acute illness; amiodarone (raises FT4).',
			sources: [
				'Koulouri O et al. Pitfalls in the measurement and interpretation of thyroid function tests. Best Pract Res Clin Endocrinol Metab 2013;27:745-62',
				'US FDA Safety Communication: biotin (vitamin B7) can interfere with lab tests (2017, updated 2019); American Thyroid Association advice to stop biotin >= 2 days before thyroid tests'
			]
		},
		{
			id: 'thyroid_hyper_with_high_calcium',
			title: 'Overactive-thyroid picture with high calcium',
			severity: 'attention',
			inputs: ['tsh', 'calcium', 'albumin'],
			optionalInputs: ['ft4', 'ft3'],
			when: 'tsh < tsh.low AND (ft4 > ft4.high OR ft3 > ft3.high) AND calcium_corrected > calcium.high',
			windowDays: 30,
			unlessMedication: ['biotin'],
			says: 'Too much thyroid hormone speeds up bone turnover, and in some people with an overactive thyroid (about 1 in 5 in published case series) calcium rises a little. This is the main recognised link between thyroid results and calcium. If calcium stays high once the thyroid has settled, doctors usually check parathyroid hormone (PTH).',
			sources: [
				'Bassett JHD, Williams GR. Role of thyroid hormones in skeletal development and bone maintenance. Endocr Rev 2016;37:135-87; hypercalcaemia in ~20% of hyperthyroid patients, usually < 3.0 mmol/L with suppressed PTH (case series reviewed in Cureus 2024 / PMC11492973)',
				'NICE NG132 Hyperparathyroidism (primary): diagnosis, assessment and initial management (2019) - measure PTH if adjusted Ca >= 2.6 once or >= 2.5 on two occasions'
			]
		},
		{
			id: 'levothyroxine_tsh_high_with_binders',
			title: 'On levothyroxine with high TSH and a calcium, iron or stomach-acid medicine',
			severity: 'attention',
			inputs: ['tsh'],
			when: 'tsh > tsh.high',
			windowDays: 0,
			medication: {
				allOf: ['thyroid_hormone'],
				anyOf: ['calcium_supplement', 'iron_supplement', 'ppi']
			},
			says: 'Levothyroxine is on the medicine list together with calcium, iron or a stomach-acid medicine (PPI). These are known to reduce how much levothyroxine is absorbed, which can push TSH up. Labels describe taking levothyroxine at least 2 to 4 hours apart from calcium and iron, and spacing them this way often brings TSH down. Dose and timing changes are normally made with the doctor or pharmacist.',
			unless: 'Levothyroxine dose changed less than 6 weeks before the test.',
			sources: [
				'Singh N, Singh PN, Hershman JM. Effect of calcium carbonate on the absorption of levothyroxine. JAMA 2000;283:2822-5',
				'Campbell NR et al. Ferrous sulfate reduces thyroxine efficacy in patients with hypothyroidism. Ann Intern Med 1992;117:1010-3',
				'Levothyroxine labelling (Euthyrox US label section 7: take >= 4 h apart from calcium carbonate, ferrous sulfate and other binders; EU levothyroxine SmPC section 4.5 and CMDh PSUSA 2022 on PPIs)',
				'Jonklaas J et al. Guidelines for the treatment of hypothyroidism (American Thyroid Association). Thyroid 2014;24:1670-751'
			]
		},
		{
			id: 'levothyroxine_tsh_suppressed',
			title: 'On levothyroxine with TSH below 0.1',
			severity: 'attention',
			inputs: ['tsh'],
			when: 'tsh < 0.1',
			windowDays: 0,
			medication: {
				allOf: ['thyroid_hormone']
			},
			unlessMedication: ['biotin'],
			says: 'TSH is fully suppressed while taking levothyroxine, which can reflect a dose above what the body currently needs. Over time this is linked to bone thinning and an irregular heartbeat, especially after 65. Doctors commonly review the dose when TSH stays this low.',
			unless:
				'TSH deliberately kept low after thyroid cancer treatment (a specialist decision that is usually recorded); biotin.',
			sources: [
				'Jonklaas J et al. Guidelines for the treatment of hypothyroidism (American Thyroid Association). Thyroid 2014;24:1670-751',
				'Biondi B et al. 2015 ETA Guidelines for the management of endogenous subclinical hyperthyroidism. Eur Thyroid J 2015;4:149-63'
			]
		},
		{
			id: 'levothyroxine_low_calcium',
			title: 'On levothyroxine with low calcium',
			severity: 'info',
			inputs: ['calcium', 'albumin'],
			when: 'calcium_corrected < calcium.low',
			windowDays: 0,
			medication: {
				allOf: ['thyroid_hormone']
			},
			says: 'Calcium is low. When levothyroxine is taken because of thyroid surgery, the small parathyroid glands next to the thyroid, which control calcium, can sometimes be affected. Tingling or cramps are the symptoms most often linked with this.',
			sources: [
				'Bollerslev J et al. European Society of Endocrinology Clinical Guideline: treatment of chronic hypoparathyroidism in adults. Eur J Endocrinol 2015;173:G1-G20',
				'Turner J et al. Society for Endocrinology Endocrine Emergency Guidance: emergency management of acute hypocalcaemia in adult patients. Endocr Connect 2016;5:G7-G8 (correct magnesium)'
			]
		},
		{
			id: 'antithyroid_low_neutrophils',
			title: 'Antithyroid medicine with low neutrophils',
			severity: 'prompt',
			inputs: ['neut_abs'],
			when: 'neut_abs < 1.0',
			windowDays: 0,
			medication: {
				anyOf: ['antithyroid']
			},
			says: 'An antithyroid medicine (such as thiamazole/Thyrozol or carbimazole) is on the medicine list and neutrophils, the white cells that fight infection, are low. This is a known rare side effect that medicine labels describe as needing immediate medical review, particularly when there is a fever or sore throat.',
			sources: [
				'Ross DS et al. 2016 ATA Guidelines for diagnosis and management of hyperthyroidism and other causes of thyrotoxicosis. Thyroid 2016;26:1343-421',
				'Thiamazole (Thyrozol) and carbimazole SmPC section 4.4/4.8 (agranulocytosis)'
			]
		},
		{
			id: 'amiodarone_tsh_abnormal',
			title: 'Amiodarone with TSH out of range',
			severity: 'attention',
			inputs: ['tsh'],
			optionalInputs: ['ft4'],
			when: 'tsh > tsh.high OR tsh < tsh.low',
			windowDays: 0,
			medication: {
				anyOf: ['amiodarone']
			},
			says: 'Amiodarone is on the medicine list. It contains a lot of iodine and is well known to make the thyroid either underactive or overactive, and TSH here is out of range. Thyroid tests are normally followed by the prescriber during amiodarone treatment.',
			sources: [
				'Bartalena L et al. 2018 ETA Guidelines for the management of amiodarone-associated thyroid dysfunction. Eur Thyroid J 2018;7:55-66; amiodarone SmPC 4.4 (thyroid tests before treatment and every 6 months)'
			]
		},
		{
			id: 'lithium_tsh_high',
			title: 'Lithium with high TSH',
			severity: 'attention',
			inputs: ['tsh'],
			when: 'tsh > tsh.high',
			windowDays: 0,
			medication: {
				anyOf: ['lithium']
			},
			says: 'Lithium is on the medicine list, and it commonly slows the thyroid. TSH here is high. This is usually reviewed at the regular lithium check and is usually manageable without stopping lithium.',
			sources: [
				'NICE CG185 Bipolar disorder: assessment and management (lithium: renal and thyroid function and calcium every 6 months)',
				'Ng F et al. ISBD consensus guidelines for the safety monitoring of bipolar disorder treatments. Bipolar Disord 2009;11:559-95; lithium-associated hyperparathyroidism review (PubMed 33263481)'
			]
		},
		{
			id: 'lithium_calcium_high',
			title: 'Lithium with high calcium',
			severity: 'attention',
			inputs: ['calcium', 'albumin'],
			when: 'calcium_corrected > calcium.high',
			windowDays: 0,
			medication: {
				anyOf: ['lithium']
			},
			says: 'Lithium is on the medicine list, and it can make the parathyroid glands overactive and raise calcium. Calcium here is high. This is usually reviewed at the regular lithium check, where a PTH test is the usual next step.',
			sources: [
				'NICE CG185 Bipolar disorder: assessment and management (lithium: renal and thyroid function and calcium every 6 months)',
				'Ng F et al. ISBD consensus guidelines for the safety monitoring of bipolar disorder treatments. Bipolar Disord 2009;11:559-95; lithium-associated hyperparathyroidism review (PubMed 33263481)',
				'NICE NG132 Hyperparathyroidism (primary): diagnosis, assessment and initial management (2019) - measure PTH if adjusted Ca >= 2.6 once or >= 2.5 on two occasions'
			]
		},
		{
			id: 'biotin_thyroid_interference',
			title: 'Biotin with thyroid results that look overactive',
			severity: 'info',
			inputs: ['tsh'],
			optionalInputs: ['ft4', 'ft3'],
			when: 'tsh < tsh.low OR ft4 > ft4.high OR ft3 > ft3.high',
			windowDays: 0,
			medication: {
				anyOf: ['biotin']
			},
			says: 'Biotin (common in hair, skin and nail supplements) is on the medicine list. On many lab machines biotin makes TSH read falsely low and free T4/T3 falsely high. Labs describe repeating the test after at least 2 days without biotin (longer for high doses) as the usual way to confirm, and they find it helpful to know biotin is being taken.',
			sources: [
				'US FDA Safety Communication: biotin (vitamin B7) can interfere with lab tests (2017, updated 2019); American Thyroid Association advice to stop biotin >= 2 days before thyroid tests',
				'Koulouri O et al. Pitfalls in the measurement and interpretation of thyroid function tests. Best Pract Res Clin Endocrinol Metab 2013;27:745-62'
			]
		},
		{
			id: 'oestrogen_cortisol_high',
			title: 'Oral oestrogen with high cortisol',
			severity: 'info',
			inputs: ['cortisol'],
			when: 'cortisol > cortisol.high',
			windowDays: 0,
			medication: {
				anyOf: ['oral_oestrogen']
			},
			says: 'An oestrogen-containing pill (contraceptive or HRT) is on the medicine list. Oestrogen raises the protein that carries cortisol in the blood, so total cortisol often reads high without the body actually making too much. This is relevant context whenever the result is interpreted.',
			sources: [
				"Nieman LK et al. The diagnosis of Cushing's syndrome: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab 2008;93:1526-40 (oral oestrogens raise cortisol-binding globulin and total cortisol; stop 6 weeks before testing)"
			]
		},
		{
			id: 'calcium_corrected_severe',
			title: 'Adjusted calcium 3.0 mmol/L or more',
			severity: 'prompt',
			inputs: ['calcium', 'albumin'],
			when: 'calcium_corrected >= 3.0',
			windowDays: 0,
			says: 'Calcium (adjusted for albumin) is clearly high. Doctors regard this level as significant, and thirst, confusion, vomiting or constipation alongside it as a sign of a more serious picture.',
			unless:
				'Sample taken with a prolonged tourniquet or not fasting can raise calcium slightly; a repeat test is the usual confirmation.',
			sources: [
				'Society for Endocrinology Endocrine Emergency Guidance: acute hypercalcaemia (Walsh J et al., Endocr Connect 2016;5:G9-G11)',
				'NICE CKS Hypercalcaemia (adjusted calcium; admission thresholds 3.0 / 3.5 mmol/L)'
			]
		},
		{
			id: 'calcium_pth_threshold',
			title: 'Adjusted calcium 2.6 mmol/L or more',
			severity: 'attention',
			inputs: ['calcium', 'albumin'],
			when: 'calcium_corrected >= 2.6 AND calcium_corrected < 3.0',
			windowDays: 0,
			says: 'Calcium (adjusted for albumin) is 2.6 or higher. UK guidance describes a repeat test; if it is this high on two occasions, a parathyroid hormone (PTH) test is the usual next step.',
			sources: [
				'NICE NG132 Hyperparathyroidism (primary): diagnosis, assessment and initial management (2019) - measure PTH if adjusted Ca >= 2.6 once or >= 2.5 on two occasions'
			]
		},
		{
			id: 'calcium_high_phosphate_low',
			title: 'High calcium with low phosphate',
			severity: 'attention',
			inputs: ['calcium', 'albumin', 'phosphate'],
			when: 'calcium_corrected > calcium.high AND phosphate < phosphate.low',
			windowDays: 0,
			says: 'High calcium together with low phosphate is the pattern often seen when the parathyroid glands make too much hormone. A PTH test usually sorts this out.',
			sources: [
				'NICE NG132 Hyperparathyroidism (primary): diagnosis, assessment and initial management (2019) - measure PTH if adjusted Ca >= 2.6 once or >= 2.5 on two occasions',
				'Society for Endocrinology Endocrine Emergency Guidance: acute hypercalcaemia (Walsh J et al., Endocr Connect 2016;5:G9-G11)'
			]
		},
		{
			id: 'calcium_high_on_thiazide',
			title: 'Thiazide diuretic with high calcium',
			severity: 'attention',
			inputs: ['calcium', 'albumin'],
			when: 'calcium_corrected > calcium.high',
			windowDays: 0,
			medication: {
				anyOf: ['thiazide']
			},
			says: 'A thiazide-type water tablet (e.g. hydrochlorothiazide, indapamide) is on the medicine list. These reduce calcium loss in urine and can raise blood calcium, and they can also unmask an overactive parathyroid. Changes to this medicine are normally made by the prescriber rather than by stopping it alone.',
			sources: [
				'Thiazide/thiazide-like diuretic SmPCs section 4.4/4.8 (hypokalaemia, hyponatraemia, hypercalcaemia, hyperuricaemia, hyperglycaemia)',
				'NICE NG132 Hyperparathyroidism (primary): diagnosis, assessment and initial management (2019) - measure PTH if adjusted Ca >= 2.6 once or >= 2.5 on two occasions'
			]
		},
		{
			id: 'calcium_high_on_vitamin_d',
			title: 'Vitamin D medicine with high calcium or very high vitamin D',
			severity: 'attention',
			optionalInputs: ['calcium', 'albumin', 'vitamin_d'],
			when: 'calcium_corrected > calcium.high OR vitamin_d > 250',
			windowDays: 90,
			medication: {
				anyOf: ['vitamin_d']
			},
			says: 'Vitamin D (or calcifediol/calcitriol) is on the medicine list and the calcium or vitamin D level is high. Too much vitamin D is a known cause of high calcium, especially with weekly or monthly high-dose products. The dose is usually the first thing a doctor or pharmacist looks at here.',
			sources: [
				'Endocrine Society 2011 vitamin D guideline (toxicity > 375 nmol/L; upper safe ~250); Hidroferol (calcifediol) SmPC 4.4 and AEMPS safety communication on calcifediol overdose causing hypercalcaemia',
				'Society for Endocrinology Endocrine Emergency Guidance: acute hypercalcaemia (Walsh J et al., Endocr Connect 2016;5:G9-G11)'
			],
			inputs: []
		},
		{
			id: 'calcium_low_magnesium_low',
			title: 'Low calcium with low magnesium',
			severity: 'attention',
			inputs: ['calcium', 'albumin', 'magnesium'],
			when: 'calcium_corrected < calcium.low AND magnesium < 0.7',
			windowDays: 0,
			says: 'Calcium and magnesium are both low. A lack of magnesium stops the parathyroid glands from working properly, so calcium often only recovers once magnesium is corrected.',
			sources: [
				'Turner J et al. Society for Endocrinology Endocrine Emergency Guidance: emergency management of acute hypocalcaemia in adult patients. Endocr Connect 2016;5:G7-G8 (correct magnesium)',
				'US FDA Drug Safety Communication (2011) and MHRA Drug Safety Update (April 2012): hypomagnesaemia with long-term PPI use (usually > 1 year), can cause hypocalcaemia and hypokalaemia; PPI SmPC section 4.4'
			]
		},
		{
			id: 'potassium_low_magnesium_low',
			title: 'Low potassium with low magnesium',
			severity: 'attention',
			inputs: ['potassium', 'magnesium'],
			when: 'potassium < potassium.low AND magnesium < magnesium.low',
			windowDays: 0,
			says: 'Potassium and magnesium are both low. Low magnesium makes the kidneys lose potassium, so potassium is hard to correct until magnesium is. Water tablets and long-term stomach-acid medicines are common causes.',
			sources: [
				'Huang CL, Kuo E. Mechanism of hypokalemia in magnesium deficiency. J Am Soc Nephrol 2007;18:2649-52',
				'US FDA Drug Safety Communication (2011) and MHRA Drug Safety Update (April 2012): hypomagnesaemia with long-term PPI use (usually > 1 year), can cause hypocalcaemia and hypokalaemia; PPI SmPC section 4.4'
			]
		},
		{
			id: 'calcium_low_phosphate_high',
			title: 'Low calcium with high phosphate',
			severity: 'attention',
			inputs: ['calcium', 'albumin', 'phosphate'],
			optionalInputs: ['egfr'],
			when: 'calcium_corrected < calcium.low AND phosphate > phosphate.high',
			windowDays: 0,
			says: 'Low calcium with high phosphate is often seen when the parathyroid glands make too little hormone (for example after neck surgery), or with reduced kidney function.',
			unless:
				'Advanced kidney disease (egfr < 30), where this is expected and managed by the kidney team.',
			sources: [
				'Bollerslev J et al. European Society of Endocrinology Clinical Guideline: treatment of chronic hypoparathyroidism in adults. Eur J Endocrinol 2015;173:G1-G20',
				'Turner J et al. Society for Endocrinology Endocrine Emergency Guidance: emergency management of acute hypocalcaemia in adult patients. Endocr Connect 2016;5:G7-G8 (correct magnesium)'
			]
		},
		{
			id: 'vitamin_d_low_alp_high',
			title: 'Very low vitamin D with raised bone-type ALP',
			severity: 'attention',
			inputs: ['vitamin_d', 'alp', 'ggt'],
			when: 'vitamin_d < 25 AND alp > alp.high AND ggt <= ggt.high',
			windowDays: 90,
			says: 'Vitamin D is very low and alkaline phosphatase is raised while the liver marker GGT is normal, which points to bone as the source. Together this is often seen when bones are short of vitamin D (softening of bone).',
			sources: [
				'Munns CF et al. Global consensus recommendations on prevention and management of nutritional rickets. J Clin Endocrinol Metab 2016;101:394-415 (25OHD < 30 nmol/L deficiency; osteomalacia: low Ca/phosphate, high ALP)',
				'National Osteoporosis Society (Royal Osteoporosis Society). Vitamin D and bone health: a practical clinical guideline for patient management (2013, updated 2020): < 25 nmol/L deficient, 25-50 may be inadequate',
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			id: 'vitamin_d_low_calcium_low',
			title: 'Very low vitamin D with low calcium',
			severity: 'attention',
			inputs: ['vitamin_d', 'calcium', 'albumin'],
			when: 'vitamin_d < 25 AND calcium_corrected < calcium.low',
			windowDays: 90,
			says: 'Vitamin D is very low and calcium is low. Vitamin D is needed to absorb calcium, so these often go together. Doctors usually look at both before high-dose supplements are started.',
			sources: [
				'Munns CF et al. Global consensus recommendations on prevention and management of nutritional rickets. J Clin Endocrinol Metab 2016;101:394-415 (25OHD < 30 nmol/L deficiency; osteomalacia: low Ca/phosphate, high ALP)',
				'National Osteoporosis Society (Royal Osteoporosis Society). Vitamin D and bone health: a practical clinical guideline for patient management (2013, updated 2020): < 25 nmol/L deficient, 25-50 may be inadequate'
			]
		},
		{
			id: 'alp_high_bone_source',
			title: 'ALP raised with normal GGT and ALT',
			severity: 'info',
			inputs: ['alp', 'ggt', 'alt'],
			when: 'alp > alp.high AND ggt <= ggt.high AND alt <= alt.high',
			windowDays: 0,
			says: 'Alkaline phosphatase is raised but the liver markers GGT and ALT are normal, so the ALP is more likely coming from bone (growth, a healing fracture, low vitamin D, or other bone conditions) than from the liver.',
			unless: 'Children and teenagers (growth); pregnancy (placental ALP).',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			id: 'ppi_low_magnesium',
			title: 'Stomach-acid medicine (PPI) with low magnesium',
			severity: 'attention',
			inputs: ['magnesium'],
			when: 'magnesium < magnesium.low',
			windowDays: 0,
			medication: {
				anyOf: ['ppi']
			},
			says: 'A proton pump inhibitor (e.g. omeprazole, pantoprazole) is on the medicine list. Long-term use, usually over a year, is a known cause of low magnesium, which can also lower calcium and potassium. Doctors commonly review whether the PPI is still needed and monitor magnesium in this situation.',
			sources: [
				'US FDA Drug Safety Communication (2011) and MHRA Drug Safety Update (April 2012): hypomagnesaemia with long-term PPI use (usually > 1 year), can cause hypocalcaemia and hypokalaemia; PPI SmPC section 4.4'
			]
		},
		{
			id: 'antiresorptive_low_calcium',
			title: 'Denosumab or zoledronic acid with low calcium',
			severity: 'attention',
			inputs: ['calcium', 'albumin'],
			optionalInputs: ['vitamin_d', 'egfr'],
			when: 'calcium_corrected < calcium.low',
			windowDays: 0,
			medication: {
				anyOf: ['antiresorptive']
			},
			says: 'A bone-strengthening injection or infusion (denosumab/Prolia or zoledronic acid) is on the medicine list and calcium is low. These medicines are known to lower calcium, especially with low vitamin D or reduced kidney function. Calcium is normally checked before each further dose.',
			sources: [
				'Prolia (denosumab) SmPC 4.4: hypocalcaemia must be corrected before starting and calcium monitored, especially with severe CKD; EMA DHPC 2014 on severe symptomatic hypocalcaemia'
			]
		},
		{
			id: 'iron_deficiency_anaemia',
			title: 'Low haemoglobin with low ferritin',
			severity: 'attention',
			inputs: ['hgb', 'ferritin'],
			optionalInputs: ['mcv'],
			when: 'hgb < hgb.low AND ferritin < 30',
			windowDays: 30,
			says: 'Haemoglobin and ferritin (iron stores) are both low, a combination often seen with iron deficiency. In men and in women after the menopause, doctors normally look for the reason, often in the gut.',
			sources: [
				'Snook J et al. British Society of Gastroenterology guidelines for the management of iron deficiency anaemia in adults. Gut 2021;70:2030-51',
				'WHO guideline on use of ferritin concentrations to assess iron status in individuals and populations (2020): < 15 ug/L in apparently healthy individuals aged >= 5; < 70 ug/L adults with infection or inflammation',
				'NICE CKS Anaemia - iron deficiency (ferritin < 30 ug/L confirms iron deficiency; a ferritin up to 100 ug/L does not exclude it with inflammation)'
			]
		},
		{
			id: 'iron_deficiency_without_anaemia',
			title: 'Low ferritin with normal haemoglobin',
			severity: 'info',
			inputs: ['ferritin', 'hgb'],
			when: 'ferritin < 30 AND hgb >= hgb.low',
			windowDays: 30,
			says: 'Iron stores (ferritin) are low but haemoglobin is still normal. This is common, especially with periods, pregnancy or a plant-based diet, and can cause tiredness.',
			sources: [
				'WHO guideline on use of ferritin concentrations to assess iron status in individuals and populations (2020): < 15 ug/L in apparently healthy individuals aged >= 5; < 70 ug/L adults with infection or inflammation',
				'Snook J et al. British Society of Gastroenterology guidelines for the management of iron deficiency anaemia in adults. Gut 2021;70:2030-51'
			]
		},
		{
			id: 'iron_masked_by_inflammation',
			title: 'Ferritin looks normal but inflammation is present',
			severity: 'info',
			inputs: ['crp', 'ferritin'],
			optionalInputs: ['tsat'],
			when: 'crp > crp.high AND ferritin >= 30 AND ferritin < 70',
			windowDays: 0,
			says: 'CRP shows inflammation, which pushes ferritin up. With inflammation, a ferritin below about 70 can still reflect low iron stores. This is relevant when tiredness or anaemia is being looked into.',
			sources: [
				'WHO guideline on use of ferritin concentrations to assess iron status in individuals and populations (2020): < 15 ug/L in apparently healthy individuals aged >= 5; < 70 ug/L adults with infection or inflammation',
				'NICE CKS Anaemia - iron deficiency (ferritin < 30 ug/L confirms iron deficiency; a ferritin up to 100 ug/L does not exclude it with inflammation)'
			]
		},
		{
			id: 'anaemia_of_inflammation',
			title: 'Anaemia with inflammation and normal-to-high ferritin',
			severity: 'info',
			inputs: ['hgb', 'crp', 'ferritin', 'tsat'],
			when: 'hgb < hgb.low AND crp > crp.high AND ferritin >= 100 AND tsat < 20',
			windowDays: 0,
			says: 'Low haemoglobin with raised CRP, normal or high ferritin and low transferrin saturation is the pattern often seen when long-standing inflammation or infection locks iron away (anaemia of inflammation).',
			sources: [
				'Weiss G, Ganz T, Goodnough LT. Anemia of inflammation. Blood 2019;133:40-50',
				'2021 ESC Guidelines for heart failure (McDonagh TA et al., Eur Heart J 2021;42:3599-726): iron deficiency = ferritin < 100 ug/L, or 100-299 with TSAT < 20%'
			]
		},
		{
			id: 'iron_overload_pattern',
			title: 'High transferrin saturation with high ferritin',
			severity: 'attention',
			inputs: ['tsat', 'ferritin'],
			when: '(female == 1 AND tsat > 45 AND ferritin > 200) OR (male == 1 AND tsat > 50 AND ferritin > 300)',
			windowDays: 30,
			unlessMedication: ['iron_supplement'],
			says: 'Transferrin saturation and ferritin are both high. Together this is the pattern used to look for iron overload, including the inherited condition haemochromatosis. A repeat fasting test and a gene test are the usual next steps described in guidelines.',
			unless:
				'Iron tablets or an iron infusion in the past weeks; acute liver inflammation; non-fasting sample.',
			sources: [
				'EASL Clinical Practice Guidelines on haemochromatosis. J Hepatol 2022;77:479-502 (TSAT > 45% + ferritin > 200 women; TSAT > 50% + ferritin > 300 men and postmenopausal women)',
				'Cullis JO et al. Investigation and management of a raised serum ferritin. Br J Haematol 2018;181:331-40 (BSH)'
			]
		},
		{
			id: 'ferritin_very_high',
			title: 'Ferritin above 1000 without inflammation',
			severity: 'attention',
			inputs: ['ferritin', 'crp'],
			when: 'ferritin > 1000 AND crp <= crp.high',
			windowDays: 30,
			unlessMedication: ['iron_supplement'],
			says: 'Ferritin is above 1000 without a raised CRP. At levels this high, doctors usually look at the liver and at iron overload.',
			sources: [
				'Cullis JO et al. Investigation and management of a raised serum ferritin. Br J Haematol 2018;181:331-40 (BSH)',
				'EASL Clinical Practice Guidelines on haemochromatosis. J Hepatol 2022;77:479-502 (TSAT > 45% + ferritin > 200 women; TSAT > 50% + ferritin > 300 men and postmenopausal women)'
			]
		},
		{
			id: 'metabolic_hyperferritinaemia',
			title: 'High ferritin with normal saturation and metabolic signs',
			severity: 'info',
			inputs: ['ferritin', 'tsat'],
			optionalInputs: ['alt', 'ggt', 'triglycerides'],
			when: 'ferritin > ferritin.high AND tsat <= 45 AND (alt > alt.high OR ggt > ggt.high OR triglycerides >= 1.7)',
			windowDays: 90,
			says: 'Ferritin is high, transferrin saturation is normal, and liver enzymes or triglycerides are raised. This mix is most often linked to fatty liver, alcohol or insulin resistance rather than iron overload.',
			sources: [
				'Valenti L et al. Consensus statement on the definition and classification of metabolic hyperferritinaemia. Nat Rev Endocrinol 2023;19:299-310',
				'Cullis JO et al. Investigation and management of a raised serum ferritin. Br J Haematol 2018;181:331-40 (BSH)'
			]
		},
		{
			id: 'b12_low_with_blood_changes',
			title: 'Low B12 with large red cells or anaemia',
			severity: 'attention',
			inputs: ['vitamin_b12'],
			optionalInputs: ['mcv', 'hgb'],
			when: 'vitamin_b12 < 133 AND (mcv > mcv.high OR hgb < hgb.low)',
			windowDays: 30,
			says: 'Vitamin B12 is low and the blood count shows large red cells or anaemia. Together this is often seen with B12 deficiency, where early treatment is described as protecting the nerves.',
			sources: [
				'Devalia V, Hamilton MS, Molloy AM. Guidelines for the diagnosis and treatment of cobalamin and folate disorders (BSH). Br J Haematol 2014;166:496-513 (B12 < 148 pmol/L; folate < 7 nmol/L)',
				'NICE NG239 Vitamin B12 deficiency in over 16s: diagnosis and management (2024): total B12 in the indeterminate zone (about 180-350 ng/L, ~133-258 pmol/L) needs active B12 or MMA',
				'NICE NG239 Vitamin B12 deficiency in over 16s, table 1 (fetched https://www.nice.org.uk/guidance/ng239/chapter/Recommendations): total B12 < 133 pmol/L deficiency likely; 133-258 indeterminate (consider active B12 or MMA); metformin and PPIs listed as risk factors'
			]
		},
		{
			id: 'folate_low_with_blood_changes',
			title: 'Low folate with large red cells or anaemia',
			severity: 'attention',
			inputs: ['folate'],
			optionalInputs: ['mcv', 'hgb'],
			when: 'folate < 7 AND (mcv > mcv.high OR hgb < hgb.low)',
			windowDays: 30,
			says: 'Folate is low and the blood count shows large red cells or anaemia, a combination often seen with folate deficiency. B12 is usually checked too before treatment.',
			sources: [
				'Devalia V, Hamilton MS, Molloy AM. Guidelines for the diagnosis and treatment of cobalamin and folate disorders (BSH). Br J Haematol 2014;166:496-513 (B12 < 148 pmol/L; folate < 7 nmol/L)'
			]
		},
		{
			id: 'b12_borderline_on_metformin_or_ppi',
			title: 'Borderline B12 on metformin or a PPI',
			severity: 'info',
			inputs: ['vitamin_b12'],
			when: 'vitamin_b12 < 258',
			windowDays: 0,
			medication: {
				anyOf: ['metformin', 'ppi']
			},
			says: 'Metformin or a stomach-acid medicine (PPI) is on the medicine list; both are known to lower vitamin B12 over time. B12 here is low or borderline. A follow-up test (active B12 or MMA) or a supplement are the options doctors commonly consider.',
			sources: [
				'MHRA Drug Safety Update June 2022: metformin and reduced vitamin B12 levels - new advice for monitoring patients at risk (EU PRAC/CMDh SmPC update 2022)',
				'PPI SmPCs section 4.4 (omeprazole, pantoprazole, esomeprazole): long-term use may reduce vitamin B12 absorption',
				'NICE NG239 Vitamin B12 deficiency in over 16s: diagnosis and management (2024): total B12 in the indeterminate zone (about 180-350 ng/L, ~133-258 pmol/L) needs active B12 or MMA'
			]
		},
		{
			id: 'macrocytosis_with_high_ggt',
			title: 'Large red cells with raised GGT',
			severity: 'info',
			inputs: ['mcv', 'ggt'],
			optionalInputs: ['vitamin_b12', 'folate'],
			when: 'mcv > mcv.high AND ggt > ggt.high AND (vitamin_b12 >= 148 OR folate >= 7)',
			windowDays: 30,
			says: 'Red cells are larger than usual and GGT is raised while B12/folate are not low. This combination is often seen with regular alcohol intake or liver conditions, and with some medicines (e.g. methotrexate).',
			sources: [
				'Kaferle J, Strzoda CE. Evaluation of macrocytosis. Am Fam Physician 2009;79:203-8',
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			id: 'microcytosis_thalassaemia_pattern',
			title: 'Small red cells with normal iron and a high red-cell count',
			severity: 'info',
			inputs: ['mcv', 'rbc', 'ferritin'],
			when: 'mcv < mcv.low AND ferritin >= 30 AND mentzer_index < 13',
			windowDays: 30,
			says: 'Red cells are small even though iron stores are normal, and there are many of them. This pattern is often seen with thalassaemia trait, a common inherited and usually harmless trait that matters for family planning. A haemoglobin test (electrophoresis) is the usual way it is confirmed.',
			sources: [
				'Mentzer WC. Differentiation of iron deficiency from thalassaemia trait. Lancet 1973;1:882 (MCV/RBC < 13 favours thalassaemia trait)',
				'Ryan K et al. Significant haemoglobinopathies: guidelines for screening and diagnosis (BSH). Br J Haematol 2010;149:35-49'
			]
		},
		{
			id: 'high_haematocrit_and_haemoglobin',
			title: 'Haematocrit and haemoglobin both high',
			severity: 'attention',
			inputs: ['hct', 'hgb'],
			when: 'hgb > hgb.high AND ((male == 1 AND hct > 52) OR (female == 1 AND hct > 48))',
			windowDays: 0,
			unlessMedication: ['testosterone'],
			says: 'Haematocrit and haemoglobin are both high. If this persists, doctors look for a reason (smoking, sleep apnoea, testosterone, dehydration, or a bone-marrow cause).',
			sources: [
				'McMullin MF et al. A guideline for the diagnosis and management of polycythaemia vera (BSH 2018 update) and BSH guideline on investigation of erythrocytosis (2019): investigate persistent Hct > 52% men / > 48% women'
			]
		},
		{
			id: 'testosterone_high_haematocrit',
			title: 'Testosterone therapy with haematocrit above 54%',
			severity: 'attention',
			inputs: ['hct'],
			when: 'hct > 54',
			windowDays: 0,
			medication: {
				anyOf: ['testosterone']
			},
			says: 'Testosterone is on the medicine list, and it is well known to raise the red-cell count. Above 54% guidelines describe pausing or adjusting treatment because thick blood raises clot risk, and prescribers usually act on this promptly.',
			sources: [
				'Bhasin S et al. Testosterone therapy in men with hypogonadism: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab 2018;103:1715-44 (Hct > 54%: stop until it falls; urology referral if PSA > 4 ng/mL or rise > 1.4 ng/mL within 12 months)'
			]
		},
		{
			id: 'pancytopenia',
			title: 'Low red cells, white cells and platelets together',
			severity: 'prompt',
			inputs: ['hgb', 'wbc', 'plt'],
			when: 'hgb < hgb.low AND wbc < wbc.low AND plt < plt.low',
			windowDays: 0,
			says: 'Haemoglobin, white cells and platelets are all low at the same time. Doctors treat this combination as one to review promptly to find out why.',
			unless: 'Known cause already under care (chemotherapy, methotrexate monitoring).',
			sources: [
				'NICE NG12 Suspected cancer: recognition and referral (blood count findings; protein electrophoresis in people >= 60 with hypercalcaemia or leucopenia and a presentation consistent with myeloma)'
			]
		},
		{
			id: 'anaemia_with_reduced_kidney_function',
			title: 'Anaemia with eGFR below 60',
			severity: 'info',
			inputs: ['hgb', 'egfr'],
			when: 'hgb < hgb.low AND egfr < 60',
			windowDays: 90,
			says: 'Haemoglobin is low and kidney function is reduced. Kidneys make the hormone that drives red-cell production, so anaemia becomes more common as kidney function falls. Iron is usually checked as well.',
			sources: [
				'KDIGO 2012 Clinical Practice Guideline for Anemia in CKD. Kidney Int Suppl 2012;2:279-335',
				'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD. Kidney Int 2024;105(4S):S117-S314'
			]
		},
		{
			id: 'infection_pattern',
			title: 'High white cells with CRP above 100',
			severity: 'attention',
			inputs: ['wbc', 'crp'],
			optionalInputs: ['neut_abs'],
			when: 'wbc > wbc.high AND crp > 100',
			windowDays: 0,
			says: 'White cells and CRP are both clearly raised. This combination is often seen with an active bacterial infection or strong inflammation. Doctors usually read it alongside how unwell the person feels.',
			unless: 'Corticosteroids raise white cells without raising CRP; recent surgery or injury.',
			sources: [
				'NICE NG138 Pneumonia (community-acquired): antimicrobial prescribing - CRP < 20 no antibiotic, 20-100 consider delayed, > 100 offer antibiotic'
			]
		},
		{
			id: 'thrombocytosis_unexplained',
			title: 'High platelets without inflammation or low iron',
			severity: 'attention',
			inputs: ['plt', 'crp', 'ferritin'],
			when: 'plt > 450 AND crp <= crp.high AND ferritin >= 30',
			windowDays: 30,
			says: 'Platelets are above 450 with no sign of inflammation or low iron, the two common reasons. If this persists, doctors usually look further.',
			unless: 'After spleen removal; recovery from bleeding or infection.',
			sources: [
				'Harrison CN et al. Guideline for investigation and management of adults and children presenting with a thrombocytosis (BSH). Br J Haematol 2010;149:352-75',
				'NICE NG12 Suspected cancer: recognition and referral (blood count findings; protein electrophoresis in people >= 60 with hypercalcaemia or leucopenia and a presentation consistent with myeloma)'
			]
		},
		{
			id: 'high_globulin_with_crab_signs',
			title: 'High globulin with anaemia, high calcium or reduced kidney function',
			severity: 'attention',
			inputs: ['total_protein', 'albumin'],
			optionalInputs: ['hgb', 'calcium', 'egfr'],
			when: 'globulin > 45 AND (hgb < hgb.low OR calcium_corrected > calcium.high OR egfr < 60)',
			windowDays: 30,
			says: 'Blood globulin (the antibody-protein fraction) is high together with anaemia, high calcium or reduced kidney function. Doctors usually check blood proteins (protein electrophoresis) when this mix appears.',
			sources: [
				'NICE NG35 Myeloma: diagnosis and management (2016, updated 2018) - serum protein electrophoresis and serum free light chains',
				'NICE NG12 Suspected cancer: recognition and referral (blood count findings; protein electrophoresis in people >= 60 with hypercalcaemia or leucopenia and a presentation consistent with myeloma)',
				'Standard clinical chemistry teaching: globulin = total protein - albumin, typical adult range about 20-35 g/L (laboratory dependent)'
			]
		},
		{
			id: 'potassium_high_severe',
			title: 'Potassium 6.0 mmol/L or above',
			severity: 'prompt',
			inputs: ['potassium'],
			optionalInputs: ['plt', 'wbc'],
			when: 'potassium >= 6.0',
			windowDays: 0,
			says: 'Potassium is high enough that doctors treat it as a result to act on quickly, because it can affect heart rhythm. Often it is a sample problem (delay or haemolysis), and a fast repeat test is the usual way this is settled.',
			unless:
				'Lab reports the sample haemolysed or delayed; very high platelets or white cells can falsely raise potassium (pseudohyperkalaemia).',
			sources: [
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			id: 'potassium_high_on_raas',
			title: 'Potassium 5.5 or above on ACE inhibitor, ARB or spironolactone',
			severity: 'attention',
			inputs: ['potassium'],
			when: 'potassium >= 5.5 AND potassium < 6.0',
			windowDays: 0,
			medication: {
				anyOf: ['acei', 'arb', 'arni', 'mra']
			},
			says: 'A medicine that keeps potassium in the body (ACE inhibitor, ARB, sacubitril/valsartan, spironolactone or eplerenone) is on the medicine list. Potassium is mildly high, a known effect that usually leads to a dose or diet review.',
			sources: [
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L',
				'KDIGO 2024 CKD guideline, section 3.10 (hyperkalaemia in CKD; RASi and potassium monitoring)'
			]
		},
		{
			id: 'potassium_high_low_egfr',
			title: 'High potassium with eGFR below 30',
			severity: 'attention',
			inputs: ['potassium', 'egfr'],
			when: 'potassium > potassium.high AND egfr < 30',
			windowDays: 30,
			says: 'Potassium is high and kidney function is considerably reduced. Kidneys remove potassium, so these often go together. This combination is usually followed by the doctor or kidney team.',
			sources: [
				'KDIGO 2024 CKD guideline, section 3.10 (hyperkalaemia in CKD; RASi and potassium monitoring)',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			id: 'potassium_low_on_diuretic',
			title: 'Low potassium on a water tablet',
			severity: 'attention',
			inputs: ['potassium'],
			when: 'potassium < potassium.low',
			windowDays: 0,
			medication: {
				anyOf: ['thiazide', 'loop_diuretic']
			},
			says: 'A water tablet (thiazide or loop diuretic) is on the medicine list, and these are well known to lower potassium. Potassium here is low.',
			sources: [
				'Thiazide/thiazide-like diuretic SmPCs section 4.4/4.8 (hypokalaemia, hyponatraemia, hypercalcaemia, hyperuricaemia, hyperglycaemia)',
				'Loop diuretic SmPCs (furosemide, torasemide) section 4.4/4.8 (hypokalaemia, hyponatraemia, hypocalcaemia, hyperuricaemia)'
			]
		},
		{
			id: 'sodium_low_on_drug',
			title: 'Low sodium on a medicine known to lower it',
			severity: 'attention',
			inputs: ['sodium'],
			when: 'sodium < 130',
			windowDays: 0,
			medication: {
				anyOf: ['thiazide', 'ssri_snri', 'carbamazepine_group']
			},
			says: 'A medicine known to lower sodium (thiazide water tablets, SSRI/SNRI antidepressants, carbamazepine or oxcarbazepine) is on the medicine list, and sodium is clearly low. Doctors give this more priority when it comes with confusion, unsteadiness or nausea.',
			sources: [
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)',
				'Thiazide/thiazide-like diuretic SmPCs section 4.4/4.8 (hypokalaemia, hyponatraemia, hypercalcaemia, hyperuricaemia, hyperglycaemia)',
				'SSRI/SNRI and carbamazepine/oxcarbazepine SmPCs section 4.4 (hyponatraemia / SIADH, especially in older people and with diuretics)'
			]
		},
		{
			id: 'sodium_profound_low',
			title: 'Sodium below 125 mmol/L',
			severity: 'prompt',
			inputs: ['sodium'],
			optionalInputs: ['glucose'],
			when: 'sodium < 125',
			windowDays: 0,
			says: 'Sodium is very low. Doctors regard this level as significant, and confusion, vomiting, drowsiness or a fall alongside it as a sign of a more serious picture.',
			unless: 'Very high glucose lowers measured sodium.',
			sources: [
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			id: 'adrenal_pattern',
			title: 'Low cortisol with low sodium and high potassium',
			severity: 'prompt',
			inputs: ['cortisol', 'sodium', 'potassium'],
			when: 'cortisol < 140 AND sodium < sodium.low AND potassium > potassium.high',
			windowDays: 0,
			unlessMedication: ['corticosteroid'],
			says: 'Low cortisol together with low sodium and high potassium is the pattern often seen when the adrenal glands are not making enough hormone. Doctors regard this pattern as significant, and faintness, vomiting or belly pain alongside it as a sign of a more serious picture.',
			unless:
				'Cortisol taken in the afternoon or evening (it is naturally lower); on steroid medicines (see steroid_low_cortisol).',
			sources: [
				'Bornstein SR et al. Diagnosis and treatment of primary adrenal insufficiency: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab 2016;101:364-89 (morning cortisol < 140 nmol/L suggestive; hyponatraemia ~90%, hyperkalaemia ~50%)'
			]
		},
		{
			id: 'steroid_low_cortisol',
			title: 'Steroid medicine with low cortisol',
			severity: 'info',
			inputs: ['cortisol'],
			when: 'cortisol < cortisol.low',
			windowDays: 0,
			medication: {
				anyOf: ['corticosteroid']
			},
			says: "A steroid medicine (e.g. prednisone, methylprednisolone, dexamethasone, or high-dose inhaled steroids) is on the medicine list. These can switch off the body's own cortisol, so a low result is expected. It is also the reason steroid labels describe tapering under medical advice rather than a sudden stop. It is usually noted at the next routine review.",
			sources: [
				'Beuschlein F et al. ESE/Endocrine Society clinical practice guideline: diagnosis and therapy of glucocorticoid-induced adrenal insufficiency. Eur J Endocrinol 2024;190:G25-G51'
			]
		},
		{
			id: 'urea_creatinine_ratio_high',
			title: 'Urea raised more than creatinine',
			severity: 'info',
			inputs: ['urea', 'creatinine'],
			when: 'urea > urea.high AND urea_creatinine_ratio > 100',
			windowDays: 0,
			says: 'Urea is raised out of proportion to creatinine. This is often seen with not drinking enough, a high-protein diet, steroid medicines or, less often, bleeding in the upper gut (black stools).',
			sources: [
				'Higgins C. Urea and creatinine concentration, the urea:creatinine ratio. acutecaretesting.org 2016; and standard clinical chemistry teaching (Marshall WJ et al., Clinical Chemistry, 9th ed.)'
			]
		},
		{
			id: 'uric_acid_high_on_diuretic',
			title: 'High uric acid on a water tablet',
			severity: 'info',
			inputs: ['uric_acid'],
			when: 'uric_acid > uric_acid.high',
			windowDays: 0,
			medication: {
				anyOf: ['thiazide', 'loop_diuretic']
			},
			says: 'A water tablet (thiazide or loop diuretic) is on the medicine list, and these are known to raise uric acid; a high uric acid can lead to gout. It matters most when there have been painful swollen joints.',
			sources: [
				'Thiazide/thiazide-like diuretic SmPCs section 4.4/4.8 (hypokalaemia, hyponatraemia, hypercalcaemia, hyperuricaemia, hyperglycaemia)',
				'Loop diuretic SmPCs (furosemide, torasemide) section 4.4/4.8 (hypokalaemia, hyponatraemia, hypocalcaemia, hyperuricaemia)',
				'Richette P et al. 2016 updated EULAR evidence-based recommendations for the management of gout. Ann Rheum Dis 2017;76:29-42 (diuretics raise urate)'
			]
		},
		{
			id: 'metformin_low_egfr',
			title: 'Metformin with eGFR below 30',
			severity: 'attention',
			inputs: ['egfr'],
			when: 'egfr < 30',
			windowDays: 30,
			medication: {
				anyOf: ['metformin']
			},
			says: 'Metformin is on the medicine list and kidney function (eGFR) is below 30. Metformin labels list this level as one where it is not used, and the dose is reviewed between 30 and 45. Changes to diabetes medicines are normally made by the prescriber.',
			sources: [
				'Metformin SmPC (EU harmonised after EMA 2016 referral): contraindicated at eGFR < 30; review dose at 30-45'
			]
		},
		{
			id: 'nsaid_with_raas_kidney',
			title: 'Anti-inflammatory painkiller with blood-pressure medicine and kidney changes',
			severity: 'attention',
			inputs: ['creatinine'],
			optionalInputs: ['potassium'],
			when: 'creatinine > creatinine.high OR potassium > potassium.high',
			windowDays: 0,
			medication: {
				allOf: ['nsaid'],
				anyOf: ['acei', 'arb', 'arni']
			},
			says: 'An anti-inflammatory painkiller (ibuprofen, diclofenac, naproxen and similar) is on the medicine list together with an ACE inhibitor or ARB. This combination, especially with a water tablet, is known to strain the kidneys and raise potassium, and creatinine or potassium is high here. A different painkiller is the option doctors and pharmacists commonly consider.',
			sources: [
				'NICE NG203 Chronic kidney disease: assessment and management (2021) - NSAIDs and RAS inhibitors, monitoring',
				'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD. Kidney Int 2024;105(4S):S117-S314'
			]
		},
		{
			id: 'ntprobnp_high_normal_kidneys',
			title: 'NT-proBNP raised with normal kidney function',
			severity: 'attention',
			inputs: ['nt_probnp', 'egfr'],
			when: 'nt_probnp > nt_probnp.high AND nt_probnp <= 2000 AND egfr >= 60',
			windowDays: 90,
			says: 'NT-proBNP, a marker released when the heart is under strain, is raised while kidney function is normal (so the kidneys are not the explanation). Depending on symptoms, doctors often arrange a heart scan (echocardiogram); UK guidance does so within 6 weeks when the level is 400-2000 ng/L.',
			unless:
				'Atrial fibrillation and lung conditions also raise it; with eGFR < 60 it rises from kidney function alone and is harder to read.',
			sources: [
				'NICE NG106 Chronic heart failure in adults (2018): NT-proBNP > 2000 ng/L specialist assessment within 2 weeks; 400-2000 within 6 weeks; renal dysfunction raises NT-proBNP, obesity lowers it',
				'2021 ESC Heart Failure Guidelines: NT-proBNP < 125 ng/L makes chronic heart failure unlikely'
			]
		},
		{
			id: 'ntprobnp_very_high',
			title: 'NT-proBNP above 2000 ng/L',
			severity: 'prompt',
			inputs: ['nt_probnp'],
			optionalInputs: ['egfr'],
			when: 'nt_probnp > 2000',
			windowDays: 0,
			says: 'NT-proBNP is very high. UK guidance describes a specialist assessment within 2 weeks at this level. Breathlessness or swollen legs are the symptoms most often linked with it.',
			sources: [
				'NICE NG106 Chronic heart failure in adults (2018): NT-proBNP > 2000 ng/L specialist assessment within 2 weeks; 400-2000 within 6 weeks; renal dysfunction raises NT-proBNP, obesity lowers it'
			]
		},
		{
			id: 'liver_hepatocellular',
			title: 'ALT more than 3 times the limit, hepatocellular pattern',
			severity: 'attention',
			inputs: ['alt', 'alp'],
			when: 'alt > 3 * alt.high AND r_factor >= 5',
			windowDays: 0,
			says: 'ALT is more than three times the upper limit and the pattern points to the liver cells themselves (for example viruses, fatty liver, alcohol or medicines). Doctors usually look for the cause at this level.',
			sources: [
				'Kwo PY, Cohen SM, Lim JK. ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries. Am J Gastroenterol 2017;112:18-35 (R ratio >5 hepatocellular, <2 cholestatic; borderline <2x, mild 2-5x, moderate 5-15x, severe >15x ULN)',
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			id: 'liver_marked_rise',
			title: 'ALT or AST more than 15 times the limit',
			severity: 'prompt',
			optionalInputs: ['alt', 'ast'],
			when: 'alt > 15 * alt.high OR ast > 15 * ast.high',
			windowDays: 0,
			says: 'Liver enzymes are very high. Doctors regard this level as significant, and yellow skin or eyes, confusion or bleeding alongside it as a sign of a more serious picture.',
			unless: 'Very hard exercise or muscle injury raises AST (CK shows this).',
			sources: [
				'Kwo PY, Cohen SM, Lim JK. ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries. Am J Gastroenterol 2017;112:18-35 (R ratio >5 hepatocellular, <2 cholestatic; borderline <2x, mild 2-5x, moderate 5-15x, severe >15x ULN)',
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			],
			inputs: []
		},
		{
			id: 'liver_cholestatic',
			title: 'ALP and GGT raised, cholestatic pattern',
			severity: 'attention',
			inputs: ['alp', 'ggt', 'alt'],
			when: 'alp > alp.high AND ggt > ggt.high AND r_factor <= 2',
			windowDays: 0,
			says: 'ALP and GGT are raised together and the pattern points to the bile ducts (bile flow) rather than the liver cells. Doctors usually arrange an ultrasound.',
			sources: [
				'Kwo PY, Cohen SM, Lim JK. ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries. Am J Gastroenterol 2017;112:18-35 (R ratio >5 hepatocellular, <2 cholestatic; borderline <2x, mild 2-5x, moderate 5-15x, severe >15x ULN)',
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			id: 'ast_alt_ratio_high',
			title: 'AST more than twice ALT',
			severity: 'attention',
			inputs: ['ast', 'alt'],
			optionalInputs: ['ck'],
			when: 'ast > ast.high AND ast_alt_ratio > 2',
			windowDays: 0,
			says: 'AST is raised and more than twice ALT. This ratio is often seen with alcohol-related liver injury, and also with muscle injury.',
			unless: 'CK raised (muscle source, see muscle_source_ast).',
			sources: [
				'Kwo PY, Cohen SM, Lim JK. ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries. Am J Gastroenterol 2017;112:18-35 (R ratio >5 hepatocellular, <2 cholestatic; borderline <2x, mild 2-5x, moderate 5-15x, severe >15x ULN)',
				'Crabb DW et al. Diagnosis and treatment of alcohol-associated liver diseases: 2019 practice guidance from the AASLD. Hepatology 2020;71:306-33'
			]
		},
		{
			id: 'fib4_high',
			title: 'FIB-4 above 2.67',
			severity: 'attention',
			inputs: ['ast', 'alt', 'plt'],
			when: 'fib4 > 2.67 AND age >= 35',
			windowDays: 30,
			says: 'The FIB-4 score, calculated from AST, ALT, platelets and age, is in the range where scarring of the liver is more likely. Guidelines describe a liver stiffness scan or specialist review as the usual next step.',
			unless: 'Acute hepatitis; low platelets from another cause.',
			sources: [
				'EASL Clinical Practice Guidelines on non-invasive tests for evaluation of liver disease severity and prognosis - 2021 update. J Hepatol 2021;75:659-89 (FIB-4 <1.3 low, >2.67 high; <2.0 low if age >= 65)',
				'EASL-EASD-EASO Clinical Practice Guidelines on MASLD. J Hepatol 2024;81:492-542',
				'Sterling RK et al. Development of a simple noninvasive index to predict significant fibrosis (FIB-4). Hepatology 2006;43:1317-25'
			]
		},
		{
			id: 'fib4_intermediate',
			title: 'FIB-4 in the indeterminate range',
			severity: 'info',
			inputs: ['ast', 'alt', 'plt'],
			when: '(age >= 35 AND age < 65 AND fib4 >= 1.3 AND fib4 <= 2.67) OR (age >= 65 AND fib4 >= 2.0 AND fib4 <= 2.67)',
			windowDays: 30,
			says: 'The FIB-4 liver score is in a grey zone that cannot rule liver scarring in or out. Guidelines describe a second test (liver stiffness scan or ELF blood test) as the usual next step, particularly with diabetes, overweight or regular alcohol.',
			sources: [
				'EASL Clinical Practice Guidelines on non-invasive tests for evaluation of liver disease severity and prognosis - 2021 update. J Hepatol 2021;75:659-89 (FIB-4 <1.3 low, >2.67 high; <2.0 low if age >= 65)',
				'EASL-EASD-EASO Clinical Practice Guidelines on MASLD. J Hepatol 2024;81:492-542'
			]
		},
		{
			id: 'isolated_ggt',
			title: 'GGT raised on its own',
			severity: 'info',
			inputs: ['ggt', 'alt', 'alp', 'bilirubin'],
			when: 'ggt > ggt.high AND alt <= alt.high AND alp <= alp.high AND bilirubin <= bilirubin.high',
			windowDays: 0,
			says: 'Only GGT is raised. On its own this is most often linked to alcohol, being overweight or fatty liver, or medicines such as some epilepsy drugs.',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			id: 'gilbert_pattern',
			title: 'Raised bilirubin, mostly unconjugated, with otherwise normal tests',
			severity: 'info',
			inputs: ['bilirubin', 'bilirubin_direct', 'alt', 'alp', 'hgb'],
			optionalInputs: ['ldh'],
			when: 'bilirubin > bilirubin.high AND bilirubin < 100 AND bilirubin_direct_fraction < 0.2 AND alt <= alt.high AND alp <= alp.high AND hgb >= hgb.low',
			windowDays: 0,
			says: "Bilirubin is mildly raised, almost all of it the 'unconjugated' kind, while liver enzymes and haemoglobin are normal. This pattern is very often due to Gilbert's syndrome, a common harmless inherited trait that shows up more when fasting or ill. It is commonly noted once in the medical record so that later results are read with it in mind.",
			unless: 'LDH raised (possible red-cell breakdown, see haemolysis_pattern).',
			sources: [
				'Fretzayas A et al. Gilbert syndrome. Eur J Pediatr 2012;171:11-5; BSG 2018 abnormal liver blood tests guideline (isolated unconjugated hyperbilirubinaemia with normal liver enzymes and blood count)',
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			id: 'conjugated_bilirubin_high',
			title: 'Raised conjugated (direct) bilirubin',
			severity: 'attention',
			inputs: ['bilirubin', 'bilirubin_direct'],
			when: 'bilirubin > bilirubin.high AND bilirubin_direct > bilirubin_direct.high AND bilirubin_direct_fraction > 0.5',
			windowDays: 0,
			says: "Bilirubin is raised and most of it is the 'conjugated' kind, which points to the liver or bile ducts. Doctors give it more priority with yellow eyes, dark urine or pale stools.",
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			id: 'haemolysis_pattern',
			title: 'Anaemia with unconjugated bilirubin and high LDH',
			severity: 'attention',
			inputs: ['hgb', 'bilirubin', 'bilirubin_direct', 'ldh'],
			when: 'hgb < hgb.low AND bilirubin > bilirubin.high AND bilirubin_direct_fraction < 0.2 AND ldh > ldh.high',
			windowDays: 0,
			says: 'Low haemoglobin with raised unconjugated bilirubin and high LDH is the pattern often seen when red cells break down faster than normal (haemolysis). Doctors usually add reticulocyte and haptoglobin tests, and look at this pattern promptly.',
			sources: [
				'Hill QA et al. The diagnosis and management of primary autoimmune haemolytic anaemia (BSH). Br J Haematol 2017;176:395-411 (haemolysis markers: raised unconjugated bilirubin, LDH, reticulocytes; low haptoglobin)'
			]
		},
		{
			id: 'liver_synthetic_function',
			title: 'Low albumin, raised INR and raised bilirubin',
			severity: 'prompt',
			inputs: ['albumin', 'inr', 'bilirubin'],
			when: 'albumin < albumin.low AND inr > 1.5 AND bilirubin > bilirubin.high',
			windowDays: 30,
			unlessMedication: ['vka', 'doac'],
			says: 'Albumin is low, clotting time (INR) is prolonged and bilirubin is raised. These all depend on the liver, so together they can reflect a liver that is struggling. Doctors treat this combination as one to assess promptly.',
			unless: 'Taking warfarin or another anticoagulant (INR is raised on purpose).',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			id: 'muscle_source_ast',
			title: 'Raised AST with very high CK',
			severity: 'info',
			inputs: ['ast', 'ck'],
			when: 'ast > ast.high AND ck > 5 * ck.high',
			windowDays: 0,
			says: "AST (and sometimes ALT) is raised while CK, a muscle enzyme, is very high. These 'liver' enzymes also come from muscle, so hard exercise or a muscle injury is the likelier source. This is useful context whenever the liver results are interpreted.",
			sources: [
				'Kwo PY, Cohen SM, Lim JK. ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries. Am J Gastroenterol 2017;112:18-35 (R ratio >5 hepatocellular, <2 cholestatic; borderline <2x, mild 2-5x, moderate 5-15x, severe >15x ULN)',
				'Stroes ES et al. Statin-associated muscle symptoms: impact on statin therapy - EAS Consensus Panel Statement. Eur Heart J 2015;36:1012-22 (CK < 4x, 4-10x, > 10x ULN)'
			]
		},
		{
			id: 'statin_ck_high',
			title: 'Statin with CK more than 4 times the limit',
			severity: 'attention',
			inputs: ['ck'],
			when: 'ck > 4 * ck.high AND ck <= 10 * ck.high',
			windowDays: 0,
			medication: {
				anyOf: ['statin']
			},
			says: 'A statin is on the medicine list and CK, a muscle enzyme, is more than four times the upper limit. Statins occasionally affect muscles, and this matters more with muscle pain or weakness. Statin changes are normally made with the prescriber rather than by stopping alone.',
			unless: 'Hard exercise in the 2-3 days before the test.',
			sources: [
				'Stroes ES et al. Statin-associated muscle symptoms: impact on statin therapy - EAS Consensus Panel Statement. Eur Heart J 2015;36:1012-22 (CK < 4x, 4-10x, > 10x ULN)',
				'Statin SmPCs section 4.4 (atorvastatin, rosuvastatin, simvastatin): discontinue if CK > 5x ULN or persistent transaminases > 3x ULN'
			]
		},
		{
			id: 'statin_ck_very_high',
			title: 'Statin with CK more than 10 times the limit',
			severity: 'prompt',
			inputs: ['ck'],
			when: 'ck > 10 * ck.high',
			windowDays: 0,
			medication: {
				anyOf: ['statin']
			},
			says: 'A statin is on the medicine list and CK is more than ten times the upper limit. Doctors regard this level as significant, and muscle pain, weakness or dark urine alongside it as a sign of a more serious picture.',
			sources: [
				'Stroes ES et al. Statin-associated muscle symptoms: impact on statin therapy - EAS Consensus Panel Statement. Eur Heart J 2015;36:1012-22 (CK < 4x, 4-10x, > 10x ULN)',
				'Statin SmPCs section 4.4 (atorvastatin, rosuvastatin, simvastatin): discontinue if CK > 5x ULN or persistent transaminases > 3x ULN'
			]
		},
		{
			id: 'statin_alt_high',
			title: 'Statin with ALT more than 3 times the limit',
			severity: 'attention',
			inputs: ['alt'],
			when: 'alt > 3 * alt.high',
			windowDays: 0,
			medication: {
				anyOf: ['statin']
			},
			says: 'A statin is on the medicine list and ALT is more than three times the upper limit. Statin labels describe a review at this level, although statins are rarely the only cause.',
			sources: [
				'Statin SmPCs section 4.4 (atorvastatin, rosuvastatin, simvastatin): discontinue if CK > 5x ULN or persistent transaminases > 3x ULN',
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			]
		},
		{
			id: 'methotrexate_monitoring',
			title: 'Methotrexate with results outside monitoring limits',
			severity: 'attention',
			optionalInputs: ['alt', 'ast', 'neut_abs', 'plt', 'wbc'],
			when: 'alt > 100 OR ast > 100 OR neut_abs < 1.6 OR plt < 140 OR wbc < 3.5',
			windowDays: 0,
			medication: {
				anyOf: ['methotrexate']
			},
			says: 'Methotrexate is on the medicine list and a result is outside the limits used for methotrexate monitoring (liver enzymes, white cells or platelets). Guidelines describe the prescriber reviewing such results before the next dose.',
			sources: [
				'Ledingham J et al. BSR and BHPR guideline for the prescription and monitoring of non-biologic DMARDs. Rheumatology 2017;56:865-8 (withhold/discuss if ALT/AST > 100 U/L, neutrophils < 1.6, platelets < 140, creatinine rise > 30% over 12 months)'
			],
			inputs: []
		},
		{
			id: 'masld_pattern',
			title: 'Raised ALT with a cardiometabolic risk factor',
			severity: 'info',
			inputs: ['alt'],
			optionalInputs: ['triglycerides', 'glucose', 'hba1c', 'hdl'],
			when: 'alt > alt.high AND (triglycerides >= 1.7 OR glucose >= 5.6 OR hba1c >= 39 OR (male == 1 AND hdl < 1.0) OR (female == 1 AND hdl < 1.3))',
			windowDays: 90,
			says: 'ALT is raised together with high triglycerides, low HDL or higher blood sugar. This combination is often seen with fatty liver linked to metabolism (MASLD). Doctors commonly calculate a liver scarring score next.',
			sources: ['EASL-EASD-EASO Clinical Practice Guidelines on MASLD. J Hepatol 2024;81:492-542']
		},
		{
			id: 'pancreas_enzymes_high',
			title: 'Lipase or amylase more than 3 times the limit',
			severity: 'prompt',
			optionalInputs: ['lipase', 'amylase', 'triglycerides'],
			when: 'lipase > 3 * lipase.high OR amylase > 3 * amylase.high',
			windowDays: 0,
			says: 'Pancreas enzymes are more than three times the upper limit. Together with upper belly pain this is the usual laboratory sign of pancreatitis; without pain it is still a level doctors look into.',
			sources: [
				'Banks PA et al. Classification of acute pancreatitis - 2012: revision of the Atlanta classification. Gut 2013;62:102-11 (lipase/amylase > 3x ULN)'
			],
			inputs: []
		},
		{
			id: 'glucose_and_hba1c_both_diabetic',
			title: 'Fasting glucose and HbA1c both in the diabetes range',
			severity: 'attention',
			inputs: ['glucose', 'hba1c'],
			when: 'glucose >= 7.0 AND hba1c >= 48',
			windowDays: 0,
			says: "Fasting glucose and HbA1c from the same blood draw are both above the levels guidelines use for diabetes. A doctor's visit to talk it through is the usual next step after results like these.",
			unless: 'Glucose not fasting (a non-fasting value needs >= 11.1); acute illness or steroids.',
			sources: [
				'American Diabetes Association. Standards of Care in Diabetes-2026, Section 2 Diagnosis and Classification (Diabetes Care 2026;49 Suppl 1; doi 10.2337/dc26-S002): diabetes A1C >= 48 mmol/mol or FPG >= 7.0; prediabetes A1C 39-47 or FPG 5.6-6.9; two abnormal results from different tests at the same time, or the same test on two occasions'
			]
		},
		{
			id: 'prediabetes_both',
			title: 'Glucose and HbA1c both in the prediabetes range',
			severity: 'attention',
			inputs: ['glucose', 'hba1c'],
			when: 'glucose >= 5.6 AND glucose < 7.0 AND hba1c >= 39 AND hba1c < 48',
			windowDays: 30,
			says: 'Fasting glucose and HbA1c are both raised but below the diabetes range, a picture often called prediabetes. At this stage lifestyle changes work well.',
			unless: 'Glucose not fasting.',
			sources: [
				'American Diabetes Association. Standards of Care in Diabetes-2026, Section 2 Diagnosis and Classification (Diabetes Care 2026;49 Suppl 1; doi 10.2337/dc26-S002): diabetes A1C >= 48 mmol/mol or FPG >= 7.0; prediabetes A1C 39-47 or FPG 5.6-6.9; two abnormal results from different tests at the same time, or the same test on two occasions',
				'NICE PH38 Type 2 diabetes: prevention in people at high risk (HbA1c 42-47 mmol/mol or FPG 6.1-6.9 mmol/L = high risk)'
			]
		},
		{
			id: 'glycaemic_discordance',
			title: 'HbA1c and glucose disagree',
			severity: 'info',
			inputs: ['glucose', 'hba1c'],
			optionalInputs: ['hgb', 'ferritin', 'egfr'],
			when: '(hba1c >= 48 AND glucose < 5.6) OR (hba1c < 39 AND glucose >= 7.0)',
			windowDays: 0,
			says: 'HbA1c and glucose point in different directions. HbA1c depends on how long red cells live, so anaemia, low iron, recent blood loss, kidney disease, pregnancy or haemoglobin variants can make it misleading. Which result is more reliable depends on these factors.',
			sources: [
				'American Diabetes Association. Standards of Care in Diabetes-2026, Section 2 Diagnosis and Classification (Diabetes Care 2026;49 Suppl 1; doi 10.2337/dc26-S002): diabetes A1C >= 48 mmol/mol or FPG >= 7.0; prediabetes A1C 39-47 or FPG 5.6-6.9; two abnormal results from different tests at the same time, or the same test on two occasions',
				'English E et al. The effect of anaemia and abnormalities of erythrocyte indices on HbA1c analysis: a systematic review. Diabetologia 2015;58:1409-21'
			]
		},
		{
			id: 'steroid_high_glucose',
			title: 'Steroid medicine with high glucose',
			severity: 'attention',
			inputs: ['glucose'],
			optionalInputs: ['hba1c'],
			when: 'glucose >= 11.1 OR hba1c >= 48',
			windowDays: 0,
			medication: {
				anyOf: ['corticosteroid']
			},
			says: 'A steroid medicine (e.g. prednisone, dexamethasone) is on the medicine list, and these commonly raise blood sugar. Glucose or HbA1c here is high. Doctors give it more priority with strong thirst or passing a lot of urine.',
			sources: [
				'JBDS-IP. Management of hyperglycaemia and steroid (glucocorticoid) therapy (2023 update)'
			]
		},
		{
			id: 'hypoglycaemia_on_treatment',
			title: 'Low glucose on insulin or a sulfonylurea',
			severity: 'prompt',
			inputs: ['glucose'],
			when: 'glucose < 3.0',
			windowDays: 0,
			medication: {
				anyOf: ['insulin_secretagogue']
			},
			says: 'Insulin or a sulfonylurea (e.g. gliclazide, glimepiride) is on the medicine list and glucose was below 3.0. Glucose this low counts as significant hypoglycaemia. Diabetes teams usually review doses after a result like this.',
			unless: 'Sample left unprocessed for hours (glucose falls in the tube).',
			sources: [
				'ADA Standards of Care 2026, Section 6 Glycemic Goals and Hypoglycemia (level 1 < 3.9 mmol/L, level 2 < 3.0 mmol/L)'
			]
		},
		{
			id: 'metabolic_syndrome_labs',
			title: 'High triglycerides, low HDL and raised fasting glucose',
			severity: 'info',
			inputs: ['triglycerides', 'hdl', 'glucose'],
			when: 'triglycerides >= 1.7 AND glucose >= 5.6 AND ((male == 1 AND hdl < 1.0) OR (female == 1 AND hdl < 1.3))',
			windowDays: 30,
			says: "High triglycerides, low HDL and raised fasting glucose are three of the five features of 'metabolic syndrome' (waist size and blood pressure are the others). Together they raise heart and diabetes risk.",
			sources: [
				'Alberti KGMM et al. Harmonizing the metabolic syndrome. Circulation 2009;120:1640-5 (TG >= 1.7; HDL < 1.0 men / < 1.3 women; fasting glucose >= 5.6 mmol/L)'
			]
		},
		{
			id: 'triglycerides_very_high',
			title: 'Triglycerides above 20 mmol/L',
			severity: 'prompt',
			inputs: ['triglycerides'],
			when: 'triglycerides > 20',
			windowDays: 0,
			says: 'Triglycerides are extremely high, which raises the risk of pancreatitis. UK guidance describes urgent specialist referral at this level (unless due to alcohol or uncontrolled diabetes).',
			sources: [
				'NICE CG181 (2014) / NG238 (2023) lipid modification: TG > 20 mmol/L (not due to alcohol or poor glucose control) refer urgently; TG 10-20 repeat fasting in 5-14 days and refer if still > 10',
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			]
		},
		{
			id: 'triglycerides_high_10',
			title: 'Triglycerides 10-20 mmol/L',
			severity: 'attention',
			inputs: ['triglycerides'],
			when: 'triglycerides > 10 AND triglycerides <= 20',
			windowDays: 0,
			says: 'Triglycerides are above 10, the level linked to a higher risk of pancreatitis. UK guidance describes a repeat fasting test after 5 days to 2 weeks.',
			unless: 'Not fasting (a fasting repeat is still the usual step).',
			sources: [
				'NICE CG181 (2014) / NG238 (2023) lipid modification: TG > 20 mmol/L (not due to alcohol or poor glucose control) refer urgently; TG 10-20 repeat fasting in 5-14 days and refer if still > 10',
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			]
		},
		{
			id: 'ldl_very_high_fh',
			title: 'LDL 4.9 or higher, total cholesterol above 9 or non-HDL above 7.5',
			severity: 'attention',
			optionalInputs: ['ldl', 'cholesterol', 'hdl', 'triglycerides', 'non_hdl'],
			when: 'ldl >= 4.9 OR ldl_sampson >= 4.9 OR cholesterol > 9.0 OR non_hdl > 7.5 OR non_hdl_calc > 7.5',
			windowDays: 0,
			says: 'LDL, non-HDL or total cholesterol is high enough that guidelines describe a specialist look and consideration of inherited high cholesterol (familial hypercholesterolaemia), especially if relatives had heart problems young. Because it can be inherited, guidelines also describe testing family members.',
			unless:
				'Untreated hypothyroidism, nephrotic syndrome or cholestasis can raise LDL (see ldl_high_tsh_high).',
			sources: [
				'NICE CG71 Familial hypercholesterolaemia (updated 2019): consider FH with total cholesterol > 7.5 mmol/L and family history of premature CHD; ESC/EAS 2019: untreated LDL >= 4.9 mmol/L suggests FH',
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			],
			inputs: []
		},
		{
			id: 'ldl_high_tsh_high',
			title: 'High LDL with high TSH',
			severity: 'info',
			inputs: ['tsh'],
			optionalInputs: ['ldl', 'cholesterol'],
			when: 'tsh > tsh.high AND (ldl > ldl.high OR cholesterol > cholesterol.high)',
			windowDays: 90,
			says: 'LDL cholesterol and TSH are both raised. An underactive thyroid is a well-known cause of higher cholesterol, and guidelines describe checking the thyroid before or alongside cholesterol treatment.',
			sources: [
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			]
		},
		{
			id: 'vka_inr_high',
			title: 'Warfarin-type anticoagulant with INR above 5',
			severity: 'prompt',
			inputs: ['inr'],
			when: 'inr > 5',
			windowDays: 0,
			medication: {
				anyOf: ['vka']
			},
			says: 'Warfarin (or acenocoumarol/phenprocoumon) is on the medicine list and INR is above 5, which raises bleeding risk. Anticoagulation services usually review the dose the same day at this level, and any bleeding alongside it is regarded as a more serious picture.',
			sources: [
				'Keeling D et al. Guidelines on oral anticoagulation with warfarin - fourth edition (BSH). Br J Haematol 2011;154:311-24 (INR >= 5 without bleeding: withhold 1-2 doses; target usually 2.5, range 2-3)'
			]
		},
		{
			id: 'inr_high_no_anticoagulant',
			title: 'INR raised without an anticoagulant',
			severity: 'attention',
			inputs: ['inr'],
			optionalInputs: ['albumin', 'bilirubin'],
			when: 'inr > 1.5',
			windowDays: 0,
			unlessMedication: ['vka', 'doac'],
			says: 'Clotting time (INR) is prolonged and no anticoagulant is recorded. This can come from the liver, low vitamin K (diet, antibiotics, poor absorption) or a sample issue.',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			id: 'psa_on_5ari',
			title: 'PSA on finasteride or dutasteride',
			severity: 'attention',
			inputs: ['psa'],
			when: 'psa > 0.5 * psa.high',
			windowDays: 0,
			medication: {
				anyOf: ['five_ari']
			},
			says: 'Finasteride or dutasteride is on the medicine list, and these roughly halve PSA after 6 months. Doubled for comparison, this PSA is above the usual range for the age.',
			unless: 'Started less than 6 months ago (PSA still falling).',
			sources: [
				'Proscar (finasteride) and Avodart (dutasteride) SmPC section 4.4: PSA falls ~50% within 6 months; double the value for comparison with normal ranges; any confirmed rise from the lowest value warrants evaluation'
			]
		},
		{
			id: 'testosterone_psa_high',
			title: 'Testosterone therapy with PSA above 4',
			severity: 'attention',
			inputs: ['psa'],
			when: 'psa > 4',
			windowDays: 0,
			medication: {
				anyOf: ['testosterone']
			},
			says: 'Testosterone is on the medicine list, and PSA is above 4. Guidelines for men on testosterone describe a urology opinion at this level.',
			sources: [
				'Bhasin S et al. Testosterone therapy in men with hypogonadism: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab 2018;103:1715-44 (Hct > 54%: stop until it falls; urology referral if PSA > 4 ng/mL or rise > 1.4 ng/mL within 12 months)'
			]
		},
		{
			id: 'calcium_corrected_low_severe',
			title: 'Adjusted calcium below 1.9 mmol/L',
			severity: 'prompt',
			inputs: ['calcium', 'albumin'],
			when: 'calcium_corrected < 1.9',
			windowDays: 0,
			says: 'Calcium (adjusted for albumin) is very low. Doctors regard this level as significant, and tingling around the mouth or in the fingers, muscle cramps or spasms alongside it as a sign of a more serious picture.',
			unless:
				'Very low albumin makes the adjusted value unreliable; a repeat or an ionised calcium settles it.',
			sources: [
				'Turner J et al. Society for Endocrinology Endocrine Emergency Guidance: acute hypocalcaemia. Endocr Connect 2016;5:G7-G8 (fetched, PMC5314808): symptoms typically below ~1.9 mmol/L; severe < 1.9 or symptomatic; thyroidectomy is the commonest cause of acute hypocalcaemia; check magnesium (PPI-associated hypomagnesaemia)'
			]
		}
	],
	medications: [
		{
			generic: 'levothyroxine',
			classes: ['thyroid_hormone'],
			names: [
				'levothyroxine',
				'levothyroxin',
				'L-Thyroxin',
				'lewotyroksyna',
				'levotiroxina',
				'Euthyrox',
				'Letrox',
				'Syntroxine',
				'Eltroxin',
				'L-Thyroxin Henning',
				'L-Thyrox HEXAL',
				'Berlthyrox',
				'Eferox',
				'L-Thyroxin beta',
				'Tirosint',
				'Thevier',
				'Jodthyrox',
				'Thyronajod',
				'L-Thyrox Jod HEXAL',
				'Novothyral',
				'Prothyrid',
				'Euthyrox N',
				'Eutirox',
				'Dexnon'
			],
			affects: [
				{
					analyte: 'tsh',
					how: 'Lowers TSH (intended). TSH < 0.1 is often seen with a dose above need, high TSH with a dose below need or poor absorption. Guidelines describe re-testing 6-8 weeks after a dose change.'
				},
				{
					analyte: 'ft4',
					how: 'FT4 often upper-normal or slightly high on replacement, especially if taken shortly before the blood draw.'
				},
				{
					analyte: 'calcium',
					how: 'No direct effect. After thyroidectomy, low calcium can reflect parathyroid damage. Over-replacement increases bone turnover.'
				}
			],
			sources: [
				'Jonklaas J et al. Guidelines for the treatment of hypothyroidism (American Thyroid Association). Thyroid 2014;24:1670-751',
				'Levothyroxine SmPC section 4.5 (Euthyrox / L-Thyroxin Henning / Letrox): calcium, iron, aluminium/magnesium antacids, PPIs, sevelamer, colestyramine, orlistat reduce absorption; oestrogens raise requirement',
				'Levothyroxine labelling (Euthyrox US label section 7: take >= 4 h apart from calcium carbonate, ferrous sulfate and other binders; EU levothyroxine SmPC section 4.5 and CMDh PSUSA 2022 on PPIs)'
			]
		},
		{
			generic: 'thiamazole (methimazole)',
			classes: ['antithyroid'],
			names: [
				'thiamazole (methimazole)',
				'thiamazol',
				'tiamazol',
				'Thyrozol',
				'Thiamazol Henning',
				'Methizol',
				'Favistan',
				'Metizol',
				'Tirodril'
			],
			affects: [
				{
					analyte: 'neut_abs',
					how: 'Rare agranulocytosis (usually first 3 months). Guidelines and labels describe neutrophils < 1.0 as a reason for prompt review, and fever or sore throat as a reason for urgent review.'
				},
				{
					analyte: 'alt',
					how: 'Cholestatic liver injury is possible.'
				},
				{
					analyte: 'tsh',
					how: 'Raises TSH as thyroid hormone falls; TSH can stay suppressed for months after FT4 normalises.'
				}
			],
			sources: [
				'Ross DS et al. 2016 ATA Guidelines for diagnosis and management of hyperthyroidism and other causes of thyrotoxicosis. Thyroid 2016;26:1343-421',
				'Thyrozol SmPC section 4.4/4.8'
			]
		},
		{
			generic: 'carbimazole',
			classes: ['antithyroid'],
			names: ['carbimazole', 'karbimazol', 'Carbimazol', 'Carbimazol Henning'],
			affects: [
				{
					analyte: 'neut_abs',
					how: 'As thiamazole (it is converted to thiamazole).'
				}
			],
			sources: [
				'Ross DS et al. 2016 ATA Guidelines for diagnosis and management of hyperthyroidism and other causes of thyrotoxicosis. Thyroid 2016;26:1343-421'
			]
		},
		{
			generic: 'propylthiouracil',
			classes: ['antithyroid'],
			names: ['propylthiouracil', 'propylotiouracyl', 'propiltiouracilo', 'Propycil'],
			affects: [
				{
					analyte: 'neut_abs',
					how: 'Agranulocytosis as with thiamazole.'
				},
				{
					analyte: 'alt',
					how: 'Severe hepatocellular liver injury is possible.'
				}
			],
			sources: [
				'Ross DS et al. 2016 ATA Guidelines for diagnosis and management of hyperthyroidism and other causes of thyrotoxicosis. Thyroid 2016;26:1343-421'
			]
		},
		{
			generic: 'amiodarone',
			classes: ['amiodarone'],
			names: [
				'amiodarone',
				'amiodaron',
				'amiodarona',
				'Sedacoron',
				'Cordarone',
				'Cordarex',
				'Amiodaron-ratiopharm',
				'Opacorden',
				'Trangorex'
			],
			affects: [
				{
					analyte: 'tsh',
					how: 'Causes hypothyroidism or thyrotoxicosis (iodine load, destructive thyroiditis). Product information and guidelines describe TSH testing before starting, every 6 months, and for up to a year after stopping.'
				},
				{
					analyte: 'ft4',
					how: 'FT4 commonly mildly high with normal TSH in the first months (inhibits T4-to-T3 conversion).'
				},
				{
					analyte: 'alt',
					how: 'Transaminase rises common; rarely hepatitis.'
				}
			],
			sources: [
				'Bartalena L et al. 2018 ETA Guidelines for the management of amiodarone-associated thyroid dysfunction. Eur Thyroid J 2018;7:55-66; amiodarone SmPC 4.4 (thyroid tests before treatment and every 6 months)'
			]
		},
		{
			generic: 'lithium carbonate',
			classes: ['lithium'],
			names: [
				'lithium carbonate',
				'lithium (uhličitan lithný)',
				'Lithium(carbonat)',
				'lit (węglan litu)',
				'litio (carbonato de litio)',
				'Contemnol',
				'Quilonum retard',
				'Hypnorex retard',
				'Lithium Apogepha',
				'Lithium Carbonicum',
				'Plenur'
			],
			affects: [
				{
					analyte: 'tsh',
					how: 'Hypothyroidism / goitre common (raises TSH).'
				},
				{
					analyte: 'calcium',
					how: 'Hyperparathyroidism with hypercalcaemia (10-25% on long-term treatment).'
				},
				{
					analyte: 'egfr',
					how: 'Long-term use can reduce kidney function; guidelines describe kidney-function tests every 6 months.'
				},
				{
					analyte: 'sodium',
					how: 'Nephrogenic diabetes insipidus can raise sodium.'
				}
			],
			sources: [
				'NICE CG185 Bipolar disorder: assessment and management (lithium: renal and thyroid function and calcium every 6 months)',
				'Ng F et al. ISBD consensus guidelines for the safety monitoring of bipolar disorder treatments. Bipolar Disord 2009;11:559-95; lithium-associated hyperparathyroidism review (PubMed 33263481)'
			]
		},
		{
			generic: 'biotin (vitamin B7)',
			classes: ['biotin'],
			names: [
				'biotin (vitamin B7)',
				'biotin',
				'biotyna',
				'biotina',
				'Biotin (supplements)',
				'Bio-H-Tin',
				'Gabunat',
				'Biotebal',
				'Medebiotin'
			],
			affects: [
				{
					analyte: 'tsh',
					how: 'Falsely LOW on streptavidin-biotin sandwich immunoassays (doses >= 5 mg/day; also hair/skin/nail supplements).'
				},
				{
					analyte: 'ft4',
					how: "Falsely HIGH on competitive streptavidin-biotin assays; same for ft3. Can mimic Graves' disease."
				},
				{
					analyte: 'nt_probnp',
					how: 'Can be falsely low on some platforms.'
				}
			],
			sources: [
				'US FDA Safety Communication: biotin (vitamin B7) can interfere with lab tests (2017, updated 2019); American Thyroid Association advice to stop biotin >= 2 days before thyroid tests',
				'Koulouri O et al. Pitfalls in the measurement and interpretation of thyroid function tests. Best Pract Res Clin Endocrinol Metab 2013;27:745-62'
			]
		},
		{
			generic: 'calcium (carbonate, citrate; incl. with vitamin D3)',
			classes: ['calcium_supplement'],
			names: [
				'calcium (carbonate, citrate; incl. with vitamin D3)',
				'vápník (uhličitan vápenatý)',
				'Calcium(carbonat)',
				'wapń (węglan wapnia)',
				'calcio (carbonato cálcico)',
				'Vitacalcin',
				'Calcichew D3',
				'Caltrate',
				'Calcium Sandoz',
				'Calcimagon-D3',
				'Ideos',
				'Calcilac',
				'Calcium-dura Vit D3',
				'Calperos',
				'Calperos D3',
				'Mastical D',
				'Calcial D',
				'Natecal D',
				'Carbocal D',
				'Caosina'
			],
			affects: [
				{
					analyte: 'tsh',
					how: 'Reduces levothyroxine absorption when taken within ~4 hours, raising TSH.'
				},
				{
					analyte: 'calcium',
					how: 'High doses, especially with vitamin D or thiazides, can raise calcium.'
				}
			],
			sources: [
				'Singh N, Singh PN, Hershman JM. Effect of calcium carbonate on the absorption of levothyroxine. JAMA 2000;283:2822-5',
				'Levothyroxine labelling (Euthyrox US label section 7: take >= 4 h apart from calcium carbonate, ferrous sulfate and other binders; EU levothyroxine SmPC section 4.5 and CMDh PSUSA 2022 on PPIs)'
			]
		},
		{
			generic:
				'iron (ferrous sulfate/fumarate/gluconate, ferric maltol, iron polymaltose, iron protein succinylate)',
			classes: ['iron_supplement'],
			names: [
				'iron (ferrous sulfate/fumarate/gluconate, ferric maltol, iron polymaltose, iron protein succinylate)',
				'železo (síran železnatý)',
				'Eisen(II)-sulfat',
				'Eisen',
				'żelazo (siarczan żelaza)',
				'hierro (sulfato ferroso)',
				'Tardyferon',
				'Sorbifer Durules',
				'Maltofer',
				'Aktiferrin',
				'Ferretab',
				'Ferro Sanol duodenal',
				'Ferrum Hausmann',
				'Eisentabletten-ratiopharm',
				'Feraccru',
				'Hemofer',
				'Ascofer',
				'Ferro Sanol',
				'Fero-Gradumet',
				'Ferplex',
				'Ferbisol',
				'Profer',
				'Ferroprotina'
			],
			affects: [
				{
					analyte: 'tsh',
					how: 'Reduces levothyroxine absorption within ~4 hours, raising TSH.'
				},
				{
					analyte: 'ferritin',
					how: 'Raises ferritin (intended); high-dose or IV iron in the weeks before a test raises ferritin and TSAT and can mimic iron overload.'
				},
				{
					analyte: 'iron',
					how: 'A tablet taken that morning raises serum iron and TSAT.'
				}
			],
			sources: [
				'Campbell NR et al. Ferrous sulfate reduces thyroxine efficacy in patients with hypothyroidism. Ann Intern Med 1992;117:1010-3',
				'Levothyroxine labelling (Euthyrox US label section 7: take >= 4 h apart from calcium carbonate, ferrous sulfate and other binders; EU levothyroxine SmPC section 4.5 and CMDh PSUSA 2022 on PPIs)',
				'Cullis JO et al. Investigation and management of a raised serum ferritin. Br J Haematol 2018;181:331-40 (BSH)'
			]
		},
		{
			generic: 'omeprazole',
			classes: ['ppi'],
			names: [
				'omeprazole',
				'omeprazol',
				'Helicid',
				'Omeprazol Actavis',
				'Antra MUPS',
				'Omep',
				'Omeprazol-ratiopharm',
				'Polprazol',
				'Bioprazol',
				'Gasec',
				'Ortanol',
				'Losec',
				'Parizac'
			],
			affects: [
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia with long-term use (usually > 1 year); can cause secondary hypocalcaemia and hypokalaemia.'
				},
				{
					analyte: 'vitamin_b12',
					how: 'Reduced B12 absorption with long-term use.'
				},
				{
					analyte: 'tsh',
					how: 'Reduces levothyroxine absorption (less stomach acid), so TSH can rise.'
				},
				{
					analyte: 'ferritin',
					how: 'May reduce absorption of dietary and supplemental iron.'
				}
			],
			sources: [
				'US FDA Drug Safety Communication (2011) and MHRA Drug Safety Update (April 2012): hypomagnesaemia with long-term PPI use (usually > 1 year), can cause hypocalcaemia and hypokalaemia; PPI SmPC section 4.4',
				'PPI SmPCs section 4.4 (omeprazole, pantoprazole, esomeprazole): long-term use may reduce vitamin B12 absorption',
				'Levothyroxine labelling (Euthyrox US label section 7: take >= 4 h apart from calcium carbonate, ferrous sulfate and other binders; EU levothyroxine SmPC section 4.5 and CMDh PSUSA 2022 on PPIs)'
			]
		},
		{
			generic: 'pantoprazole',
			classes: ['ppi'],
			names: [
				'pantoprazole',
				'pantoprazol',
				'Controloc',
				'Nolpaza',
				'Pantozol',
				'Rifun',
				'Pantoprazol-ratiopharm',
				'Panzol',
				'Anesteloc',
				'Ozzion',
				'Contix',
				'Anagastra',
				'Pantecta',
				'Ulcotenal'
			],
			affects: [
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia with long-term use (usually > 1 year); can cause secondary hypocalcaemia and hypokalaemia.'
				},
				{
					analyte: 'vitamin_b12',
					how: 'Reduced B12 absorption with long-term use.'
				},
				{
					analyte: 'tsh',
					how: 'Reduces levothyroxine absorption (less stomach acid), so TSH can rise.'
				},
				{
					analyte: 'ferritin',
					how: 'May reduce absorption of dietary and supplemental iron.'
				}
			],
			sources: [
				'US FDA Drug Safety Communication (2011) and MHRA Drug Safety Update (April 2012): hypomagnesaemia with long-term PPI use (usually > 1 year), can cause hypocalcaemia and hypokalaemia; PPI SmPC section 4.4',
				'PPI SmPCs section 4.4 (omeprazole, pantoprazole, esomeprazole): long-term use may reduce vitamin B12 absorption',
				'Levothyroxine labelling (Euthyrox US label section 7: take >= 4 h apart from calcium carbonate, ferrous sulfate and other binders; EU levothyroxine SmPC section 4.5 and CMDh PSUSA 2022 on PPIs)'
			]
		},
		{
			generic: 'esomeprazole',
			classes: ['ppi'],
			names: ['esomeprazole', 'esomeprazol', 'Nexium', 'Emanera', 'Helides', 'Axiago'],
			affects: [
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia with long-term use (usually > 1 year); can cause secondary hypocalcaemia and hypokalaemia.'
				},
				{
					analyte: 'vitamin_b12',
					how: 'Reduced B12 absorption with long-term use.'
				},
				{
					analyte: 'tsh',
					how: 'Reduces levothyroxine absorption (less stomach acid), so TSH can rise.'
				},
				{
					analyte: 'ferritin',
					how: 'May reduce absorption of dietary and supplemental iron.'
				}
			],
			sources: [
				'US FDA Drug Safety Communication (2011) and MHRA Drug Safety Update (April 2012): hypomagnesaemia with long-term PPI use (usually > 1 year), can cause hypocalcaemia and hypokalaemia; PPI SmPC section 4.4',
				'PPI SmPCs section 4.4 (omeprazole, pantoprazole, esomeprazole): long-term use may reduce vitamin B12 absorption',
				'Levothyroxine labelling (Euthyrox US label section 7: take >= 4 h apart from calcium carbonate, ferrous sulfate and other binders; EU levothyroxine SmPC section 4.5 and CMDh PSUSA 2022 on PPIs)'
			]
		},
		{
			generic: 'lansoprazole',
			classes: ['ppi'],
			names: [
				'lansoprazole',
				'lansoprazol',
				'Lanzul',
				'Agopton',
				'Lanzor',
				'Opiren',
				'Monolitum',
				'Pro Ulco'
			],
			affects: [
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia with long-term use (usually > 1 year); can cause secondary hypocalcaemia and hypokalaemia.'
				},
				{
					analyte: 'vitamin_b12',
					how: 'Reduced B12 absorption with long-term use.'
				},
				{
					analyte: 'tsh',
					how: 'Reduces levothyroxine absorption (less stomach acid), so TSH can rise.'
				},
				{
					analyte: 'ferritin',
					how: 'May reduce absorption of dietary and supplemental iron.'
				}
			],
			sources: [
				'US FDA Drug Safety Communication (2011) and MHRA Drug Safety Update (April 2012): hypomagnesaemia with long-term PPI use (usually > 1 year), can cause hypocalcaemia and hypokalaemia; PPI SmPC section 4.4',
				'PPI SmPCs section 4.4 (omeprazole, pantoprazole, esomeprazole): long-term use may reduce vitamin B12 absorption',
				'Levothyroxine labelling (Euthyrox US label section 7: take >= 4 h apart from calcium carbonate, ferrous sulfate and other binders; EU levothyroxine SmPC section 4.5 and CMDh PSUSA 2022 on PPIs)'
			]
		},
		{
			generic: 'rabeprazole',
			classes: ['ppi'],
			names: ['rabeprazole', 'rabeprazol', 'Pariet', 'Zulbex'],
			affects: [
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia with long-term use (usually > 1 year); can cause secondary hypocalcaemia and hypokalaemia.'
				},
				{
					analyte: 'vitamin_b12',
					how: 'Reduced B12 absorption with long-term use.'
				},
				{
					analyte: 'tsh',
					how: 'Reduces levothyroxine absorption (less stomach acid), so TSH can rise.'
				},
				{
					analyte: 'ferritin',
					how: 'May reduce absorption of dietary and supplemental iron.'
				}
			],
			sources: [
				'US FDA Drug Safety Communication (2011) and MHRA Drug Safety Update (April 2012): hypomagnesaemia with long-term PPI use (usually > 1 year), can cause hypocalcaemia and hypokalaemia; PPI SmPC section 4.4',
				'PPI SmPCs section 4.4 (omeprazole, pantoprazole, esomeprazole): long-term use may reduce vitamin B12 absorption',
				'Levothyroxine labelling (Euthyrox US label section 7: take >= 4 h apart from calcium carbonate, ferrous sulfate and other binders; EU levothyroxine SmPC section 4.5 and CMDh PSUSA 2022 on PPIs)'
			]
		},
		{
			generic: 'metformin',
			classes: ['metformin'],
			names: [
				'metformin',
				'metformina',
				'Glucophage',
				'Stadamet',
				'Metformin Teva',
				'Siofor',
				'Metfogamma',
				'Diabesin',
				'Juformin',
				'Glucophage XR',
				'Formetic',
				'Metformax',
				'Avamina',
				'Dianben'
			],
			affects: [
				{
					analyte: 'vitamin_b12',
					how: 'Commonly lowers B12; risk rises with dose and duration. Product information describes periodic B12 tests, and testing when anaemia or neuropathy is present.'
				},
				{
					analyte: 'egfr',
					how: 'No direct effect, but product information lists eGFR < 30 as a contraindication and describes a dose review at 30-45.'
				}
			],
			sources: [
				'MHRA Drug Safety Update June 2022: metformin and reduced vitamin B12 levels - new advice for monitoring patients at risk (EU PRAC/CMDh SmPC update 2022)',
				'Metformin SmPC (EU harmonised after EMA 2016 referral): contraindicated at eGFR < 30; review dose at 30-45'
			]
		},
		{
			generic: 'atorvastatin',
			classes: ['statin'],
			names: [
				'atorvastatin',
				'atorwastatyna',
				'atorvastatina',
				'Sortis',
				'Atoris',
				'Torvacard',
				'Tulip',
				'Atorvastatin-ratiopharm',
				'Atorvasterol',
				'Atrox',
				'Corator',
				'Larus',
				'Storvas',
				'Cardyl',
				'Zarator',
				'Prevencor'
			],
			affects: [
				{
					analyte: 'ck',
					how: 'Muscle symptoms with or without CK rise. Guidelines describe CK > 4x ULN as a reason for review and > 10x ULN (myopathy) for prompt review; product information describes stopping above 5x ULN.'
				},
				{
					analyte: 'alt',
					how: 'Mild transaminase rise common; product information describes a persistent rise > 3x ULN as a reason for dose review.'
				},
				{
					analyte: 'ldl',
					how: 'Lowers LDL (intended); an LDL >= 4.9 on a statin is still high.'
				},
				{
					analyte: 'hba1c',
					how: 'Small increase in glucose/HbA1c and new-onset diabetes risk in predisposed people.'
				}
			],
			sources: [
				'Stroes ES et al. Statin-associated muscle symptoms: impact on statin therapy - EAS Consensus Panel Statement. Eur Heart J 2015;36:1012-22 (CK < 4x, 4-10x, > 10x ULN)',
				'Statin SmPCs section 4.4 (atorvastatin, rosuvastatin, simvastatin): discontinue if CK > 5x ULN or persistent transaminases > 3x ULN',
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			]
		},
		{
			generic: 'rosuvastatin',
			classes: ['statin'],
			names: [
				'rosuvastatin',
				'rosuwastatyna',
				'rosuvastatina',
				'Crestor',
				'Rosucard',
				'Roswera',
				'Rosuvax',
				'Zahron',
				'Suvardio',
				'Romazic',
				'Provisacor'
			],
			affects: [
				{
					analyte: 'ck',
					how: 'Muscle symptoms with or without CK rise. Guidelines describe CK > 4x ULN as a reason for review and > 10x ULN (myopathy) for prompt review; product information describes stopping above 5x ULN.'
				},
				{
					analyte: 'alt',
					how: 'Mild transaminase rise common; product information describes a persistent rise > 3x ULN as a reason for dose review.'
				},
				{
					analyte: 'ldl',
					how: 'Lowers LDL (intended); an LDL >= 4.9 on a statin is still high.'
				},
				{
					analyte: 'hba1c',
					how: 'Small increase in glucose/HbA1c and new-onset diabetes risk in predisposed people.'
				}
			],
			sources: [
				'Stroes ES et al. Statin-associated muscle symptoms: impact on statin therapy - EAS Consensus Panel Statement. Eur Heart J 2015;36:1012-22 (CK < 4x, 4-10x, > 10x ULN)',
				'Statin SmPCs section 4.4 (atorvastatin, rosuvastatin, simvastatin): discontinue if CK > 5x ULN or persistent transaminases > 3x ULN',
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			]
		},
		{
			generic: 'simvastatin',
			classes: ['statin'],
			names: [
				'simvastatin',
				'symwastatyna',
				'simvastatina',
				'Simgal',
				'Vasilip',
				'Zocor',
				'Simva HEXAL',
				'Simvasterol',
				'Simcardal',
				'Simvacard'
			],
			affects: [
				{
					analyte: 'ck',
					how: 'Muscle symptoms with or without CK rise. Guidelines describe CK > 4x ULN as a reason for review and > 10x ULN (myopathy) for prompt review; product information describes stopping above 5x ULN.'
				},
				{
					analyte: 'alt',
					how: 'Mild transaminase rise common; product information describes a persistent rise > 3x ULN as a reason for dose review.'
				},
				{
					analyte: 'ldl',
					how: 'Lowers LDL (intended); an LDL >= 4.9 on a statin is still high.'
				},
				{
					analyte: 'hba1c',
					how: 'Small increase in glucose/HbA1c and new-onset diabetes risk in predisposed people.'
				}
			],
			sources: [
				'Stroes ES et al. Statin-associated muscle symptoms: impact on statin therapy - EAS Consensus Panel Statement. Eur Heart J 2015;36:1012-22 (CK < 4x, 4-10x, > 10x ULN)',
				'Statin SmPCs section 4.4 (atorvastatin, rosuvastatin, simvastatin): discontinue if CK > 5x ULN or persistent transaminases > 3x ULN',
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			]
		},
		{
			generic: 'pravastatin',
			classes: ['statin'],
			names: ['pravastatin', 'prawastatyna', 'pravastatina', 'Pravasin', 'Liplat'],
			affects: [
				{
					analyte: 'ck',
					how: 'Muscle symptoms with or without CK rise. Guidelines describe CK > 4x ULN as a reason for review and > 10x ULN (myopathy) for prompt review; product information describes stopping above 5x ULN.'
				},
				{
					analyte: 'alt',
					how: 'Mild transaminase rise common; product information describes a persistent rise > 3x ULN as a reason for dose review.'
				},
				{
					analyte: 'ldl',
					how: 'Lowers LDL (intended); an LDL >= 4.9 on a statin is still high.'
				},
				{
					analyte: 'hba1c',
					how: 'Small increase in glucose/HbA1c and new-onset diabetes risk in predisposed people.'
				}
			],
			sources: [
				'Stroes ES et al. Statin-associated muscle symptoms: impact on statin therapy - EAS Consensus Panel Statement. Eur Heart J 2015;36:1012-22 (CK < 4x, 4-10x, > 10x ULN)',
				'Statin SmPCs section 4.4 (atorvastatin, rosuvastatin, simvastatin): discontinue if CK > 5x ULN or persistent transaminases > 3x ULN',
				'2019 ESC/EAS Guidelines for the management of dyslipidaemias (Mach F et al., Eur Heart J 2020;41:111-88)'
			]
		},
		{
			generic: 'prednisone',
			classes: ['corticosteroid'],
			names: [
				'prednisone',
				'prednison',
				'prednizon',
				'prednisona',
				'Prednison Léčiva',
				'Decortin',
				'Prednison Galen',
				'Encorton',
				'Dacortin',
				'Prednisona Alonga'
			],
			affects: [
				{
					analyte: 'glucose',
					how: 'Raises glucose, mainly afternoon/evening after a morning dose; can unmask diabetes.'
				},
				{
					analyte: 'wbc',
					how: 'Raises neutrophils and white count, lowers lymphocytes and eosinophils, without raising CRP.'
				},
				{
					analyte: 'cortisol',
					how: "Suppresses the body's own cortisol (adrenal suppression). Prednisolone also cross-reacts in many cortisol immunoassays."
				},
				{
					analyte: 'potassium',
					how: 'Can lower potassium (mineralocorticoid effect, mainly hydrocortisone/prednisolone).'
				}
			],
			sources: [
				'JBDS-IP. Management of hyperglycaemia and steroid (glucocorticoid) therapy (2023 update)',
				'Beuschlein F et al. ESE/Endocrine Society clinical practice guideline: diagnosis and therapy of glucocorticoid-induced adrenal insufficiency. Eur J Endocrinol 2024;190:G25-G51'
			]
		},
		{
			generic: 'prednisolone',
			classes: ['corticosteroid'],
			names: [
				'prednisolone',
				'prednisolon',
				'prednizolon',
				'prednisolona',
				'Decortin H',
				'Prednisolut',
				'Prednisolon-ratiopharm',
				'Encortolon',
				'Estilsona'
			],
			affects: [
				{
					analyte: 'glucose',
					how: 'Raises glucose, mainly afternoon/evening after a morning dose; can unmask diabetes.'
				},
				{
					analyte: 'wbc',
					how: 'Raises neutrophils and white count, lowers lymphocytes and eosinophils, without raising CRP.'
				},
				{
					analyte: 'cortisol',
					how: "Suppresses the body's own cortisol (adrenal suppression). Prednisolone also cross-reacts in many cortisol immunoassays."
				},
				{
					analyte: 'potassium',
					how: 'Can lower potassium (mineralocorticoid effect, mainly hydrocortisone/prednisolone).'
				}
			],
			sources: [
				'JBDS-IP. Management of hyperglycaemia and steroid (glucocorticoid) therapy (2023 update)',
				'Beuschlein F et al. ESE/Endocrine Society clinical practice guideline: diagnosis and therapy of glucocorticoid-induced adrenal insufficiency. Eur J Endocrinol 2024;190:G25-G51'
			]
		},
		{
			generic: 'methylprednisolone',
			classes: ['corticosteroid'],
			names: [
				'methylprednisolone',
				'methylprednisolon',
				'metyloprednizolon',
				'metilprednisolona',
				'Medrol',
				'Solu-Medrol',
				'Depo-Medrol',
				'Urbason',
				'Medrate',
				'Metypred',
				'Meprelon',
				'Solu-Moderin'
			],
			affects: [
				{
					analyte: 'glucose',
					how: 'Raises glucose, mainly afternoon/evening after a morning dose; can unmask diabetes.'
				},
				{
					analyte: 'wbc',
					how: 'Raises neutrophils and white count, lowers lymphocytes and eosinophils, without raising CRP.'
				},
				{
					analyte: 'cortisol',
					how: "Suppresses the body's own cortisol (adrenal suppression). Prednisolone also cross-reacts in many cortisol immunoassays."
				},
				{
					analyte: 'potassium',
					how: 'Can lower potassium (mineralocorticoid effect, mainly hydrocortisone/prednisolone).'
				}
			],
			sources: [
				'JBDS-IP. Management of hyperglycaemia and steroid (glucocorticoid) therapy (2023 update)',
				'Beuschlein F et al. ESE/Endocrine Society clinical practice guideline: diagnosis and therapy of glucocorticoid-induced adrenal insufficiency. Eur J Endocrinol 2024;190:G25-G51'
			]
		},
		{
			generic: 'dexamethasone',
			classes: ['corticosteroid'],
			names: [
				'dexamethasone',
				'dexamethason',
				'deksametazon',
				'dexametasona',
				'Dexamed',
				'Dexona',
				'Fortecortin',
				'Dexaven',
				'Pabi-Dexamethason'
			],
			affects: [
				{
					analyte: 'glucose',
					how: 'Raises glucose, mainly afternoon/evening after a morning dose; can unmask diabetes.'
				},
				{
					analyte: 'wbc',
					how: 'Raises neutrophils and white count, lowers lymphocytes and eosinophils, without raising CRP.'
				},
				{
					analyte: 'cortisol',
					how: "Suppresses the body's own cortisol (adrenal suppression). Prednisolone also cross-reacts in many cortisol immunoassays."
				},
				{
					analyte: 'potassium',
					how: 'Can lower potassium (mineralocorticoid effect, mainly hydrocortisone/prednisolone).'
				}
			],
			sources: [
				'JBDS-IP. Management of hyperglycaemia and steroid (glucocorticoid) therapy (2023 update)',
				'Beuschlein F et al. ESE/Endocrine Society clinical practice guideline: diagnosis and therapy of glucocorticoid-induced adrenal insufficiency. Eur J Endocrinol 2024;190:G25-G51'
			]
		},
		{
			generic: 'hydrocortisone (oral)',
			classes: ['corticosteroid'],
			names: [
				'hydrocortisone (oral)',
				'hydrokortison',
				'Hydrocortison',
				'hydrokortyzon',
				'hidrocortisona',
				'Hydrocortison Léčiva',
				'Hydrocortison Galen',
				'Hydrocortison Jenapharm',
				'Plenadren',
				'Hydrocortisonum',
				'Hidroaltesona',
				'Actocortina'
			],
			affects: [
				{
					analyte: 'glucose',
					how: 'Raises glucose, mainly afternoon/evening after a morning dose; can unmask diabetes.'
				},
				{
					analyte: 'wbc',
					how: 'Raises neutrophils and white count, lowers lymphocytes and eosinophils, without raising CRP.'
				},
				{
					analyte: 'cortisol',
					how: "Suppresses the body's own cortisol (adrenal suppression). Prednisolone also cross-reacts in many cortisol immunoassays."
				},
				{
					analyte: 'potassium',
					how: 'Can lower potassium (mineralocorticoid effect, mainly hydrocortisone/prednisolone).'
				}
			],
			sources: [
				'JBDS-IP. Management of hyperglycaemia and steroid (glucocorticoid) therapy (2023 update)',
				'Beuschlein F et al. ESE/Endocrine Society clinical practice guideline: diagnosis and therapy of glucocorticoid-induced adrenal insufficiency. Eur J Endocrinol 2024;190:G25-G51'
			]
		},
		{
			generic: 'hydrochlorothiazide',
			classes: ['thiazide'],
			names: [
				'hydrochlorothiazide',
				'hydrochlorothiazid',
				'hydrochlorotiazyd',
				'hidroclorotiazida',
				'Esidrix',
				'HCT HEXAL',
				'HCT-beta',
				'Hydrochlorothiazidum',
				'Hidrosaluretil',
				'Esidrex'
			],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia, especially in older women and with SSRIs.'
				},
				{
					analyte: 'potassium',
					how: 'Hypokalaemia.'
				},
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia.'
				},
				{
					analyte: 'calcium',
					how: 'Raises calcium (less urinary calcium); can unmask primary hyperparathyroidism.'
				},
				{
					analyte: 'uric_acid',
					how: 'Raises uric acid; can trigger gout.'
				},
				{
					analyte: 'glucose',
					how: 'Small rise in glucose.'
				}
			],
			sources: [
				'Thiazide/thiazide-like diuretic SmPCs section 4.4/4.8 (hypokalaemia, hyponatraemia, hypercalcaemia, hyperuricaemia, hyperglycaemia)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			generic: 'indapamide',
			classes: ['thiazide'],
			names: [
				'indapamide',
				'indapamid',
				'indapamida',
				'Indap',
				'Tertensif SR',
				'Natrilix SR',
				'Indapen',
				'Indix SR',
				'Ipres long',
				'Tertensif Retard'
			],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia, especially in older women and with SSRIs.'
				},
				{
					analyte: 'potassium',
					how: 'Hypokalaemia.'
				},
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia.'
				},
				{
					analyte: 'calcium',
					how: 'Raises calcium (less urinary calcium); can unmask primary hyperparathyroidism.'
				},
				{
					analyte: 'uric_acid',
					how: 'Raises uric acid; can trigger gout.'
				},
				{
					analyte: 'glucose',
					how: 'Small rise in glucose.'
				}
			],
			sources: [
				'Thiazide/thiazide-like diuretic SmPCs section 4.4/4.8 (hypokalaemia, hyponatraemia, hypercalcaemia, hyperuricaemia, hyperglycaemia)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			generic: 'chlortalidone',
			classes: ['thiazide'],
			names: ['chlortalidone', 'chlortalidon', 'clortalidona', 'Hygroton', 'Higrotona'],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia, especially in older women and with SSRIs.'
				},
				{
					analyte: 'potassium',
					how: 'Hypokalaemia.'
				},
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia.'
				},
				{
					analyte: 'calcium',
					how: 'Raises calcium (less urinary calcium); can unmask primary hyperparathyroidism.'
				},
				{
					analyte: 'uric_acid',
					how: 'Raises uric acid; can trigger gout.'
				},
				{
					analyte: 'glucose',
					how: 'Small rise in glucose.'
				}
			],
			sources: [
				'Thiazide/thiazide-like diuretic SmPCs section 4.4/4.8 (hypokalaemia, hyponatraemia, hypercalcaemia, hyperuricaemia, hyperglycaemia)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			generic: 'furosemide',
			classes: ['loop_diuretic'],
			names: [
				'furosemide',
				'furosemid',
				'furosemida',
				'Furon',
				'Furorese',
				'Lasix',
				'Furosemid-ratiopharm',
				'Furosemidum Polpharma',
				'Furosemid Kabi',
				'Seguril'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Hypokalaemia.'
				},
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (less than thiazides).'
				},
				{
					analyte: 'calcium',
					how: 'Lowers calcium (more urinary calcium).'
				},
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia.'
				},
				{
					analyte: 'uric_acid',
					how: 'Raises uric acid.'
				},
				{
					analyte: 'creatinine',
					how: 'Over-diuresis/dehydration raises creatinine and urea.'
				}
			],
			sources: [
				'Loop diuretic SmPCs (furosemide, torasemide) section 4.4/4.8 (hypokalaemia, hyponatraemia, hypocalcaemia, hyperuricaemia)'
			]
		},
		{
			generic: 'torasemide',
			classes: ['loop_diuretic'],
			names: [
				'torasemide',
				'torasemid',
				'torasemida',
				'Trifas',
				'Diuver',
				'Torem',
				'Unat',
				'Sutril'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Hypokalaemia.'
				},
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (less than thiazides).'
				},
				{
					analyte: 'calcium',
					how: 'Lowers calcium (more urinary calcium).'
				},
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia.'
				},
				{
					analyte: 'uric_acid',
					how: 'Raises uric acid.'
				},
				{
					analyte: 'creatinine',
					how: 'Over-diuresis/dehydration raises creatinine and urea.'
				}
			],
			sources: [
				'Loop diuretic SmPCs (furosemide, torasemide) section 4.4/4.8 (hypokalaemia, hyponatraemia, hypocalcaemia, hyperuricaemia)'
			]
		},
		{
			generic: 'bumetanide',
			classes: ['loop_diuretic'],
			names: ['bumetanide', 'bumetanid', 'bumetanida', 'Burinex', 'Fordiuran'],
			affects: [
				{
					analyte: 'potassium',
					how: 'Hypokalaemia.'
				},
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (less than thiazides).'
				},
				{
					analyte: 'calcium',
					how: 'Lowers calcium (more urinary calcium).'
				},
				{
					analyte: 'magnesium',
					how: 'Hypomagnesaemia.'
				},
				{
					analyte: 'uric_acid',
					how: 'Raises uric acid.'
				},
				{
					analyte: 'creatinine',
					how: 'Over-diuresis/dehydration raises creatinine and urea.'
				}
			],
			sources: [
				'Loop diuretic SmPCs (furosemide, torasemide) section 4.4/4.8 (hypokalaemia, hyponatraemia, hypocalcaemia, hyperuricaemia)'
			]
		},
		{
			generic: 'ramipril',
			classes: ['acei'],
			names: [
				'ramipril',
				'ramipryl',
				'Tritace',
				'Ampril',
				'Hartil',
				'Delix',
				'Vesdil',
				'Ramipril-ratiopharm',
				'Polpril',
				'Mitrip',
				'Piramil',
				'Vivace',
				'Acovil'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				}
			],
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			generic: 'perindopril',
			classes: ['acei'],
			names: [
				'perindopril',
				'peryndopryl',
				'Prestarium Neo',
				'Prenewel',
				'Noliprel',
				'Prestance',
				'Coversum',
				'Preterax',
				'Prestarium',
				'Prenessa',
				'Co-Prenessa',
				'Triplixam',
				'Coversyl'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				}
			],
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			generic: 'enalapril',
			classes: ['acei'],
			names: [
				'enalapril',
				'enalapryl',
				'Enap',
				'Xanef',
				'Enahexal',
				'Benalapril',
				'Enarenal',
				'Renitec'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				}
			],
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			generic: 'lisinopril',
			classes: ['acei'],
			names: [
				'lisinopril',
				'lizynopryl',
				'Diroton',
				'Acerbon',
				'Lisihexal',
				'Lisiprol',
				'Zestril',
				'Prinivil'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				}
			],
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			generic: 'losartan',
			classes: ['arb'],
			names: [
				'losartan',
				'losartán',
				'Lozap',
				'Lorista',
				'Lorzaar',
				'Losacor',
				'Cozaar',
				'Fortzaar'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				}
			],
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			generic: 'valsartan',
			classes: ['arb'],
			names: [
				'valsartan',
				'walsartan',
				'valsartán',
				'Valsacor',
				'Diovan',
				'Provas',
				'Exforge',
				'Vanatex',
				'Kalpress',
				'Miten'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				}
			],
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			generic: 'telmisartan',
			classes: ['arb'],
			names: [
				'telmisartan',
				'telmisartán',
				'Micardis',
				'Tolura',
				'Kinzalmono',
				'Telmizek',
				'Pritor'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				}
			],
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			generic: 'candesartan',
			classes: ['arb'],
			names: [
				'candesartan',
				'kandesartan',
				'candesartán',
				'Atacand',
				'Carzap',
				'Xaleec',
				'Blopress',
				'Karbis',
				'Candezek',
				'Parapres'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				}
			],
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			generic: 'irbesartan',
			classes: ['arb'],
			names: ['irbesartan', 'irbesartán', 'Aprovel', 'Ifirmasta', 'Karvea'],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				}
			],
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			generic: 'olmesartan',
			classes: ['arb'],
			names: ['olmesartan', 'olmesartán', 'Olmetec', 'Votum', 'Ixia', 'Openvas'],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				}
			],
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks',
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L'
			]
		},
		{
			generic: 'sacubitril/valsartan',
			classes: ['arni'],
			names: [
				'sacubitril/valsartan',
				'sakubitril',
				'valsartan',
				'Sacubitril',
				'sakubitryl',
				'walsartan',
				'sacubitrilo',
				'valsartán',
				'Entresto',
				'Neparvis'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium. Guidelines describe re-testing 2-4 weeks after starting or increasing the dose, a review at 5.5-5.9, and usually stopping or reducing at >= 6.0.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. Guidelines describe a rise > 30% within 4 weeks as a reason for review.'
				},
				{
					analyte: 'egfr',
					how: 'Small initial eGFR dip that is protective long term.'
				},
				{
					analyte: 'nt_probnp',
					how: 'NT-proBNP still reflects heart strain (BNP, not NT-proBNP, rises with sacubitril).'
				}
			],
			sources: [
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L',
				'2021 ESC Guidelines for heart failure (McDonagh TA et al., Eur Heart J 2021;42:3599-726): iron deficiency = ferritin < 100 ug/L, or 100-299 with TSAT < 20%'
			]
		},
		{
			generic: 'spironolactone',
			classes: ['mra'],
			names: [
				'spironolactone',
				'spironolakton',
				'Spironolacton',
				'espironolactona',
				'Verospiron',
				'Aldactone',
				'Spironolacton-ratiopharm',
				'Spironol'
			],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium (strongest with ACEi/ARB and in CKD).'
				},
				{
					analyte: 'sodium',
					how: 'Can lower sodium.'
				},
				{
					analyte: 'creatinine',
					how: 'Small creatinine rise.'
				}
			],
			sources: [
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L',
				'KDIGO 2024 CKD guideline, section 3.10 (hyperkalaemia in CKD; RASi and potassium monitoring)'
			]
		},
		{
			generic: 'eplerenone',
			classes: ['mra'],
			names: ['eplerenone', 'eplerenon', 'eplerenona', 'Inspra'],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium (strongest with ACEi/ARB and in CKD).'
				},
				{
					analyte: 'sodium',
					how: 'Can lower sodium.'
				},
				{
					analyte: 'creatinine',
					how: 'Small creatinine rise.'
				}
			],
			sources: [
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L',
				'KDIGO 2024 CKD guideline, section 3.10 (hyperkalaemia in CKD; RASi and potassium monitoring)'
			]
		},
		{
			generic: 'finerenone',
			classes: ['mra'],
			names: ['finerenone', 'finerenon', 'finerenona', 'Kerendia'],
			affects: [
				{
					analyte: 'potassium',
					how: 'Raises potassium (strongest with ACEi/ARB and in CKD).'
				},
				{
					analyte: 'sodium',
					how: 'Can lower sodium.'
				},
				{
					analyte: 'creatinine',
					how: 'Small creatinine rise.'
				}
			],
			sources: [
				'UK Kidney Association Clinical Practice Guideline: Management of Hyperkalaemia in Adults (2023, updated 2026): mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L',
				'KDIGO 2024 CKD guideline, section 3.10 (hyperkalaemia in CKD; RASi and potassium monitoring)'
			]
		},
		{
			generic: 'sertraline',
			classes: ['ssri_snri'],
			names: [
				'sertraline',
				'sertralin',
				'sertralina',
				'Zoloft',
				'Asentra',
				'Stimuloton',
				'Asertin',
				'Besitran',
				'Aremis'
			],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (SIADH), mostly in the first weeks, in older people and with diuretics.'
				},
				{
					analyte: 'plt',
					how: 'No count change, but impaired platelet function (bleeding with anticoagulants/NSAIDs).'
				}
			],
			sources: [
				'SSRI/SNRI and carbamazepine/oxcarbazepine SmPCs section 4.4 (hyponatraemia / SIADH, especially in older people and with diuretics)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			generic: 'citalopram',
			classes: ['ssri_snri'],
			names: ['citalopram', 'Citalec', 'Seropram', 'Cipramil', 'Cital', 'Citabax', 'Prisdal'],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (SIADH), mostly in the first weeks, in older people and with diuretics.'
				},
				{
					analyte: 'plt',
					how: 'No count change, but impaired platelet function (bleeding with anticoagulants/NSAIDs).'
				}
			],
			sources: [
				'SSRI/SNRI and carbamazepine/oxcarbazepine SmPCs section 4.4 (hyponatraemia / SIADH, especially in older people and with diuretics)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			generic: 'escitalopram',
			classes: ['ssri_snri'],
			names: [
				'escitalopram',
				'Cipralex',
				'Elicea',
				'Esoprex',
				'Escitil',
				'Lenuxin',
				'Mozarin',
				'Esertia'
			],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (SIADH), mostly in the first weeks, in older people and with diuretics.'
				},
				{
					analyte: 'plt',
					how: 'No count change, but impaired platelet function (bleeding with anticoagulants/NSAIDs).'
				}
			],
			sources: [
				'SSRI/SNRI and carbamazepine/oxcarbazepine SmPCs section 4.4 (hyponatraemia / SIADH, especially in older people and with diuretics)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			generic: 'fluoxetine',
			classes: ['ssri_snri'],
			names: [
				'fluoxetine',
				'fluoxetin',
				'fluoksetyna',
				'fluoxetina',
				'Deprex',
				'Prozac',
				'Fluctin',
				'Bioxetin',
				'Seronil',
				'Adofen',
				'Reneuron'
			],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (SIADH), mostly in the first weeks, in older people and with diuretics.'
				},
				{
					analyte: 'plt',
					how: 'No count change, but impaired platelet function (bleeding with anticoagulants/NSAIDs).'
				}
			],
			sources: [
				'SSRI/SNRI and carbamazepine/oxcarbazepine SmPCs section 4.4 (hyponatraemia / SIADH, especially in older people and with diuretics)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			generic: 'paroxetine',
			classes: ['ssri_snri'],
			names: [
				'paroxetine',
				'paroxetin',
				'paroksetyna',
				'paroxetina',
				'Remood',
				'Seroxat',
				'Rexetin',
				'Paxtin',
				'Motivan',
				'Frosinor'
			],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (SIADH), mostly in the first weeks, in older people and with diuretics.'
				},
				{
					analyte: 'plt',
					how: 'No count change, but impaired platelet function (bleeding with anticoagulants/NSAIDs).'
				}
			],
			sources: [
				'SSRI/SNRI and carbamazepine/oxcarbazepine SmPCs section 4.4 (hyponatraemia / SIADH, especially in older people and with diuretics)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			generic: 'venlafaxine',
			classes: ['ssri_snri'],
			names: [
				'venlafaxine',
				'venlafaxin',
				'wenlafaksyna',
				'venlafaxina',
				'Efectin',
				'Velaxin',
				'Trevilor',
				'Faxolet',
				'Velafax',
				'Vandral',
				'Dobupal'
			],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (SIADH), mostly in the first weeks, in older people and with diuretics.'
				},
				{
					analyte: 'plt',
					how: 'No count change, but impaired platelet function (bleeding with anticoagulants/NSAIDs).'
				}
			],
			sources: [
				'SSRI/SNRI and carbamazepine/oxcarbazepine SmPCs section 4.4 (hyponatraemia / SIADH, especially in older people and with diuretics)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			generic: 'duloxetine',
			classes: ['ssri_snri'],
			names: [
				'duloxetine',
				'duloxetin',
				'duloksetyna',
				'duloxetina',
				'Cymbalta',
				'Dulsevia',
				'Yentreve',
				'Xeristar'
			],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (SIADH), mostly in the first weeks, in older people and with diuretics.'
				},
				{
					analyte: 'plt',
					how: 'No count change, but impaired platelet function (bleeding with anticoagulants/NSAIDs).'
				}
			],
			sources: [
				'SSRI/SNRI and carbamazepine/oxcarbazepine SmPCs section 4.4 (hyponatraemia / SIADH, especially in older people and with diuretics)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)'
			]
		},
		{
			generic: 'carbamazepine',
			classes: ['carbamazepine_group'],
			names: [
				'carbamazepine',
				'karbamazepin',
				'Carbamazepin',
				'karbamazepina',
				'carbamazepina',
				'Biston',
				'Neurotop',
				'Tegretol',
				'Tegretal',
				'Timonil',
				'Amizepin'
			],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (oxcarbazepine > carbamazepine).'
				},
				{
					analyte: 'ggt',
					how: 'Enzyme induction raises GGT (and ALP) without liver damage.'
				},
				{
					analyte: 'vitamin_d',
					how: 'Lowers 25-OH vitamin D with long-term use.'
				},
				{
					analyte: 'wbc',
					how: 'Carbamazepine can lower white cells.'
				}
			],
			sources: [
				'SSRI/SNRI and carbamazepine/oxcarbazepine SmPCs section 4.4 (hyponatraemia / SIADH, especially in older people and with diuretics)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)',
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			generic: 'oxcarbazepine',
			classes: ['carbamazepine_group'],
			names: [
				'oxcarbazepine',
				'oxkarbazepin',
				'Oxcarbazepin',
				'okskarbazepina',
				'oxcarbazepina',
				'Trileptal',
				'Timox',
				'Apydan'
			],
			affects: [
				{
					analyte: 'sodium',
					how: 'Hyponatraemia (oxcarbazepine > carbamazepine).'
				},
				{
					analyte: 'ggt',
					how: 'Enzyme induction raises GGT (and ALP) without liver damage.'
				},
				{
					analyte: 'vitamin_d',
					how: 'Lowers 25-OH vitamin D with long-term use.'
				},
				{
					analyte: 'wbc',
					how: 'Carbamazepine can lower white cells.'
				}
			],
			sources: [
				'SSRI/SNRI and carbamazepine/oxcarbazepine SmPCs section 4.4 (hyponatraemia / SIADH, especially in older people and with diuretics)',
				'Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia (ESE/ESICM/ERBP). Eur J Endocrinol 2014;170:G1-G47 (mild 130-135, moderate 125-129, profound < 125 mmol/L)',
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		},
		{
			generic: 'testosterone',
			classes: ['testosterone'],
			names: [
				'testosterone',
				'testosteron',
				'testosterona',
				'Nebido',
				'Testogel',
				'Testim',
				'Tostran',
				'Testavan',
				'Androtop',
				'Omnadren',
				'Reandron',
				'Testex Prolongatum',
				'Itnogen'
			],
			affects: [
				{
					analyte: 'hct',
					how: 'Raises haematocrit (erythrocytosis). Guidelines describe pausing or adjusting treatment above 54%.'
				},
				{
					analyte: 'hgb',
					how: 'Raises haemoglobin.'
				},
				{
					analyte: 'psa',
					how: 'PSA may rise. Guidelines describe a rise > 1.4 ug/L in the first year, or PSA > 4, as a reason for urology referral.'
				},
				{
					analyte: 'hdl',
					how: 'May lower HDL.'
				}
			],
			sources: [
				'Bhasin S et al. Testosterone therapy in men with hypogonadism: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab 2018;103:1715-44 (Hct > 54%: stop until it falls; urology referral if PSA > 4 ng/mL or rise > 1.4 ng/mL within 12 months)'
			]
		},
		{
			generic: 'finasteride',
			classes: ['five_ari'],
			names: [
				'finasteride',
				'finasterid',
				'finasteryd',
				'finasterida',
				'Proscar',
				'Penester',
				'Propecia',
				'Finamed',
				'Adafin',
				'Zasterid'
			],
			affects: [
				{
					analyte: 'psa',
					how: 'Lowers PSA by about 50% after 6 months (also the 1 mg hair-loss dose). Labels describe doubling the value for comparison, and any confirmed rise from the lowest value as a reason for evaluation.'
				}
			],
			sources: [
				'Proscar (finasteride) and Avodart (dutasteride) SmPC section 4.4: PSA falls ~50% within 6 months; double the value for comparison with normal ranges; any confirmed rise from the lowest value warrants evaluation'
			]
		},
		{
			generic: 'dutasteride',
			classes: ['five_ari'],
			names: [
				'dutasteride',
				'dutasterid',
				'dutasteryd',
				'dutasterida',
				'Avodart',
				'Combodart',
				'Duodart',
				'Avidart'
			],
			affects: [
				{
					analyte: 'psa',
					how: 'Lowers PSA by about 50% after 6 months (also the 1 mg hair-loss dose). Labels describe doubling the value for comparison, and any confirmed rise from the lowest value as a reason for evaluation.'
				}
			],
			sources: [
				'Proscar (finasteride) and Avodart (dutasteride) SmPC section 4.4: PSA falls ~50% within 6 months; double the value for comparison with normal ranges; any confirmed rise from the lowest value warrants evaluation'
			]
		},
		{
			generic: 'warfarin',
			classes: ['vka'],
			names: [
				'warfarin',
				'warfaryna',
				'warfarina',
				'Warfarin Orion',
				'Coumadin',
				'Warfin',
				'Aldocumar'
			],
			affects: [
				{
					analyte: 'inr',
					how: 'Prolongs INR (intended; usual target 2-3). Guidelines describe INR > 5 as a reason for same-day advice.'
				},
				{
					analyte: 'hgb',
					how: 'Bleeding can lower haemoglobin.'
				}
			],
			sources: [
				'Keeling D et al. Guidelines on oral anticoagulation with warfarin - fourth edition (BSH). Br J Haematol 2011;154:311-24 (INR >= 5 without bleeding: withhold 1-2 doses; target usually 2.5, range 2-3)'
			]
		},
		{
			generic: 'phenprocoumon',
			classes: ['vka'],
			names: [
				'phenprocoumon',
				'fenprokumon',
				'fenprocumón',
				'Marcumar',
				'Falithrom',
				'Phenpro-ratiopharm'
			],
			affects: [
				{
					analyte: 'inr',
					how: 'As warfarin.'
				}
			],
			sources: [
				'Keeling D et al. Guidelines on oral anticoagulation with warfarin - fourth edition (BSH). Br J Haematol 2011;154:311-24 (INR >= 5 without bleeding: withhold 1-2 doses; target usually 2.5, range 2-3)'
			]
		},
		{
			generic: 'acenocoumarol',
			classes: ['vka'],
			names: ['acenocoumarol', 'acenokumarol', 'acenocumarol', 'Acenocumarol WZF', 'Sintrom'],
			affects: [
				{
					analyte: 'inr',
					how: 'As warfarin. Sintrom is the most common anticoagulant in Spain.'
				}
			],
			sources: [
				'Keeling D et al. Guidelines on oral anticoagulation with warfarin - fourth edition (BSH). Br J Haematol 2011;154:311-24 (INR >= 5 without bleeding: withhold 1-2 doses; target usually 2.5, range 2-3)'
			]
		},
		{
			generic: 'apixaban',
			classes: ['doac'],
			names: ['apixaban', 'apiksaban', 'apixabán', 'Eliquis'],
			affects: [
				{
					analyte: 'inr',
					how: 'Can prolong INR/aPTT modestly; INR does not measure their effect.'
				},
				{
					analyte: 'hgb',
					how: 'Bleeding can lower haemoglobin.'
				}
			],
			sources: ['Respective SmPCs (Eliquis, Xarelto, Pradaxa, Lixiana) section 4.4/5.1']
		},
		{
			generic: 'rivaroxaban',
			classes: ['doac'],
			names: ['rivaroxaban', 'riwaroksaban', 'rivaroxabán', 'Xarelto'],
			affects: [
				{
					analyte: 'inr',
					how: 'Can prolong INR/aPTT modestly; INR does not measure their effect.'
				},
				{
					analyte: 'hgb',
					how: 'Bleeding can lower haemoglobin.'
				}
			],
			sources: ['Respective SmPCs (Eliquis, Xarelto, Pradaxa, Lixiana) section 4.4/5.1']
		},
		{
			generic: 'dabigatran',
			classes: ['doac'],
			names: ['dabigatran', 'dabigatrán', 'Pradaxa'],
			affects: [
				{
					analyte: 'inr',
					how: 'Can prolong INR/aPTT modestly; INR does not measure their effect.'
				},
				{
					analyte: 'hgb',
					how: 'Bleeding can lower haemoglobin.'
				}
			],
			sources: ['Respective SmPCs (Eliquis, Xarelto, Pradaxa, Lixiana) section 4.4/5.1']
		},
		{
			generic: 'edoxaban',
			classes: ['doac'],
			names: ['edoxaban', 'edoksaban', 'edoxabán', 'Lixiana', 'Roteas'],
			affects: [
				{
					analyte: 'inr',
					how: 'Can prolong INR/aPTT modestly; INR does not measure their effect.'
				},
				{
					analyte: 'hgb',
					how: 'Bleeding can lower haemoglobin.'
				}
			],
			sources: ['Respective SmPCs (Eliquis, Xarelto, Pradaxa, Lixiana) section 4.4/5.1']
		},
		{
			generic: 'methotrexate',
			classes: ['methotrexate'],
			names: [
				'methotrexate',
				'methotrexát',
				'Methotrexat',
				'metotreksat',
				'metotrexato',
				'Metoject',
				'Methotrexat Ebewe',
				'Trexan',
				'Lantarel',
				'Metex',
				'MTX HEXAL',
				'Metotab',
				'Imeth',
				'Bertanel',
				'Nordimet'
			],
			affects: [
				{
					analyte: 'alt',
					how: 'Transaminase rise; guidelines describe withholding and discussing treatment above 100 U/L.'
				},
				{
					analyte: 'neut_abs',
					how: 'Bone-marrow suppression; guidelines describe withholding and discussing treatment at neutrophils < 1.6.'
				},
				{
					analyte: 'plt',
					how: 'Guidelines describe withholding and discussing treatment at platelets < 140.'
				},
				{
					analyte: 'mcv',
					how: 'MCV rises (folate antagonism); guidelines describe MCV > 105 as a reason for review.'
				},
				{
					analyte: 'creatinine',
					how: 'Guidelines describe a rise > 30% over 12 months as a reason for review (methotrexate is cleared by the kidneys).'
				}
			],
			sources: [
				'Ledingham J et al. BSR and BHPR guideline for the prescription and monitoring of non-biologic DMARDs. Rheumatology 2017;56:865-8 (withhold/discuss if ALT/AST > 100 U/L, neutrophils < 1.6, platelets < 140, creatinine rise > 30% over 12 months)'
			]
		},
		{
			generic: 'oral oestrogens (combined pill with ethinylestradiol/estradiol; oral HRT)',
			classes: ['oral_oestrogen'],
			names: [
				'oral oestrogens (combined pill with ethinylestradiol/estradiol; oral HRT)',
				'ethinylestradiol',
				'estradiol',
				'etynyloestradiol',
				'etinilestradiol',
				'Belara',
				'Jeanine',
				'Lindynette',
				'Yasmin',
				'Zoely',
				'Femoston',
				'Estrofem',
				'Maxim',
				'Valette',
				'Leios',
				'Activelle',
				'Estrifam',
				'Yaz',
				'Diane 35',
				'Progyluton'
			],
			affects: [
				{
					analyte: 'cortisol',
					how: "Raises cortisol-binding globulin, so total cortisol reads high. Guidelines describe stopping it 6 weeks before Cushing's testing where clinically possible."
				},
				{
					analyte: 'tsh',
					how: 'Raises thyroxine-binding globulin. In people on levothyroxine the dose need often rises, so TSH climbs; guidelines describe re-testing TSH ~6-8 weeks after starting oral oestrogen.'
				},
				{
					analyte: 'triglycerides',
					how: 'Can raise triglycerides.'
				},
				{
					analyte: 'testosterone',
					how: 'Raises SHBG, so total testosterone may look normal while free testosterone falls.'
				}
			],
			sources: [
				"Nieman LK et al. The diagnosis of Cushing's syndrome: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab 2008;93:1526-40 (oral oestrogens raise cortisol-binding globulin and total cortisol; stop 6 weeks before testing)",
				'Jonklaas J et al. Guidelines for the treatment of hypothyroidism (American Thyroid Association). Thyroid 2014;24:1670-751'
			]
		},
		{
			generic: 'colecalciferol (vitamin D3)',
			classes: ['vitamin_d'],
			names: [
				'colecalciferol (vitamin D3)',
				'cholekalciferol',
				'Colecalciferol',
				'cholekalcyferol',
				'Vigantol',
				'Vigalex',
				'Vigantoletten',
				'Dekristol',
				'Dekristolmin',
				'Devikap',
				'Juvit D3',
				'D-Vitum',
				'Deltius',
				'Thorens',
				'Videsil',
				'Benferol'
			],
			affects: [
				{
					analyte: 'vitamin_d',
					how: 'Raises 25-OH vitamin D (colecalciferol, and calcifediol strongly). Alfacalcidol and calcitriol act without raising 25-OH D.'
				},
				{
					analyte: 'calcium',
					how: 'Excess raises calcium. Weekly/monthly high-dose products and calcifediol carry the highest risk; calcitriol/alfacalcidol are usually given with calcium monitoring.'
				}
			],
			sources: [
				'Endocrine Society 2011 vitamin D guideline (toxicity > 375 nmol/L; upper safe ~250); Hidroferol (calcifediol) SmPC 4.4 and AEMPS safety communication on calcifediol overdose causing hypercalcaemia'
			]
		},
		{
			generic: 'calcifediol',
			classes: ['vitamin_d'],
			names: ['calcifediol', 'kalcifediol', 'kalcyfediol', 'Hidroferol'],
			affects: [
				{
					analyte: 'vitamin_d',
					how: 'Raises 25-OH vitamin D (colecalciferol, and calcifediol strongly). Alfacalcidol and calcitriol act without raising 25-OH D.'
				},
				{
					analyte: 'calcium',
					how: 'Excess raises calcium. Weekly/monthly high-dose products and calcifediol carry the highest risk; calcitriol/alfacalcidol are usually given with calcium monitoring.'
				}
			],
			sources: [
				'Endocrine Society 2011 vitamin D guideline (toxicity > 375 nmol/L; upper safe ~250); Hidroferol (calcifediol) SmPC 4.4 and AEMPS safety communication on calcifediol overdose causing hypercalcaemia'
			]
		},
		{
			generic: 'alfacalcidol',
			classes: ['vitamin_d'],
			names: [
				'alfacalcidol',
				'alfakalcidol',
				'alfakalcydol',
				'Alpha D3',
				'Bondiol',
				'EinsAlpha',
				'Alfadiol',
				'Etalpha'
			],
			affects: [
				{
					analyte: 'vitamin_d',
					how: 'Raises 25-OH vitamin D (colecalciferol, and calcifediol strongly). Alfacalcidol and calcitriol act without raising 25-OH D.'
				},
				{
					analyte: 'calcium',
					how: 'Excess raises calcium. Weekly/monthly high-dose products and calcifediol carry the highest risk; calcitriol/alfacalcidol are usually given with calcium monitoring.'
				}
			],
			sources: [
				'Endocrine Society 2011 vitamin D guideline (toxicity > 375 nmol/L; upper safe ~250); Hidroferol (calcifediol) SmPC 4.4 and AEMPS safety communication on calcifediol overdose causing hypercalcaemia'
			]
		},
		{
			generic: 'calcitriol',
			classes: ['vitamin_d'],
			names: ['calcitriol', 'kalcitriol', 'kalcytriol', 'Rocaltrol', 'Decostriol'],
			affects: [
				{
					analyte: 'vitamin_d',
					how: 'Raises 25-OH vitamin D (colecalciferol, and calcifediol strongly). Alfacalcidol and calcitriol act without raising 25-OH D.'
				},
				{
					analyte: 'calcium',
					how: 'Excess raises calcium. Weekly/monthly high-dose products and calcifediol carry the highest risk; calcitriol/alfacalcidol are usually given with calcium monitoring.'
				}
			],
			sources: [
				'Endocrine Society 2011 vitamin D guideline (toxicity > 375 nmol/L; upper safe ~250); Hidroferol (calcifediol) SmPC 4.4 and AEMPS safety communication on calcifediol overdose causing hypercalcaemia'
			]
		},
		{
			generic: 'denosumab',
			classes: ['antiresorptive'],
			names: ['denosumab', 'Prolia', 'Xgeva'],
			affects: [
				{
					analyte: 'calcium',
					how: 'Hypocalcaemia, highest risk with CKD and low vitamin D. Product information describes correcting low calcium before starting and checking calcium before each dose.'
				}
			],
			sources: [
				'Prolia (denosumab) SmPC 4.4: hypocalcaemia must be corrected before starting and calcium monitored, especially with severe CKD; EMA DHPC 2014 on severe symptomatic hypocalcaemia'
			]
		},
		{
			generic: 'zoledronic acid',
			classes: ['antiresorptive'],
			names: [
				'zoledronic acid',
				'kyselina zoledronová',
				'Zoledronsäure',
				'kwas zoledronowy',
				'ácido zoledrónico',
				'Aclasta',
				'Zometa'
			],
			affects: [
				{
					analyte: 'calcium',
					how: 'Hypocalcaemia after infusion.'
				},
				{
					analyte: 'creatinine',
					how: 'Can raise creatinine; product information describes a kidney-function cut-off (not given when creatinine clearance is below 35 mL/min).'
				}
			],
			sources: ['Aclasta SmPC section 4.4']
		},
		{
			generic: 'ibuprofen',
			classes: ['nsaid'],
			names: [
				'ibuprofen',
				'ibuprofeno',
				'Ibalgin',
				'Nurofen',
				'Brufen',
				'Dolormin',
				'IbuHEXAL',
				'Ibuflam',
				'Ibuprom',
				'Ibum',
				'MIG',
				'Ibufen',
				'Espidifen',
				'Dalsy',
				'Neobrufen'
			],
			affects: [
				{
					analyte: 'creatinine',
					how: "Reduces kidney blood flow, especially with ACEi/ARB plus a diuretic ('triple whammy') or dehydration."
				},
				{
					analyte: 'potassium',
					how: 'Raises potassium.'
				},
				{
					analyte: 'hgb',
					how: 'GI bleeding can lower haemoglobin / ferritin.'
				}
			],
			sources: [
				'NICE NG203 Chronic kidney disease: assessment and management (2021) - NSAIDs and RAS inhibitors, monitoring'
			]
		},
		{
			generic: 'diclofenac',
			classes: ['nsaid'],
			names: [
				'diclofenac',
				'diklofenak',
				'diclofenaco',
				'Voltaren',
				'Olfen',
				'Dicloreum',
				'Diclac',
				'Naklofen',
				'Dolotren'
			],
			affects: [
				{
					analyte: 'creatinine',
					how: "Reduces kidney blood flow, especially with ACEi/ARB plus a diuretic ('triple whammy') or dehydration."
				},
				{
					analyte: 'potassium',
					how: 'Raises potassium.'
				},
				{
					analyte: 'hgb',
					how: 'GI bleeding can lower haemoglobin / ferritin.'
				}
			],
			sources: [
				'NICE NG203 Chronic kidney disease: assessment and management (2021) - NSAIDs and RAS inhibitors, monitoring'
			]
		},
		{
			generic: 'naproxen',
			classes: ['nsaid'],
			names: ['naproxen', 'naproksen', 'naproxeno', 'Nalgesin', 'Aleve', 'Naprosyn', 'Antalgin'],
			affects: [
				{
					analyte: 'creatinine',
					how: "Reduces kidney blood flow, especially with ACEi/ARB plus a diuretic ('triple whammy') or dehydration."
				},
				{
					analyte: 'potassium',
					how: 'Raises potassium.'
				},
				{
					analyte: 'hgb',
					how: 'GI bleeding can lower haemoglobin / ferritin.'
				}
			],
			sources: [
				'NICE NG203 Chronic kidney disease: assessment and management (2021) - NSAIDs and RAS inhibitors, monitoring'
			]
		},
		{
			generic: 'dexketoprofen / ketoprofen',
			classes: ['nsaid'],
			names: [
				'dexketoprofen / ketoprofen',
				'dexketoprofen',
				'ketoprofen',
				'deksketoprofen',
				'dexketoprofeno',
				'ketoprofeno',
				'Ketonal',
				'Dexak',
				'Enantyum'
			],
			affects: [
				{
					analyte: 'creatinine',
					how: "Reduces kidney blood flow, especially with ACEi/ARB plus a diuretic ('triple whammy') or dehydration."
				},
				{
					analyte: 'potassium',
					how: 'Raises potassium.'
				},
				{
					analyte: 'hgb',
					how: 'GI bleeding can lower haemoglobin / ferritin.'
				}
			],
			sources: [
				'NICE NG203 Chronic kidney disease: assessment and management (2021) - NSAIDs and RAS inhibitors, monitoring'
			]
		},
		{
			generic: 'etoricoxib / celecoxib',
			classes: ['nsaid'],
			names: [
				'etoricoxib / celecoxib',
				'etorikoxib',
				'celekoxib',
				'Etoricoxib',
				'Celecoxib',
				'etorykoksyb',
				'celekoksyb',
				'Arcoxia',
				'Celebrex'
			],
			affects: [
				{
					analyte: 'creatinine',
					how: "Reduces kidney blood flow, especially with ACEi/ARB plus a diuretic ('triple whammy') or dehydration."
				},
				{
					analyte: 'potassium',
					how: 'Raises potassium.'
				},
				{
					analyte: 'hgb',
					how: 'GI bleeding can lower haemoglobin / ferritin.'
				}
			],
			sources: [
				'NICE NG203 Chronic kidney disease: assessment and management (2021) - NSAIDs and RAS inhibitors, monitoring'
			]
		},
		{
			generic: 'insulin (all types)',
			classes: ['insulin_secretagogue'],
			names: [
				'insulin (all types)',
				'inzulin',
				'Insulin',
				'insulina',
				'Lantus',
				'Toujeo',
				'Tresiba',
				'Abasaglar',
				'Levemir',
				'NovoRapid',
				'Humalog',
				'Apidra',
				'Fiasp',
				'Actrapid',
				'Humulin',
				'Insuman',
				'Mixtard',
				'Huminsulin',
				'Gensulin',
				'Polhumin',
				'Humulina'
			],
			affects: [
				{
					analyte: 'glucose',
					how: 'Hypoglycaemia risk.'
				},
				{
					analyte: 'insulin',
					how: 'Exogenous insulin makes HOMA-IR and insulin levels uninterpretable.'
				}
			],
			sources: [
				'ADA Standards of Care 2026, Section 6 Glycemic Goals and Hypoglycemia (level 1 < 3.9 mmol/L, level 2 < 3.0 mmol/L)'
			]
		},
		{
			generic: 'gliclazide',
			classes: ['insulin_secretagogue'],
			names: [
				'gliclazide',
				'gliklazid',
				'Gliclazid',
				'gliklazyd',
				'gliclazida',
				'Diaprel MR',
				'Gliclada',
				'Diazidan',
				'Diamicron'
			],
			affects: [
				{
					analyte: 'glucose',
					how: 'Hypoglycaemia risk, especially with reduced kidney function or in older people.'
				}
			],
			sources: [
				'ADA Standards of Care 2026, Section 6 Glycemic Goals and Hypoglycemia (level 1 < 3.9 mmol/L, level 2 < 3.0 mmol/L)'
			]
		},
		{
			generic: 'glimepiride',
			classes: ['insulin_secretagogue'],
			names: [
				'glimepiride',
				'glimepirid',
				'glimepiryd',
				'glimepirida',
				'Amaryl',
				'Glibetic',
				'Pemidal',
				'Roname'
			],
			affects: [
				{
					analyte: 'glucose',
					how: 'Hypoglycaemia risk, especially with reduced kidney function or in older people.'
				}
			],
			sources: [
				'ADA Standards of Care 2026, Section 6 Glycemic Goals and Hypoglycemia (level 1 < 3.9 mmol/L, level 2 < 3.0 mmol/L)'
			]
		},
		{
			generic: 'empagliflozin',
			classes: ['sglt2'],
			names: [
				'empagliflozin',
				'empagliflozyna',
				'empagliflozina',
				'Jardiance',
				'Synjardy',
				'Glyxambi'
			],
			affects: [
				{
					analyte: 'egfr',
					how: 'Expected initial eGFR dip (often 3-5 mL/min, sometimes up to ~30%) in the first weeks. This protects the kidneys and is not by itself a sign of decline.'
				},
				{
					analyte: 'hct',
					how: 'Raises haematocrit slightly.'
				},
				{
					analyte: 'glucose',
					how: 'Glucose in urine; blood ketones can rise (euglycaemic ketoacidosis rarely).'
				}
			],
			sources: [
				'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD. Kidney Int 2024;105(4S):S117-S314',
				'Jardiance / Forxiga SmPC section 4.4/4.8'
			]
		},
		{
			generic: 'dapagliflozin',
			classes: ['sglt2'],
			names: ['dapagliflozin', 'dapagliflozyna', 'dapagliflozina', 'Forxiga', 'Xigduo', 'Qtern'],
			affects: [
				{
					analyte: 'egfr',
					how: 'Expected initial eGFR dip (often 3-5 mL/min, sometimes up to ~30%) in the first weeks. This protects the kidneys and is not by itself a sign of decline.'
				},
				{
					analyte: 'hct',
					how: 'Raises haematocrit slightly.'
				},
				{
					analyte: 'glucose',
					how: 'Glucose in urine; blood ketones can rise (euglycaemic ketoacidosis rarely).'
				}
			],
			sources: [
				'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD. Kidney Int 2024;105(4S):S117-S314',
				'Jardiance / Forxiga SmPC section 4.4/4.8'
			]
		}
	],
	trends: [
		{
			id: 'egfr_rapid_decline',
			analyte: 'egfr',
			title: 'Kidney function (eGFR) falling quickly',
			severity: 'attention',
			shape: 'slope_per_year',
			below: -5,
			minReadings: 3,
			minSpanDays: 365,
			maxSpanDays: 1095,
			says: 'Kidney function (eGFR) has been falling by more than 5 points a year, which kidney guidelines describe as rapid decline.',
			sources: [
				'KDIGO 2012 CKD guideline, ch. 2.1 (progression: decline in G category with >=25% eGFR fall; rapid progression = sustained decline >5 mL/min/1.73m2/year)',
				'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD. Kidney Int 2024;105(4S):S117-S314'
			]
		},
		{
			id: 'egfr_certain_drift',
			analyte: 'egfr',
			title: 'Kidney function (eGFR) fell by a quarter or more',
			severity: 'attention',
			shape: 'relative_change',
			from: 'baseline',
			below: -0.25,
			minReadings: 2,
			minSpanDays: 90,
			maxSpanDays: 365,
			says: 'Kidney function (eGFR) has fallen by a quarter or more within a year. Guidelines treat a sustained fall this size as a real change rather than normal day-to-day variation, so it is usually re-checked.',
			sources: [
				'KDIGO 2012 CKD guideline, ch. 2.1 (progression: decline in G category with >=25% eGFR fall; rapid progression = sustained decline >5 mL/min/1.73m2/year)',
				'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD. Kidney Int 2024;105(4S):S117-S314'
			]
		},
		{
			id: 'creatinine_rise_after_raasi',
			analyte: 'creatinine',
			title: 'Creatinine up since starting a blood-pressure medicine',
			severity: 'attention',
			shape: 'relative_change',
			from: 'baseline',
			above: 0.3,
			minReadings: 2,
			minSpanDays: 1,
			maxSpanDays: 28,
			medication: {
				anyOf: ['acei', 'arb', 'arni']
			},
			says: 'Creatinine rose by more than 30% within 4 weeks of starting or increasing an ACE inhibitor or ARB. A small rise is expected and harmless, but above 30% guidelines describe a review by the prescriber, who decides on any change rather than the medicine being stopped alone.',
			sources: [
				'KDIGO 2024 Practice Point 3.6.4: continue ACEi/ARB unless serum creatinine rises >30% within 4 weeks of starting or increasing dose; check creatinine and K within 2-4 weeks'
			]
		},
		{
			id: 'creatinine_rise_on_methotrexate',
			analyte: 'creatinine',
			title: 'Creatinine rising on methotrexate',
			severity: 'attention',
			shape: 'relative_change',
			from: 'baseline',
			above: 0.3,
			minReadings: 2,
			minSpanDays: 30,
			maxSpanDays: 365,
			medication: {
				anyOf: ['methotrexate']
			},
			says: 'Creatinine has risen by more than 30% within a year while taking methotrexate, which the kidneys clear. Monitoring guidelines describe the prescriber reviewing a rise like this.',
			sources: [
				'Ledingham J et al. BSR and BHPR guideline for the prescription and monitoring of non-biologic DMARDs. Rheumatology 2017;56:865-8 (withhold/discuss if ALT/AST > 100 U/L, neutrophils < 1.6, platelets < 140, creatinine rise > 30% over 12 months)'
			]
		},
		{
			id: 'hba1c_crossed_prediabetes',
			analyte: 'hba1c',
			title: 'HbA1c has crossed into the prediabetes range',
			severity: 'info',
			shape: 'crosses',
			threshold: 39,
			direction: 'up',
			minReadings: 2,
			minSpanDays: 90,
			says: "HbA1c has moved from the normal range into the 'prediabetes' range. This is the stage where lifestyle changes help most.",
			sources: [
				'American Diabetes Association. Standards of Care in Diabetes-2026, Section 2 Diagnosis and Classification (Diabetes Care 2026;49 Suppl 1; doi 10.2337/dc26-S002): diabetes A1C >= 48 mmol/mol or FPG >= 7.0; prediabetes A1C 39-47 or FPG 5.6-6.9; two abnormal results from different tests at the same time, or the same test on two occasions',
				'NICE PH38 Type 2 diabetes: prevention in people at high risk (HbA1c 42-47 mmol/mol or FPG 6.1-6.9 mmol/L = high risk)'
			]
		},
		{
			id: 'ferritin_falling',
			analyte: 'ferritin',
			title: 'Ferritin falling',
			severity: 'info',
			shape: 'relative_change',
			from: 'baseline',
			below: -0.5,
			minReadings: 2,
			minSpanDays: 180,
			says: 'Ferritin (iron stores) has fallen by half or more over several months. A steady fall usually has a reason (diet, periods, blood loss, poor absorption), and doctors often look for it even while the value is still in range.',
			sources: [
				'WHO guideline on use of ferritin concentrations to assess iron status in individuals and populations (2020): < 15 ug/L in apparently healthy individuals aged >= 5; < 70 ug/L adults with infection or inflammation',
				'Snook J et al. British Society of Gastroenterology guidelines for the management of iron deficiency anaemia in adults. Gut 2021;70:2030-51'
			]
		},
		{
			id: 'hgb_drop',
			analyte: 'hgb',
			title: 'Haemoglobin dropped',
			severity: 'attention',
			shape: 'relative_change',
			from: 'previous',
			below: -0.15,
			minReadings: 2,
			minSpanDays: 1,
			maxSpanDays: 90,
			says: 'Haemoglobin has dropped by about 15% or more since the previous test, within 3 months. Doctors usually look into a fall this size.',
			sources: [
				'Schulman S, Kearon C (ISTH). Definition of major bleeding in clinical investigations of antihemostatic medicinal products. J Thromb Haemost 2005;3:692-4 (Hb fall >= 20 g/L)'
			]
		},
		{
			id: 'hgb_drop_on_anticoagulant',
			analyte: 'hgb',
			title: 'Haemoglobin dropped on a blood thinner',
			severity: 'prompt',
			shape: 'relative_change',
			from: 'previous',
			below: -0.15,
			minReadings: 2,
			minSpanDays: 1,
			maxSpanDays: 90,
			medication: {
				anyOf: ['vka', 'doac']
			},
			says: 'A blood thinner is on the medicine list and haemoglobin has dropped by about 15% or more since the previous test, within 3 months, which can be a sign of hidden bleeding. Doctors regard this drop as significant, and black stools, vomiting blood or feeling faint alongside it as a sign of a more serious picture.',
			sources: [
				'Schulman S, Kearon C (ISTH). Definition of major bleeding in clinical investigations of antihemostatic medicinal products. J Thromb Haemost 2005;3:692-4 (Hb fall >= 20 g/L)',
				'Keeling D et al. Guidelines on oral anticoagulation with warfarin - fourth edition (BSH). Br J Haematol 2011;154:311-24 (INR >= 5 without bleeding: withhold 1-2 doses; target usually 2.5, range 2-3)'
			]
		},
		{
			id: 'psa_velocity',
			analyte: 'psa',
			title: 'PSA rising quickly',
			severity: 'info',
			shape: 'slope_per_year',
			above: 0.75,
			minReadings: 3,
			minSpanDays: 540,
			unlessMedication: ['five_ari', 'testosterone'],
			says: 'PSA has been rising by more than 0.75 a year over several tests. PSA rises naturally with age and prostate size and after cycling or infection, and guidelines put limited weight on speed alone, though it is usually noted at the next routine visit.',
			sources: [
				'Carter HB et al. Longitudinal evaluation of prostate-specific antigen levels in men with and without prostate disease. JAMA 1992;267:2215-20 (PSA velocity > 0.75 ug/L/year over >= 3 readings in ~18 months)',
				'EAU-EANM-ESTRO-ESUR-ISUP-SIOG Guidelines on Prostate Cancer (2024/2025): PSA velocity and doubling time add little to screening decisions; repeat a raised PSA after a few weeks before acting'
			]
		},
		{
			id: 'psa_rise_on_5ari',
			analyte: 'psa',
			title: 'PSA rising on finasteride or dutasteride',
			severity: 'attention',
			shape: 'consecutive',
			count: 2,
			direction: 'up',
			minReadings: 3,
			minSpanDays: 30,
			medication: {
				anyOf: ['five_ari']
			},
			says: 'Finasteride or dutasteride is on the medicine list; these keep PSA low, and PSA has gone up on two tests in a row. The labels describe looking into any confirmed rise from the lowest value on treatment.',
			sources: [
				'Proscar (finasteride) and Avodart (dutasteride) SmPC section 4.4: PSA falls ~50% within 6 months; double the value for comparison with normal ranges; any confirmed rise from the lowest value warrants evaluation'
			]
		},
		{
			id: 'vitamin_b12_falling_on_metformin',
			analyte: 'vitamin_b12',
			title: 'Vitamin B12 falling on metformin',
			severity: 'info',
			shape: 'relative_change',
			from: 'baseline',
			below: -0.25,
			minReadings: 2,
			minSpanDays: 180,
			medication: {
				anyOf: ['metformin']
			},
			says: 'B12 has been drifting down while taking metformin, a known effect. Further testing or a supplement are the options doctors commonly consider.',
			sources: [
				'MHRA Drug Safety Update June 2022: metformin and reduced vitamin B12 levels - new advice for monitoring patients at risk (EU PRAC/CMDh SmPC update 2022)',
				'NICE NG239 Vitamin B12 deficiency in over 16s: diagnosis and management (2024): total B12 in the indeterminate zone (about 180-350 ng/L, ~133-258 pmol/L) needs active B12 or MMA'
			]
		},
		{
			id: 'egfr_below_60_persistent',
			analyte: 'egfr',
			title: 'Kidney function (eGFR) below 60 for over 3 months',
			severity: 'attention',
			shape: 'persistent',
			below: 60,
			minReadings: 2,
			minSpanDays: 90,
			says: 'Kidney function (eGFR) has stayed below 60 for more than 3 months, the time point kidney guidelines use for long-term kidney disease. A urine albumin test usually comes next.',
			sources: [
				'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD. Kidney Int 2024;105(4S):S117-S314'
			]
		},
		{
			id: 'hba1c_diabetes_confirmed',
			analyte: 'hba1c',
			title: 'HbA1c in the diabetes range on two tests',
			severity: 'attention',
			shape: 'persistent',
			atLeast: 48,
			minReadings: 2,
			minSpanDays: 1,
			maxSpanDays: 365,
			says: "HbA1c has been in the diabetes range on two separate tests. Guidelines look for two results like this, or two different tests that agree, before drawing a conclusion. A doctor's visit is the usual next step after two results like these.",
			sources: [
				'American Diabetes Association. Standards of Care in Diabetes-2026, Section 2 Diagnosis and Classification (Diabetes Care 2026;49 Suppl 1; doi 10.2337/dc26-S002): diabetes A1C >= 48 mmol/mol or FPG >= 7.0; prediabetes A1C 39-47 or FPG 5.6-6.9; two abnormal results from different tests at the same time, or the same test on two occasions'
			]
		},
		{
			id: 'fasting_glucose_confirmed',
			analyte: 'glucose',
			title: 'Glucose 7.0 or more on two days',
			severity: 'attention',
			shape: 'persistent',
			atLeast: 7.0,
			minReadings: 2,
			minSpanDays: 1,
			maxSpanDays: 365,
			says: "Glucose has been 7.0 or more on two separate days. If both were fasting samples, that is in the diabetes range by the guidelines' measure; a sample after eating reads higher. A doctor's visit is the usual next step after results like these.",
			sources: [
				'American Diabetes Association. Standards of Care in Diabetes-2026, Section 2 Diagnosis and Classification (Diabetes Care 2026;49 Suppl 1; doi 10.2337/dc26-S002): diabetes A1C >= 48 mmol/mol or FPG >= 7.0; prediabetes A1C 39-47 or FPG 5.6-6.9; two abnormal results from different tests at the same time, or the same test on two occasions'
			]
		},
		{
			id: 'psa_rise_on_testosterone',
			analyte: 'psa',
			title: 'PSA up by more than 1.4 on testosterone',
			severity: 'attention',
			shape: 'change',
			from: 'baseline',
			above: 1.4,
			minReadings: 2,
			minSpanDays: 30,
			maxSpanDays: 365,
			medication: {
				anyOf: ['testosterone']
			},
			says: 'PSA has risen by more than 1.4 since before testosterone treatment started, within its first year. Endocrine guidelines describe a urology opinion at this point.',
			sources: [
				'Bhasin S et al. Testosterone therapy in men with hypogonadism: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab 2018;103:1715-44 (Hct > 54%: stop until it falls; urology referral if PSA > 4 ng/mL or rise > 1.4 ng/mL within 12 months)'
			]
		},
		{
			id: 'calcium_repeatedly_high',
			analyte: 'calcium_corrected',
			title: 'Adjusted calcium 2.6 or more on two tests',
			severity: 'attention',
			shape: 'persistent',
			atLeast: 2.6,
			minReadings: 2,
			minSpanDays: 1,
			says: 'Calcium (adjusted for albumin) has been 2.6 or more on two separate tests. UK guidance describes a parathyroid hormone (PTH) test as the usual next step at this point.',
			sources: [
				'NICE NG132 Hyperparathyroidism (primary): diagnosis, assessment and initial management (2019): measure PTH if albumin-adjusted calcium is 2.6 mmol/L or above on two occasions'
			]
		},
		{
			id: 'tsh_above_10_repeated',
			analyte: 'tsh',
			title: 'TSH 10 or more, 3 months apart',
			severity: 'attention',
			shape: 'persistent',
			atLeast: 10,
			minReadings: 2,
			minSpanDays: 90,
			unlessMedication: ['thyroid_hormone'],
			says: 'TSH has been 10 or more on tests at least 3 months apart. UK guidance describes this as the point where levothyroxine treatment is usually discussed.',
			sources: [
				'NICE NG145 Thyroid disease: assessment and management (2019)',
				'Pearce SHS et al. 2013 ETA Guideline: Management of subclinical hypothyroidism. Eur Thyroid J 2013;2:215-28'
			]
		},
		{
			id: 'eosinophils_persistently_high',
			analyte: 'eos_abs',
			title: 'Eosinophils clearly raised a month apart',
			severity: 'attention',
			shape: 'persistent',
			atLeast: 1.5,
			minReadings: 2,
			minSpanDays: 30,
			says: 'Eosinophils (white cells involved in allergy and parasites) have been clearly raised on two tests a month or more apart. Doctors usually look for a cause at this level.',
			sources: [
				'Valent P et al. Contemporary consensus proposal on criteria and classification of eosinophilic disorders (ICOG-EO). J Allergy Clin Immunol 2012;130:607-12; Butt NM et al. BSH guideline for the investigation and management of eosinophilia. Br J Haematol 2017;176:553-72 (hypereosinophilia >= 1.5 x10^9/L on two occasions >= 1 month apart)'
			]
		},
		{
			id: 'lymphocytes_persistently_high',
			analyte: 'lymph_abs',
			title: 'Lymphocytes above 5 for over 3 months',
			severity: 'attention',
			shape: 'persistent',
			above: 5.0,
			minReadings: 2,
			minSpanDays: 90,
			ageFrom: 18,
			says: 'Lymphocytes have stayed above 5 for three months or more. After an infection they usually settle, so doctors often look further at a persistent rise, with a blood film as the usual next step.',
			sources: [
				'Hallek M et al. iwCLL guidelines for diagnosis, indications for treatment, response assessment and supportive management of CLL. Blood 2018;131:2745-60 (>= 5 x10^9/L clonal B lymphocytes); BSH CLL guideline 2018'
			]
		},
		{
			id: 'alt_persistently_high',
			analyte: 'alt',
			title: 'ALT above range for over 6 months',
			severity: 'attention',
			shape: 'persistent',
			outside: 'high',
			minReadings: 2,
			minSpanDays: 180,
			says: 'ALT has stayed above range for more than 6 months. Liver guidelines describe looking for a cause (fatty liver, alcohol, viruses, medicines, iron) whatever the level.',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		}
	],
	outside: [
		{
			key: 'wbc',
			low: {
				title: 'White cells below range',
				says: 'A mildly low white cell count is common after a viral infection and in some healthy people, including many of African or Middle Eastern ancestry, who simply run lower. Some medicines (for example antithyroid drugs, some antibiotics, chemotherapy and immune-suppressing drugs) and low B12 or folate can also lower it. Doctors usually look at which type of white cell is low, especially neutrophils, and repeat the count.',
				severity: 'attention',
				critical: {
					from: 2.0,
					to: 1.0
				},
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Neutropenia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507702/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2 (incl. ICSH 2016 survey modes, CAP, Croatia), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2, row ICSH-2016 (n=384 labs, most common threshold; from Keng TB et al. Int J Lab Hematol 2016;38:457-71), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/'
				]
			},
			high: {
				title: 'White cells above range',
				says: 'A raised white cell count is most often the body reacting to an infection or inflammation. Smoking, stress, hard exercise, pregnancy, obesity and steroid tablets (such as prednisone) also push it up. Doctors usually look at which type of white cell is raised and repeat the count once any illness has passed.',
				severity: 'attention',
				critical: {
					from: 30,
					to: 50
				},
				sources: [
					'StatPearls: Leukocytosis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK560882/',
					'StatPearls: Neutrophilia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK570571/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2 (incl. ICSH 2016 survey modes, CAP, Croatia), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2, row ICSH-2016 (n=384 labs, most common threshold; from Keng TB et al. Int J Lab Hematol 2016;38:457-71), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/'
				]
			}
		},
		{
			key: 'rbc',
			low: {
				title: 'Red cell count below range',
				says: 'A low red cell count usually goes with low haemoglobin and points the same way: possible anaemia, for example from iron loss, low B12 or folate, kidney disease or long-term inflammation. Pregnancy lowers it naturally because the blood is more diluted. Doctors read it together with haemoglobin and the red cell size (MCV) and often check iron stores.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK499994/'
				]
			},
			high: {
				title: 'Red cell count above range',
				says: 'A high red cell count often comes with dehydration, smoking or living at altitude. A high count with small red cells (low MCV) and normal iron can be a harmless inherited trait such as thalassaemia carrier status. If haemoglobin and haematocrit are high too, doctors usually repeat the test and may look for causes of extra red cell production.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Polycythemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK526081/'
				]
			}
		},
		{
			key: 'hgb',
			low: {
				title: 'Haemoglobin below range',
				says: 'Low haemoglobin is known as anaemia, which can cause tiredness and breathlessness. The most common cause is iron deficiency (heavy periods, blood loss from the gut, diet); others include low B12 or folate, kidney disease and long-term inflammation. Pregnancy lowers haemoglobin a little. Doctors usually check ferritin, the red cell size (MCV), B12 and folate, and ask about blood loss.',
				severity: 'attention',
				critical: {
					from: 70,
					to: 60
				},
				sources: [
					'StatPearls: Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK499994/',
					'StatPearls: Iron-Deficiency Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK448065/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2 (incl. ICSH 2016 survey modes, CAP, Croatia), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2, row ICSH-2016 (n=384 labs, most common threshold; from Keng TB et al. Int J Lab Hematol 2016;38:457-71), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/'
				]
			},
			high: {
				title: 'Haemoglobin above range',
				says: 'A raised haemoglobin is often due to dehydration (a concentrated sample), smoking, living at altitude, sleep apnoea, or testosterone treatment. Less often the bone marrow makes too many red cells on its own. Doctors usually repeat the test when well hydrated and look at haematocrit and the rest of the count.',
				severity: 'attention',
				critical: {
					from: 199,
					to: 200
				},
				sources: [
					'StatPearls: Polycythemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK526081/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2 (incl. ICSH 2016 survey modes, CAP, Croatia), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2, row ICSH-2016 (n=384 labs, most common threshold; from Keng TB et al. Int J Lab Hematol 2016;38:457-71), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/'
				]
			}
		},
		{
			key: 'hct',
			low: {
				title: 'Haematocrit below range',
				says: 'Haematocrit is the share of the blood made up of red cells, so a low value usually goes with anaemia and moves together with haemoglobin. Pregnancy and a drip of fluids before the sample dilute the blood and lower it. Doctors read it with haemoglobin and the red cell indices and look for the cause of any anaemia.',
				severity: 'attention',
				critical: {
					from: 20,
					to: 18
				},
				sources: [
					'StatPearls: Hematocrit. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK542276/',
					'StatPearls: Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK499994/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			},
			high: {
				title: 'Haematocrit above range',
				says: 'A high haematocrit is often from dehydration, smoking, altitude or testosterone treatment, and a repeat test when well hydrated is often normal. If it stays high, doctors look for conditions that make the body produce more red cells, or that the marrow overproduces them.',
				severity: 'attention',
				critical: {
					from: 60,
					to: 61
				},
				sources: [
					'StatPearls: Hematocrit. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK542276/',
					'StatPearls: Polycythemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK526081/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'mcv',
			low: {
				title: 'Red cells smaller than usual (MCV low)',
				says: 'Small red cells are most often a sign of iron deficiency, even before haemoglobin falls. A common harmless alternative is an inherited thalassaemia trait, where the red cell count is often high and iron is normal. Doctors usually check ferritin and, if iron is normal, may test for thalassaemia.',
				severity: 'attention',
				sources: [
					'StatPearls: Mean Corpuscular Volume. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK545275/',
					'StatPearls: Iron-Deficiency Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK448065/',
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			},
			high: {
				title: 'Red cells larger than usual (MCV high)',
				says: 'Large red cells are often linked to alcohol, low vitamin B12 or folate, an underactive thyroid, liver disease, or medicines such as methotrexate, hydroxyurea and some HIV and seizure drugs. Pregnancy and a recent bleed (young red cells are larger) can raise it a little. Doctors usually check B12, folate, liver tests and TSH.',
				severity: 'attention',
				sources: [
					'StatPearls: Mean Corpuscular Volume. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK545275/',
					'StatPearls: Vitamin B12 Deficiency. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK441923/',
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			}
		},
		{
			key: 'mch',
			low: {
				title: 'Haemoglobin per red cell below range (MCH low)',
				says: 'A low MCH means each red cell carries less haemoglobin, and it usually goes with small red cells (low MCV). The common causes are iron deficiency and inherited thalassaemia trait. Doctors read it alongside MCV and ferritin.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Mean Corpuscular Volume. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK545275/',
					'StatPearls: Iron-Deficiency Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK448065/'
				]
			},
			high: {
				title: 'Haemoglobin per red cell above range (MCH high)',
				says: 'A high MCH usually goes with large red cells (high MCV) and has the same causes: alcohol, low B12 or folate, thyroid or liver problems, or some medicines. On its own and only slightly raised it rarely matters. Doctors read it alongside MCV.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Mean Corpuscular Volume. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK545275/'
				]
			}
		},
		{
			key: 'mchc',
			low: {
				title: 'Haemoglobin concentration in red cells below range (MCHC low)',
				says: 'A slightly low MCHC on its own is common and usually of little consequence. A clearly low MCHC (pale red cells) is most often seen with iron deficiency or thalassaemia trait. Doctors read it alongside MCV and ferritin.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Iron-Deficiency Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK448065/'
				]
			},
			high: {
				title: 'Haemoglobin concentration in red cells above range (MCHC high)',
				says: 'A high MCHC is most often a measuring artefact, for example from fatty (lipaemic) blood after a meal, a damaged (haemolysed) sample or clumping of red cells in the cold. Less often it reflects red cells that are rounder than usual, as in hereditary spherocytosis. Doctors usually repeat the count before reading much into it.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			}
		},
		{
			key: 'rdw',
			low: null,
			high: {
				title: 'Red cell sizes vary more than usual (RDW high)',
				says: 'A high RDW means the red cells are of mixed sizes. It is often seen early in iron, B12 or folate deficiency, after a bleed or recent treatment when new cells are being made, and in mixed anaemias. On its own with normal haemoglobin it is usually of little consequence; doctors read it with MCV and ferritin.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Iron-Deficiency Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK448065/'
				]
			}
		},
		{
			key: 'plt',
			low: {
				title: 'Platelets below range',
				says: 'Mildly low platelets are common and often harmless: platelets can clump in the tube and be undercounted, and counts drop during viral infections, in pregnancy and with heavy alcohol use. Other causes include medicines, an enlarged spleen, liver disease and immune conditions. Doctors usually repeat the count (sometimes in a different tube) and look at the trend.',
				severity: 'attention',
				critical: {
					from: 50,
					to: 20
				},
				sources: [
					'StatPearls: Thrombocytopenia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK542208/',
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2, row ICSH-2016 (n=384 labs, most common threshold; from Keng TB et al. Int J Lab Hematol 2016;38:457-71), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/'
				]
			},
			high: {
				title: 'Platelets above range',
				says: 'Raised platelets are usually a reaction to something else: infection, inflammation, iron deficiency, recent bleeding or surgery, or after the spleen has been removed. Less often the bone marrow makes too many on its own. Doctors usually check iron and CRP and repeat the count after a few weeks.',
				severity: 'attention',
				critical: {
					from: 1000,
					to: 1000
				},
				sources: [
					'StatPearls: Secondary Thrombocytosis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK560810/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2 (incl. ICSH 2016 survey modes, CAP, Croatia), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Yang D et al. An evaluation of adult critical result policies in haematology. Ann Transl Med 2019;7:47, Table 2, row ICSH-2016 (n=384 labs, most common threshold; from Keng TB et al. Int J Lab Hematol 2016;38:457-71), https://pmc.ncbi.nlm.nih.gov/articles/PMC6389582/'
				]
			}
		},
		{
			key: 'mpv',
			low: {
				title: 'Platelets smaller than usual (MPV low)',
				says: 'A low mean platelet volume on its own is rarely meaningful. It is sometimes seen when the bone marrow is making fewer platelets, and the value varies with the analyser and how long the sample stood. Doctors usually only read it together with the platelet count.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Thrombocytopenia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK542208/'
				]
			},
			high: {
				title: 'Platelets larger than usual (MPV high)',
				says: 'Larger platelets are usually young platelets, seen when the body is replacing platelets quickly, for example when they are used up or destroyed. The value also rises the longer a sample stands before testing. It mainly matters if the platelet count is also abnormal; doctors read the two together.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Thrombocytopenia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK542208/'
				]
			}
		},
		{
			key: 'neut_pct',
			low: {
				title: 'Neutrophil share below range',
				says: 'The percentage only shows the mix of white cells, so a low neutrophil share often just means another type (usually lymphocytes, for example during a viral infection) makes up more. What matters is the absolute neutrophil count. Doctors look at the absolute numbers rather than the percentages.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Neutropenia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507702/'
				]
			},
			high: {
				title: 'Neutrophil share above range',
				says: 'A high neutrophil share is common with bacterial infections, inflammation, stress, hard exercise and steroid tablets. The percentage alone says little; the absolute neutrophil count and the total white cell count matter more. Doctors look at the absolute numbers.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Neutrophilia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK570571/'
				]
			}
		},
		{
			key: 'neut_abs',
			low: {
				title: 'Neutrophils below range',
				says: 'Neutrophils are the white cells that fight bacteria. A mildly low count is common after viral infections and in some healthy people, especially of African or Middle Eastern ancestry, who normally run lower. Medicines (for example antithyroid drugs, some antibiotics, clozapine, chemotherapy) and low B12 or folate can lower it. Doctors usually repeat the count and review medicines.',
				severity: 'attention',
				critical: {
					from: 0.5,
					to: 0.5
				},
				sources: [
					'StatPearls: Neutropenia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507702/',
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			},
			high: {
				title: 'Neutrophils above range',
				says: 'A raised neutrophil count is most often a reaction to bacterial infection or inflammation. Smoking, stress, hard exercise, pregnancy, obesity and steroid tablets also raise it. Doctors usually repeat the count once any illness has passed and check CRP.',
				severity: 'info',
				sources: [
					'StatPearls: Neutrophilia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK570571/',
					'StatPearls: Leukocytosis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK560882/'
				]
			}
		},
		{
			key: 'lymph_pct',
			low: {
				title: 'Lymphocyte share below range',
				says: 'A low lymphocyte share often just reflects more neutrophils, as during a bacterial infection or stress. The absolute lymphocyte count matters more than the percentage. Doctors look at the absolute numbers.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			},
			high: {
				title: 'Lymphocyte share above range',
				says: 'A high lymphocyte share is common during and after viral infections, and it can also simply reflect a low neutrophil count. The absolute lymphocyte count matters more than the percentage. Doctors look at the absolute numbers.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Lymphocytosis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK549819/'
				]
			}
		},
		{
			key: 'lymph_abs',
			low: {
				title: 'Lymphocytes below range',
				says: 'A low lymphocyte count is common during acute illness, stress, after surgery and with steroid tablets, and it usually recovers. It is also seen with heavy alcohol use, malnutrition, some immune conditions and treatments that suppress the immune system. Doctors usually repeat the count once the person is well.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/',
					'StatPearls: Leukocytosis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK560882/'
				]
			},
			high: {
				title: 'Lymphocytes above range',
				says: 'A raised lymphocyte count is most often a reaction to a viral infection (for example glandular fever or a cold) and settles within weeks. Smokers and people after spleen removal can run higher. If it stays raised for months, especially in older adults, doctors usually look at a blood film.',
				severity: 'info',
				sources: [
					'StatPearls: Lymphocytosis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK549819/',
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			}
		},
		{
			key: 'mono_pct',
			low: {
				title: 'Monocyte share below range',
				says: 'A low monocyte share on its own is usually of little consequence and often follows steroid tablets or acute stress. The absolute count matters more. Doctors look at the absolute numbers.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			},
			high: {
				title: 'Monocyte share above range',
				says: 'A high monocyte share is common while recovering from an infection and with long-standing inflammation. The absolute count matters more than the percentage. Doctors look at the absolute numbers.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			}
		},
		{
			key: 'mono_abs',
			low: {
				title: 'Monocytes below range',
				says: 'A low monocyte count is uncommon and often follows steroid tablets, acute stress or infection. Rarely it is seen with bone marrow problems or some immune conditions. Doctors usually repeat the count and read it with the rest of the differential.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			},
			high: {
				title: 'Monocytes above range',
				says: 'Raised monocytes are often seen while recovering from an infection, with long-standing infections such as tuberculosis, inflammatory bowel disease or other autoimmune conditions, and in smokers. If they stay raised without explanation, especially in older adults, doctors usually look at a blood film.',
				severity: 'info',
				sources: [
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			}
		},
		{
			key: 'eos_pct',
			low: null,
			high: {
				title: 'Eosinophil share above range',
				says: 'Eosinophils rise with allergies, hay fever, asthma and eczema, with some medicines, and with parasitic infections such as worms. A mildly raised share is common and often harmless. Doctors look at the absolute count and ask about allergies, travel and medicines.',
				severity: 'info',
				sources: [
					'StatPearls: Eosinophilia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK560929/',
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			}
		},
		{
			key: 'eos_abs',
			low: null,
			high: {
				title: 'Eosinophils above range',
				says: 'Raised eosinophils are most often linked to allergies, asthma, eczema or hay fever, to medicines, or to parasitic infections (worms), especially after travel. Mild rises are common. If the count is clearly raised (above about 1.5) or stays up, doctors look for the cause and may check organs that eosinophils can affect.',
				severity: 'info',
				sources: [
					'StatPearls: Eosinophilia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK560929/',
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			}
		},
		{
			key: 'baso_pct',
			low: null,
			high: {
				title: 'Basophil share above range',
				says: 'Basophils are the rarest white cells, so small shifts in the percentage are common and usually of little consequence. Mild rises are seen with allergies, infections and long-standing inflammation. Doctors look at the absolute count and the rest of the blood count.',
				severity: 'info',
				sources: [
					'StatPearls: Basophilia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK535365/',
					'StatPearls: Normal and Abnormal Complete Blood Count With Differential. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK604207/'
				]
			}
		},
		{
			key: 'baso_abs',
			low: null,
			high: {
				title: 'Basophils above range',
				says: 'Mildly raised basophils are seen with allergies and other hypersensitivity reactions, infections and long-standing inflammation. A persistent or unexplained rise, especially with other abnormal blood counts, is something doctors look into because it can come from the bone marrow. A repeat count is the usual first step.',
				severity: 'attention',
				sources: [
					'StatPearls: Basophilia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK535365/'
				]
			}
		},
		{
			key: 'glucose',
			low: {
				title: 'Glucose below range',
				says: 'A low glucose in a lab sample is often an artefact: if the blood stands for hours before it is spun, the cells keep using up sugar. Genuine low glucose is seen with long fasting, hard exercise, alcohol and, most often, diabetes medicines such as insulin or sulfonylureas (gliclazide, glimepiride). Doctors usually ask about symptoms at the time and how long the sample took to reach the lab.',
				severity: 'attention',
				critical: {
					from: 2.8,
					to: 2.5
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Glukóza (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1542',
					'StatPearls: Hypoglycemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK534841/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			},
			high: {
				title: 'Glucose above range',
				says: 'A raised glucose is common if the sample was not fasting, and stress, illness and steroid tablets push it up. A fasting value of 5.6 to 6.9 mmol/L is often called prediabetes, and 7.0 or more on two occasions is in the diabetes range. Doctors usually repeat a fasting test or check HbA1c.',
				severity: 'attention',
				critical: {
					from: 20.0,
					to: 27.8
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Glukóza (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1542',
					'StatPearls: Prediabetes. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459332/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'hba1c',
			low: {
				title: 'HbA1c below range',
				says: 'HbA1c reflects average blood sugar over 2 to 3 months, but it also depends on how long red cells live. Anything that shortens red cell life or adds new red cells gives a falsely low value: recent bleeding or transfusion, haemolysis, iron or B12 treatment, pregnancy, kidney or liver disease. Doctors usually read a low value together with the blood count.',
				severity: 'info',
				sources: [
					'StatPearls: Hemoglobin A1C. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK549816/'
				]
			},
			high: {
				title: 'HbA1c above range',
				says: 'HbA1c of 42 to 47 mmol/mol is usually called prediabetes and 48 or more is in the diabetes range, often confirmed with a second test. Iron deficiency anaemia and some haemoglobin variants can push the value up without any change in blood sugar. Doctors usually repeat it or check fasting glucose.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Glykovaný hemoglobin HbA1c (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1541',
					'StatPearls: Hemoglobin A1C. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK549816/',
					'StatPearls: Prediabetes. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459332/'
				]
			}
		},
		{
			key: 'insulin',
			low: {
				title: 'Insulin below range',
				says: 'A low fasting insulin is usually of little consequence when glucose is normal; it is common in lean, active people. With a high glucose, a low insulin can reflect a pancreas that is not making enough, as in type 1 diabetes. Doctors read insulin only together with a glucose taken at the same time.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Inzulin (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1470'
				]
			},
			high: {
				title: 'Insulin above range',
				says: 'A high fasting insulin, especially with normal glucose, is often a sign of insulin resistance, which is common with excess weight, inactivity and early type 2 diabetes. A sample that was not truly fasting also raises it. Doctors may calculate HOMA-IR from glucose and insulin and look at weight, blood pressure and lipids.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Inzulin (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1470',
					'StatPearls: Insulin Resistance. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507839/'
				]
			}
		},
		{
			key: 'creatinine',
			low: {
				title: 'Creatinine below range',
				says: 'Creatinine comes from muscle, so a low value usually just reflects lower muscle mass, as in slim or older people, or a low-meat diet. Pregnancy also lowers it because the kidneys filter more. It is rarely a concern on its own.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Kreatinin (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1458',
					'StatPearls: Renal Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507821/'
				]
			},
			high: {
				title: 'Creatinine above range',
				says: 'A raised creatinine can reflect kidneys that are filtering less well. It also rises with high muscle mass, a large meat meal or creatine supplements before the test, dehydration, and some medicines (for example trimethoprim, or a small expected rise after starting ACE inhibitors or ARBs). Doctors usually repeat it, look at eGFR and compare with earlier results.',
				severity: 'attention',
				critical: {
					from: 300,
					to: 663
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Kreatinin (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1458',
					'StatPearls: Renal Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507821/',
					'StatPearls: Acute Kidney Injury. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK441896/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					"UK NHS laboratory telephone limits derived from RCPath guidance 'The communication of critical and unexpected pathology results' (creatinine 354 µmol/L where no AKI stage is available; CK 5000 U/L), e.g. Manchester University NHS FT newsletter",
					'KDIGO Clinical Practice Guideline for Acute Kidney Injury 2012 (stage 3 includes serum creatinine >= 4.0 mg/dL, i.e. >= 353.6 µmol/L)',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'urea',
			low: {
				title: 'Urea below range',
				says: 'A low urea is usually harmless and reflects a low-protein diet, drinking a lot of fluid, or pregnancy. Rarely it is seen with severe liver disease. Doctors seldom act on it alone.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Urea – močovina (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1229',
					'StatPearls: Renal Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507821/'
				]
			},
			high: {
				title: 'Urea above range',
				says: 'A raised urea is often from dehydration, a high-protein diet or recent heavy exercise. It also rises when the kidneys filter less well, with bleeding into the stomach or gut, and with steroid tablets. Doctors read it with creatinine and eGFR; urea rising much more than creatinine points to dehydration or bleeding.',
				severity: 'attention',
				critical: {
					from: 30,
					to: 36.1
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Urea – močovina (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1229',
					'StatPearls: Renal Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507821/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'egfr',
			low: {
				title: 'eGFR below range',
				says: 'eGFR estimates how well the kidneys filter, calculated from creatinine, age and sex. It falls gently with age, and a value of 60 to 89 on its own, without protein in the urine, is common in older adults. A single low reading can be affected by dehydration, a meat meal or high muscle mass; below 60 for more than 3 months counts as chronic kidney disease. Doctors usually repeat it and check urine for protein.',
				severity: 'attention',
				sources: [
					'StatPearls: Chronic Kidney Disease. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK535404/',
					'StatPearls: Renal Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507821/',
					'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD. Kidney Int 2024;105(4S):S117-S314 (G5 = GFR < 15, kidney failure)'
				]
			},
			high: null
		},
		{
			key: 'uric_acid',
			low: {
				title: 'Uric acid below range',
				says: 'A low uric acid is usually harmless. It is seen in pregnancy, with a low-purine diet, and with medicines that lower it or make the kidneys pass more of it (for example allopurinol, febuxostat, losartan or fenofibrate). Doctors rarely act on it alone.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Kyselina močová (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1443',
					'StatPearls: Hyperuricemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459218/'
				]
			},
			high: {
				title: 'Uric acid above range',
				says: 'Raised uric acid is common with a diet rich in meat, seafood, beer or sugary drinks, with excess weight, after fasting or hard exercise, and with water tablets (diuretics) or reduced kidney function. Most people with a high level never get gout. Doctors usually look at kidney function, blood pressure and whether there have been joint attacks or kidney stones.',
				severity: 'info',
				critical: {
					from: 773,
					to: 773
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Kyselina močová (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1443',
					'StatPearls: Hyperuricemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459218/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'sodium',
			low: {
				title: 'Sodium below range',
				says: 'Low sodium usually reflects relatively too much water in the body rather than too little salt. Common causes include water tablets (especially thiazides), some antidepressants (SSRIs) and anti-seizure drugs, drinking very large amounts of fluid, vomiting or diarrhoea, and heart, liver or kidney conditions. Very high blood fats or glucose can also make sodium read low. Doctors usually review medicines and repeat it.',
				severity: 'attention',
				critical: {
					from: 125,
					to: 120
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Na – sodík (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1395',
					'StatPearls: Hyponatremia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK470386/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Spasovski G et al. ESE/ESICM/ERBP clinical practice guideline on diagnosis and treatment of hyponatraemia. Eur J Endocrinol 2014;170:G1-G47 (profound hyponatraemia < 125 mmol/L)',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			},
			high: {
				title: 'Sodium above range',
				says: 'High sodium almost always reflects a body that is short of water: not drinking enough, fluid loss from fever, sweating, vomiting or diarrhoea, or passing large amounts of urine. It is more common in older people who feel less thirsty. Doctors usually check fluid intake and kidney function and repeat the test.',
				severity: 'attention',
				critical: {
					from: 155,
					to: 160
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Na – sodík (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1395',
					'StatPearls: Hypernatremia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK441960/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'potassium',
			low: {
				title: 'Potassium below range',
				says: 'Low potassium is most often caused by water tablets (diuretics), vomiting or diarrhoea, and laxative use. Less often it comes from hormone conditions such as excess aldosterone, or from low magnesium. Mild lows can cause cramps and weakness; doctors usually check magnesium, review medicines and repeat the test.',
				severity: 'attention',
				critical: {
					from: 2.8,
					to: 2.8
				},
				sources: [
					'Synlab CZ, Laboratorní metody: K – draslík (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1466',
					'StatPearls: Hypokalemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK482465/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			},
			high: {
				title: 'Potassium above range',
				says: 'A high potassium is often a sample problem: blood cells that break (haemolysis) or a sample that stood too long or got cold release potassium, and fist clenching during the draw adds to it. Genuine high potassium is seen with reduced kidney function and medicines such as ACE inhibitors, ARBs, spironolactone, potassium supplements and some painkillers (NSAIDs). Doctors usually repeat the test quickly.',
				severity: 'attention',
				critical: {
					from: 6.0,
					to: 6.0
				},
				sources: [
					'Synlab CZ, Laboratorní metody: K – draslík (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1466',
					'StatPearls: Hyperkalemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK470284/',
					'UK Kidney Association clinical practice guideline: Management of hyperkalaemia in adults (mild 5.5-5.9, moderate 6.0-6.4, severe >= 6.5 mmol/L)',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'chloride',
			low: {
				title: 'Chloride below range',
				says: 'Low chloride usually moves together with low sodium, or follows repeated vomiting, water tablets or heavy sweating. On its own a small drop is of little consequence. Doctors read it with sodium and bicarbonate (acid-base balance).',
				severity: 'info',
				critical: {
					from: 75,
					to: 75
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Cl – chloridy (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1631',
					'StatPearls: Overview on Ordering and Evaluation of Laboratory Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK570615/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			},
			high: {
				title: 'Chloride above range',
				says: 'High chloride usually moves with high sodium from dehydration, or follows a lot of saline drip, diarrhoea or some kidney conditions that make the blood more acidic. A small rise on its own is usually of little consequence. Doctors read it with sodium and bicarbonate.',
				severity: 'info',
				critical: {
					from: 125,
					to: 125
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Cl – chloridy (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1631',
					'StatPearls: Overview on Ordering and Evaluation of Laboratory Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK570615/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'calcium',
			low: {
				title: 'Calcium below range',
				says: 'Most calcium in the blood is carried by albumin, so a low albumin makes total calcium look low when the active part is normal; doctors often correct for this. A genuinely low calcium is seen with vitamin D deficiency, low magnesium, kidney disease, after neck surgery affecting the parathyroid glands, and with some bone medicines (denosumab, zoledronic acid). Doctors usually check albumin, vitamin D, magnesium and PTH.',
				severity: 'attention',
				critical: {
					from: 1.78,
					to: 1.5
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Ca – vápník (celkový) (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1679',
					'StatPearls: Hypocalcemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK430912/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			},
			high: {
				title: 'Calcium above range',
				says: 'A slightly high calcium can come from a tourniquet left on too long, dehydration or high albumin. The commonest real causes are an overactive parathyroid gland and, less often, cancer; too much vitamin D, thiazide water tablets and lithium can also raise it. Doctors usually repeat it with albumin and check PTH.',
				severity: 'attention',
				critical: {
					from: 3.0,
					to: 3.5
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Ca – vápník (celkový) (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1679',
					'StatPearls: Hypercalcemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK430714/',
					'Walsh J et al. Society for Endocrinology Endocrine Emergency Guidance: emergency management of acute hypercalcaemia in adult patients. Endocr Connect 2016;5:G9-G11 (< 3.0 often asymptomatic; 3.0-3.5 prompt treatment usually indicated)',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'magnesium',
			low: {
				title: 'Magnesium below range',
				says: 'Low magnesium is common with long-term stomach-acid tablets (PPIs such as omeprazole), water tablets, alcohol, diarrhoea and poorly controlled diabetes. It can cause cramps and palpitations and makes low potassium and low calcium harder to correct. Doctors usually check potassium and calcium and review medicines.',
				severity: 'attention',
				critical: {
					from: 0.41,
					to: 0.4
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Mg – hořčík (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1416',
					'StatPearls: Hypomagnesemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK500003/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			},
			high: {
				title: 'Magnesium above range',
				says: 'A raised magnesium is uncommon and is usually linked to reduced kidney function combined with magnesium-containing products such as antacids, laxatives or supplements. A haemolysed sample can also read high. Doctors usually check kidney function and ask about supplements.',
				severity: 'info',
				critical: {
					from: 2.0,
					to: 2.02
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Mg – hořčík (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1416',
					'StatPearls: Hypermagnesemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK549811/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'phosphate',
			low: {
				title: 'Phosphate below range',
				says: 'A mildly low phosphate is common after a carbohydrate-rich meal or a sugary drink, and with heavy alcohol use, antacids or vitamin D deficiency. An overactive parathyroid gland and restarting eating after a long period of poor nutrition can lower it more. Doctors usually repeat a fasting sample and check calcium, vitamin D and PTH.',
				severity: 'info',
				critical: {
					from: 0.4,
					to: 0.32
				},
				sources: [
					'Synlab CZ, Laboratorní metody: P – fosfor anorganický (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1357',
					'StatPearls: Hypophosphatemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK493172/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			},
			high: {
				title: 'Phosphate above range',
				says: 'A high phosphate is often a sample effect: a haemolysed sample or one that stood too long reads high. Genuine high phosphate is mostly seen with reduced kidney function, and less often with a low parathyroid hormone level or too much vitamin D. Children and teenagers normally run higher. Doctors usually check kidney function and calcium.',
				severity: 'attention',
				critical: {
					from: 2.9,
					to: 3.0
				},
				sources: [
					'Synlab CZ, Laboratorní metody: P – fosfor anorganický (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1357',
					'StatPearls: Hyperphosphatemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK551586/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'alt',
			low: null,
			high: {
				title: 'ALT above range',
				says: 'ALT is a liver enzyme. Mild rises are very common and are most often linked to fatty liver (with excess weight or diabetes), alcohol, or medicines and supplements (for example statins, some antibiotics, paracetamol in large amounts, herbal products). Very hard exercise can raise it for a few days. Doctors usually repeat it with the other liver tests and, if it stays raised, look at alcohol, weight, hepatitis tests and an ultrasound.',
				severity: 'attention',
				critical: {
					from: 500,
					to: 1000
				},
				sources: [
					'Synlab CZ, Laboratorní metody: ALT (alaninaminotransferáza) (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1833',
					'StatPearls: Alanine Aminotransferase (ALT) Test. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK559278/',
					'StatPearls: Liver Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK482489/',
					'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/'
				]
			}
		},
		{
			key: 'ast',
			low: null,
			high: {
				title: 'AST above range',
				says: 'AST is found in the liver but also in muscle and red cells, so it rises after hard exercise, muscle injury and with a haemolysed sample as well as with liver conditions. With liver causes it often moves with ALT; AST clearly higher than ALT is often seen with alcohol. Doctors usually read it with ALT, GGT and CK and repeat it.',
				severity: 'attention',
				critical: {
					from: 750,
					to: 1000
				},
				sources: [
					'Synlab CZ, Laboratorní metody: AST (Aspartátaminotransferáza) (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1709',
					'StatPearls: Liver Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK482489/',
					'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Kwo PY, Cohen SM, Lim JK. ACG Clinical Guideline: evaluation of abnormal liver chemistries. Am J Gastroenterol 2017;112:18-35 (marked elevation > 15x ULN)',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/'
				]
			}
		},
		{
			key: 'ggt',
			low: null,
			high: {
				title: 'GGT above range',
				says: 'GGT is a liver enzyme that rises easily: alcohol (even moderate amounts), fatty liver, excess weight and medicines such as anti-seizure drugs can all raise it. It also rises when bile flow is blocked, usually together with ALP. A raised GGT on its own with other liver tests normal is common; doctors usually ask about alcohol and medicines and repeat it.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: GGT (Gamaglutamyltransferáza) (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1544',
					'StatPearls: Liver Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK482489/',
					'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
				]
			}
		},
		{
			key: 'alp',
			low: {
				title: 'Alkaline phosphatase below range',
				says: 'A low ALP is usually of little consequence. It can be seen with low zinc or magnesium, poor nutrition, an underactive thyroid, pernicious anaemia and, rarely, an inherited bone condition called hypophosphatasia. Doctors may repeat it and check thyroid tests if it stays low.',
				severity: 'info',
				sources: [
					'StatPearls: Serum Alkaline Phosphatase: Clinical and Laboratory Perspectives. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459201/'
				]
			},
			high: {
				title: 'Alkaline phosphatase above range',
				says: "ALP comes from both the liver and bone. It is normally higher in growing children and teenagers, in pregnancy (from the placenta) and while a fracture heals. A raised ALP with a raised GGT points to the liver or bile ducts; with a normal GGT it more likely comes from bone, for example low vitamin D or Paget's disease. Doctors usually check GGT, vitamin D and calcium.",
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: ALP (Alkalická fosfatáza) (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1770',
					'StatPearls: Serum Alkaline Phosphatase: Clinical and Laboratory Perspectives. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459201/',
					'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
				]
			}
		},
		{
			key: 'bilirubin',
			low: null,
			high: {
				title: 'Bilirubin above range',
				says: "A mildly raised bilirubin with otherwise normal liver tests is very often Gilbert's syndrome, a common harmless inherited trait that shows up more after fasting, illness or poor sleep. Bilirubin also rises when red cells break down faster, and with liver or bile duct problems, which usually also change the liver enzymes. Doctors usually ask for the direct (conjugated) fraction and a blood count.",
				severity: 'info',
				critical: {
					from: 100,
					to: 257
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Bilirubin celkový (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1698',
					'StatPearls: Gilbert Syndrome. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK470200/',
					'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/'
				]
			}
		},
		{
			key: 'bilirubin_direct',
			low: null,
			high: {
				title: 'Direct (conjugated) bilirubin above range',
				says: "Direct bilirubin has already been processed by the liver, so a raised level suggests the liver is not clearing it into the bile, for example from a gallstone or narrowing in the bile ducts, liver inflammation or some medicines. It is not raised in Gilbert's syndrome. Doctors usually look at ALP, GGT and the other liver tests and may arrange an ultrasound.",
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Bilirubin přímý (konjugovaný) (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1697',
					'StatPearls: Liver Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK482489/',
					'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
				]
			}
		},
		{
			key: 'albumin',
			low: {
				title: 'Albumin below range',
				says: 'Albumin is the main blood protein made by the liver. It falls during any acute illness or inflammation, with poor nutrition, in pregnancy, after a lot of drip fluid, and with protein loss through the kidneys or gut or with liver disease. Doctors usually look at CRP, liver tests and a urine protein test.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Albumin (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1776',
					'StatPearls: Hypoalbuminemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK526080/'
				]
			},
			high: {
				title: 'Albumin above range',
				says: 'A high albumin almost always reflects more concentrated blood, from dehydration or a tourniquet left on too long during the draw. It is not a sign of illness in itself. Doctors usually look at it with sodium and urea and may repeat it.',
				severity: 'info',
				sources: [
					'StatPearls: Hypoalbuminemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK526080/',
					'StatPearls: Liver Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK482489/'
				]
			}
		},
		{
			key: 'total_protein',
			low: {
				title: 'Total protein below range',
				says: 'Low total protein usually reflects low albumin: acute illness, poor nutrition, protein loss through the kidneys or gut, liver disease, pregnancy or a dilute sample. Doctors usually look at albumin, liver tests and urine protein.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Celková bílkovina (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1655',
					'StatPearls: Hypoalbuminemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK526080/'
				]
			},
			high: {
				title: 'Total protein above range',
				says: 'A high total protein is often from dehydration or a long tourniquet. It can also reflect raised antibodies (globulins) from long-standing infection or inflammation, or, less often, a single overproduced antibody (paraprotein), which is more common in older adults. Doctors usually work out the globulin part and may order protein electrophoresis.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Celková bílkovina (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1655',
					'StatPearls: Liver Function Tests. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK482489/'
				]
			}
		},
		{
			key: 'ldh',
			low: null,
			high: {
				title: 'LDH above range',
				says: 'LDH is an enzyme found in almost every tissue, so a raised level is a non-specific sign of cell damage. A very common cause is a haemolysed sample; real rises are seen with muscle injury or hard exercise, red cell breakdown, liver conditions, infections and some cancers. Doctors read it with the other tests and usually repeat it.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Laktátdehydrogenáza (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1440',
					'StatPearls: Biochemistry, Lactate Dehydrogenase. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK557536/'
				]
			}
		},
		{
			key: 'ck',
			low: null,
			high: {
				title: 'Creatine kinase above range',
				says: 'CK leaks from muscle, so it rises for several days after hard or unaccustomed exercise, falls, injections into muscle and heavy physical work. People of African ancestry and very muscular people often run higher. Statins, an underactive thyroid and low potassium can also raise it. Doctors usually repeat it after a week without strenuous exercise and ask about muscle pain or weakness.',
				severity: 'info',
				critical: {
					from: 1000,
					to: 3100
				},
				sources: [
					'Synlab CZ, Laboratorní metody: CK – kreatinkináza (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1633',
					'StatPearls: Rhabdomyolysis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK448168/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'UK NHS laboratory telephone limits citing RCPath guidance on critical and unexpected results (CK 5000 U/L)',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'amylase',
			low: null,
			high: {
				title: 'Amylase above range',
				says: 'Amylase comes from the pancreas and the salivary glands. Mild rises are common with reduced kidney function, salivary gland swelling and a harmless condition called macroamylasaemia where amylase is bound to an antibody. A large rise with upper belly pain is often seen with pancreatitis. Doctors usually check lipase, which is more specific to the pancreas.',
				severity: 'attention',
				critical: {
					from: 350,
					to: 350
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Amyláza (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1764',
					'StatPearls: Evaluation of Hyperamylasemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK559273/',
					'Banks PA et al. Classification of acute pancreatitis 2012: revision of the Atlanta classification. Gut 2013;62:102-11 (lipase or amylase > 3x ULN)',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/'
				]
			}
		},
		{
			key: 'lipase',
			low: null,
			high: {
				title: 'Lipase above range',
				says: 'Lipase comes mainly from the pancreas. Mild rises are seen with reduced kidney function, gallbladder trouble, alcohol and some medicines. A rise above three times the upper limit with upper belly pain is the usual laboratory sign of pancreatitis. Doctors read it with symptoms and may arrange imaging.',
				severity: 'attention',
				critical: {
					from: 700,
					to: 700
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Lipáza (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1426',
					'StatPearls: Biochemistry, Lipase. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK537346/',
					'Banks PA et al. Classification of acute pancreatitis 2012: revision of the Atlanta classification. Gut 2013;62:102-11 (lipase or amylase > 3x ULN)',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/'
				]
			}
		},
		{
			key: 'cholesterol',
			low: {
				title: 'Total cholesterol below range',
				says: 'A low cholesterol is usually of no concern, especially on cholesterol-lowering treatment. Less often it reflects poor nutrition, an overactive thyroid, liver disease or a recent serious illness. Doctors read it with the full lipid profile.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Cholesterol (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1643'
				]
			},
			high: {
				title: 'Total cholesterol above range',
				says: 'A raised total cholesterol is very common and on its own does not say much; what matters is LDL, non-HDL and HDL cholesterol and overall heart risk. Diet, excess weight, an underactive thyroid, pregnancy, some medicines and family history all raise it. Doctors usually estimate heart risk (in Europe often with SCORE2) and may check TSH.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Cholesterol (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1643',
					'StatPearls: Hypercholesterolemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459188/',
					'Mach F et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J 2020;41:111-88'
				]
			}
		},
		{
			key: 'hdl',
			low: {
				title: 'HDL cholesterol below range',
				says: "Low HDL ('good' cholesterol) is linked to a higher heart risk and often goes with high triglycerides, excess weight, inactivity, smoking and type 2 diabetes. Regular exercise, weight loss and stopping smoking raise it. Doctors read it as part of the overall heart-risk assessment.",
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Cholesterol HDL (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1642',
					'Mach F et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J 2020;41:111-88'
				]
			},
			high: {
				title: 'HDL cholesterol above range',
				says: 'A high HDL is usually seen in active people, women before menopause and those who drink some alcohol, and is generally not a concern. Very high values give no extra protection. Doctors simply include it in the overall heart-risk assessment.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Cholesterol HDL (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1642',
					'Mach F et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J 2020;41:111-88'
				]
			}
		},
		{
			key: 'ldl',
			low: {
				title: 'LDL cholesterol below range',
				says: 'A low LDL is usually good news and is often the goal of statin or similar treatment. Less often it reflects poor nutrition, an overactive thyroid or liver disease. Doctors rarely act on it alone.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Cholesterol LDL (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1641',
					'Mach F et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J 2020;41:111-88'
				]
			},
			high: {
				title: 'LDL cholesterol above range',
				says: 'LDL is the cholesterol most linked to heart disease and stroke. Diet, excess weight, an underactive thyroid and some medicines raise it; a very high level (around 4.9 mmol/L or more) can point to familial hypercholesterolaemia, which runs in families. The target used depends on overall risk; doctors usually estimate heart risk, check TSH and ask about family history.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Cholesterol LDL (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1641',
					'StatPearls: Hypercholesterolemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459188/',
					'Mach F et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J 2020;41:111-88'
				]
			}
		},
		{
			key: 'non_hdl',
			low: null,
			high: {
				title: 'Non-HDL cholesterol above range',
				says: 'Non-HDL cholesterol is total cholesterol minus HDL and counts all the cholesterol carried in particles that can clog arteries. It does not need a fasting sample. It rises for the same reasons as LDL and with high triglycerides; doctors use it alongside LDL to judge heart risk and treatment targets.',
				severity: 'attention',
				sources: [
					'Mach F et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J 2020;41:111-88',
					'NICE NG238 Cardiovascular disease: risk assessment and reduction, including lipid modification (2023), rec. 1.4.6-1.4.7 (TG > 20 mmol/L urgent specialist review; 10-20 repeat fasting)'
				]
			}
		},
		{
			key: 'triglycerides',
			low: {
				title: 'Triglycerides below range',
				says: 'A low triglyceride level is generally not a concern. It can be seen with a low-fat diet, weight loss, an overactive thyroid, or poor absorption of food. Doctors rarely act on it alone.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Triacylglyceroly (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1238'
				]
			},
			high: {
				title: 'Triglycerides above range',
				says: 'Triglycerides rise sharply after a meal and after alcohol, so a non-fasting sample often reads high. Lasting rises are common with excess weight, type 2 diabetes, alcohol, an underactive thyroid, kidney disease and some medicines. Doctors usually repeat a fasting test; very high levels (above 10 mmol/L) raise the risk of pancreatitis.',
				severity: 'attention',
				critical: {
					from: 20,
					to: 20
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Triacylglyceroly (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1238',
					'StatPearls: Hypertriglyceridemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459368/',
					'NICE NG238 Cardiovascular disease: risk assessment and reduction, including lipid modification (2023), rec. 1.4.6-1.4.7 (TG > 20 mmol/L urgent specialist review; 10-20 repeat fasting)',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/'
				]
			}
		},
		{
			key: 'tsh',
			low: {
				title: 'TSH below range',
				says: 'A low TSH is often seen when the thyroid is making too much hormone, or when the levothyroxine dose is on the high side. It is also common during and after a serious illness, in early pregnancy, with steroid tablets, and some biotin (vitamin B7) supplements distort the test. Doctors read it with free T4 and free T3 and often repeat it after a few weeks.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: TSH (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Hyperthyroidism. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK537053/',
					'StatPearls: Euthyroid Sick Syndrome. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK482219/'
				]
			},
			high: {
				title: 'TSH above range',
				says: "A raised TSH is most often seen when the thyroid is underactive, usually from autoimmune thyroiditis (Hashimoto's), or when the levothyroxine dose is too low or tablets are taken with food, calcium or iron. Mild rises are common during recovery from illness and in older people, and the upper limit is higher with age. Doctors usually repeat it with free T4 and may check anti-TPO antibodies.",
				severity: 'attention',
				critical: {
					from: 100,
					to: 100
				},
				sources: [
					'Synlab CZ, Laboratorní metody: TSH (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Hypothyroidism. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK519536/',
					'StatPearls: Hashimoto Thyroiditis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459262/',
					"Synlab Czech Republic, Laboratorní metody handbook pages ('KRITICKÁ HODNOTA'), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody"
				]
			}
		},
		{
			key: 'ft4',
			low: {
				title: 'Free T4 below range',
				says: 'A low free T4 with a high TSH is the usual pattern of an underactive thyroid. With a TSH that is low or normal it can come from the pituitary gland, during a serious illness, or from some medicines. Doctors read it together with TSH and look at timing of levothyroxine doses.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: FT4 volný (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Hypothyroidism. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK519536/',
					'StatPearls: Euthyroid Sick Syndrome. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK482219/'
				]
			},
			high: {
				title: 'Free T4 above range',
				says: 'A high free T4 with a low TSH is the usual pattern of an overactive thyroid, or of taking more thyroid hormone than needed (levothyroxine taken shortly before the blood test raises it). Biotin supplements and some medicines such as amiodarone can also affect it. Doctors read it with TSH and may test thyroid antibodies.',
				severity: 'attention',
				critical: {
					from: 40,
					to: 45
				},
				sources: [
					'Synlab CZ, Laboratorní metody: FT4 volný (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Hyperthyroidism. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK537053/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					"Synlab Czech Republic, Laboratorní metody handbook pages ('KRITICKÁ HODNOTA'), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody"
				]
			}
		},
		{
			key: 'ft3',
			low: {
				title: 'Free T3 below range',
				says: 'A low free T3 is common during any significant illness, after surgery, with fasting or low calorie intake, and does not by itself mean thyroid disease. It can also be low in a longstanding underactive thyroid. Doctors read it with TSH and free T4.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: FT3 volný (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Euthyroid Sick Syndrome. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK482219/'
				]
			},
			high: {
				title: 'Free T3 above range',
				says: 'A high free T3 with a low TSH is seen with an overactive thyroid; occasionally only T3 is raised. Taking T3-containing tablets also raises it. Doctors read it with TSH and free T4.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: FT3 volný (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Hyperthyroidism. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK537053/'
				]
			}
		},
		{
			key: 'anti_tpo',
			low: null,
			high: {
				title: 'Anti-TPO antibodies above range',
				says: "Anti-TPO antibodies are a sign of autoimmune thyroid inflammation (Hashimoto's or Graves' disease). Raised levels are common, especially in women, and many people with them have normal thyroid function for years. Doctors usually check TSH and free T4 now and then, and before or during pregnancy.",
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Anti-TPO – protilátky proti tyreoperoxidáze (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Hashimoto Thyroiditis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459262/'
				]
			}
		},
		{
			key: 'iron',
			low: {
				title: 'Iron below range',
				says: 'Blood iron swings widely through the day and from day to day, and it falls with any infection or inflammation, so a single low value says little. It is low in iron deficiency (periods, pregnancy, blood loss, diet) but ferritin is a better measure of iron stores. Doctors usually look at ferritin and transferrin saturation.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Fe - železo (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Iron-Deficiency Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK448065/'
				]
			},
			high: {
				title: 'Iron above range',
				says: 'A high blood iron is often from an iron tablet or a meal rich in iron in the day before the test, or a morning sample. If transferrin saturation and ferritin are also high, it can point to iron overload such as hereditary haemochromatosis, or to liver damage. Doctors usually repeat it fasting, before any iron supplement, with saturation and ferritin.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Fe - železo (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Hemochromatosis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK430862/'
				]
			}
		},
		{
			key: 'ferritin',
			low: {
				title: 'Ferritin below range',
				says: 'Low ferritin means iron stores are low, which is very common with heavy periods, pregnancy, frequent blood donation and plant-based diets. It can cause tiredness even before anaemia develops. In men and in women after menopause, doctors usually look for a cause such as bleeding from the gut or coeliac disease.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Ferritin (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Iron-Deficiency Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK448065/',
					'WHO guideline on use of ferritin concentrations to assess iron status in individuals and populations (2020): deficiency < 15 µg/L in healthy adults, < 70 µg/L with infection or inflammation',
					'Snook J et al. British Society of Gastroenterology guidelines for the management of iron deficiency anaemia in adults. Gut 2021;70:2030-51'
				]
			},
			high: {
				title: 'Ferritin above range',
				says: 'Ferritin also rises with any inflammation or infection, with alcohol, fatty liver, excess weight and liver conditions, so a raised level often does not mean too much iron. Iron overload (for example hereditary haemochromatosis) is more likely when transferrin saturation is also high. Doctors usually check CRP, liver tests and transferrin saturation.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Ferritin (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Hemochromatosis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK430862/',
					'Cullis JO et al. Investigation and management of a raised serum ferritin. Br J Haematol 2018;181:331-40 (BSH)'
				]
			}
		},
		{
			key: 'transferrin',
			low: {
				title: 'Transferrin below range',
				says: 'Transferrin, the iron-carrying protein, falls with inflammation and infection, poor nutrition, liver disease, protein loss through the kidneys, and when the body is overloaded with iron. Doctors read it with ferritin, iron and CRP.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Transferin (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1239'
				]
			},
			high: {
				title: 'Transferrin above range',
				says: 'A high transferrin is an early sign that the body is short of iron and is trying to capture more; it often rises before anaemia appears. It is also higher in pregnancy and with oestrogen-containing contraceptive pills or HRT. Doctors usually check ferritin.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Transferin (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1239',
					'StatPearls: Iron-Deficiency Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK448065/'
				]
			}
		},
		{
			key: 'tsat',
			low: {
				title: 'Transferrin saturation below range',
				says: 'Low saturation means little iron is available for making red cells. It is seen with iron deficiency and also with inflammation, where iron is locked away even if stores are normal. Doctors read it with ferritin and CRP to tell these apart.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Saturace transferinu (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Iron-Deficiency Anemia. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK448065/'
				]
			},
			high: {
				title: 'Transferrin saturation above range',
				says: 'High saturation is often temporary, after an iron tablet or iron-rich meal, or in a non-fasting sample. Repeated values above about 45 to 50% can point to iron overload such as hereditary haemochromatosis, which is common in people of northern European descent. Doctors usually repeat it fasting with ferritin and may arrange a genetic test.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Saturace transferinu (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Hemochromatosis. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK430862/',
					'Cullis JO et al. Investigation and management of a raised serum ferritin. Br J Haematol 2018;181:331-40 (BSH)'
				]
			}
		},
		{
			key: 'vitamin_d',
			low: {
				title: 'Vitamin D below range',
				says: 'Low vitamin D is very common in Central Europe, especially in late winter and spring, in people who spend little time outdoors, cover their skin, have darker skin or are overweight. Long-term deficiency can weaken bones. Doctors often advise a supplement and may check calcium and, when levels are very low, PTH and ALP.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Vitamin D total (25-OH) (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Vitamin D Deficiency. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK532266/'
				]
			},
			high: {
				title: 'Vitamin D above range',
				says: 'A high vitamin D is almost always from taking high-dose supplements, often several products at once. Very high levels can raise calcium and cause thirst, nausea and kidney problems. Doctors usually check calcium and review the dose.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Vitamin D total (25-OH) (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Vitamin D Deficiency. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK532266/'
				]
			}
		},
		{
			key: 'vitamin_b12',
			low: {
				title: 'Vitamin B12 below range',
				says: 'Low B12 is common with vegan or vegetarian diets, in older adults, with long-term metformin or stomach-acid tablets (PPIs), after stomach or bowel surgery and with pernicious anaemia, an autoimmune condition. It can cause tiredness, numbness or tingling and anaemia with large red cells. Doctors may check active B12 or methylmalonic acid when the level is borderline and look for the cause.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Vitamin B12 (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Vitamin B12 Deficiency. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK441923/'
				]
			},
			high: {
				title: 'Vitamin B12 above range',
				says: 'A high B12 is most often from supplements, B12 injections or fortified foods and is then harmless. Without supplements, a persistently high level is sometimes seen with liver or kidney disease or, rarely, blood disorders. Doctors usually ask about supplements and may repeat it.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Vitamin B12 (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody'
				]
			}
		},
		{
			key: 'folate',
			low: {
				title: 'Folate below range',
				says: 'Low folate reflects a diet low in leafy greens, legumes or fortified foods, alcohol, poor absorption (for example coeliac disease), pregnancy, and medicines such as methotrexate, some anti-seizure drugs, trimethoprim and sulfasalazine. It can cause anaemia with large red cells. Doctors usually also check B12 before starting folic acid.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Foláty – kyselina listová (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Folic Acid Deficiency. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK535377/'
				]
			},
			high: {
				title: 'Folate above range',
				says: 'A high folate is almost always from folic acid supplements, pregnancy vitamins or fortified foods, and is not harmful in itself. Doctors mainly want to be sure that B12 is not low, since high folate can hide the blood signs of B12 deficiency.',
				severity: 'info',
				sources: [
					'StatPearls: Folic Acid Deficiency. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK535377/'
				]
			}
		},
		{
			key: 'crp',
			low: null,
			high: {
				title: 'CRP above range',
				says: 'CRP rises within hours of infection, injury or inflammation and falls again over days as it settles. Mild rises (5 to 10 mg/L) are common with colds, excess weight, smoking, pregnancy or after hard exercise; values above 100 are often seen with bacterial infections. Doctors read it with symptoms and the white cell count and often repeat it.',
				severity: 'attention',
				critical: {
					from: 100,
					to: 150
				},
				sources: [
					'Synlab CZ, Laboratorní metody: C-reaktivní protein + hypersenzitivní CRP (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1685',
					'StatPearls: C-Reactive Protein: Clinical Relevance and Interpretation. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK441843/',
					'Campbell CA, Horvath AR. Towards harmonisation of critical laboratory result management. Clin Biochem Rev 2012;33:149-60, Table 3 (adult critical limits, median and range of 36 Australasian labs), https://pmc.ncbi.nlm.nih.gov/articles/PMC3529552/',
					"Synlab Czech Republic, Laboratorní metody handbook pages ('KRITICKÁ HODNOTA'), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody"
				]
			}
		},
		{
			key: 'esr',
			low: null,
			high: {
				title: 'ESR above range',
				says: 'ESR (sedimentation) rises with infection and inflammation, but also with age, in women, in pregnancy, with anaemia and with high blood proteins, so mild rises are common and non-specific. Very high values are usually looked at more closely, especially in older adults. Doctors read it with CRP, the blood count and symptoms.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Sedimentace erytrocytů – FW (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1288',
					'StatPearls: Erythrocyte Sedimentation Rate. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK557485/'
				]
			}
		},
		{
			key: 'inr',
			low: null,
			high: {
				title: 'INR above range',
				says: 'INR measures how long blood takes to clot. On warfarin or acenocoumarol (Warfarin Orion, Lawarin) a raised INR is the aim, usually 2 to 3, and diet changes, antibiotics or other new medicines can push it higher. Without such a medicine a raised INR can come from low vitamin K (poor diet, antibiotics, poor absorption), liver disease, some newer anticoagulants, or an under-filled sample tube. Doctors usually repeat it and check liver tests.',
				severity: 'attention',
				critical: {
					from: 5,
					to: 5
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Protrombinový test (QUICK) (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Laboratory Evaluation of Coagulopathies. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK606118/',
					'Keeling D et al. Guidelines on oral anticoagulation with warfarin, fourth edition (BSH). Br J Haematol 2011;154:311-24 (INR >= 5 without bleeding: withhold 1-2 doses)',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'aptt',
			low: {
				title: 'aPTT shorter than range',
				says: 'A short aPTT is most often due to how the sample was taken, for example a difficult draw that starts clotting in the tube. It is also seen when clotting factors are raised during inflammation, in pregnancy, and with oestrogen-containing pills or HRT. On its own it is usually of little consequence.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Aktivovaný parciální tromboplastinový test (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Partial Thromboplastin Time. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507772/'
				]
			},
			high: {
				title: 'aPTT longer than range',
				says: 'A prolonged aPTT is often explained by heparin or some other anticoagulants (for example dabigatran), or by a sample problem such as an under-filled tube. Other causes include liver disease, inherited factor deficiencies (haemophilia, von Willebrand disease) and lupus anticoagulant, an antibody that prolongs the test yet raises the risk of clots. Doctors usually repeat it and may do a mixing test.',
				severity: 'attention',
				critical: {
					from: 75,
					to: 110
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Aktivovaný parciální tromboplastinový test (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Partial Thromboplastin Time. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507772/',
					'StatPearls: Laboratory Evaluation of Coagulopathies. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK606118/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			}
		},
		{
			key: 'aptt_ratio',
			low: {
				title: 'aPTT ratio below range',
				says: "A low aPTT ratio means the sample clotted a little faster than the lab's normal pool. This is most often due to how the sample was taken, or to raised clotting factors during inflammation, pregnancy or oestrogen treatment. On its own it is usually of little consequence.",
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Aktivovaný parciální tromboplastinový test (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Partial Thromboplastin Time. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507772/'
				]
			},
			high: {
				title: 'aPTT ratio above range',
				says: "A raised aPTT ratio means clotting took longer than the lab's normal pool. Common explanations are heparin or some other anticoagulants, or a sample problem; other causes include liver disease, inherited factor deficiencies and lupus anticoagulant. Doctors usually repeat it and may do further clotting tests.",
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Aktivovaný parciální tromboplastinový test (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Partial Thromboplastin Time. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK507772/',
					'StatPearls: Laboratory Evaluation of Coagulopathies. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK606118/'
				]
			}
		},
		{
			key: 'fibrinogen',
			low: {
				title: 'Fibrinogen below range',
				says: 'Fibrinogen is a clotting protein made by the liver. A low level is seen with significant liver disease, when clotting factors are being used up (for example after major bleeding or in severe illness), after clot-dissolving treatment, and rarely as an inherited condition. A partly clotted sample can also read low. Doctors usually repeat it with the other clotting tests.',
				severity: 'attention',
				critical: {
					from: 1.0,
					to: 0.8
				},
				sources: [
					'Synlab CZ, Laboratorní metody: Fibrinogen (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Laboratory Evaluation of Coagulopathies. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK606118/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1 and 3 (US median adult critical limits, 1990 vs 2024), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/',
					'Croatian Chamber of Medical Biochemists critical risk results (adults), as tabulated in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Croatian Chamber of Medical Biochemists (CCMB) critical risk results, as listed in Šonjić P et al. Biochem Med (Zagreb) 2019;29(3):030711, Table 3, https://pmc.ncbi.nlm.nih.gov/articles/PMC6784420/',
					'Shah A, Dohner J, Cheng K, Garcia M, Kost GJ. Visualization of critical limits and critical values facilitates interpretation. Diagnostics 2025;15:604, Tables 1, 3 and 5 (US adult critical limits, 2024 median of 50 hospital lists), https://pmc.ncbi.nlm.nih.gov/articles/PMC11899349/'
				]
			},
			high: {
				title: 'Fibrinogen above range',
				says: "Fibrinogen rises as part of the body's response to infection, injury and inflammation, and also with age, pregnancy, smoking and oestrogen-containing medicines. Mild rises are common and non-specific. Doctors read it with CRP and the clinical picture.",
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Fibrinogen (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Laboratory Evaluation of Coagulopathies. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK606118/'
				]
			}
		},
		{
			key: 'd_dimer',
			low: null,
			high: {
				title: 'D-dimer above range',
				says: 'D-dimer is a breakdown product of blood clots. A normal value helps rule out a clot, but a raised value is common and non-specific: it rises with age, pregnancy and after birth, after surgery or injury, with infection, inflammation, cancer and even after strenuous exercise. Doctors read it together with symptoms and, if a clot is possible, arrange a scan. New leg swelling, chest pain or breathlessness alongside it is treated as needing same-day assessment.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: D-dimery (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: D-Dimer Test. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK431064/'
				]
			}
		},
		{
			key: 'testosterone',
			low: {
				title: 'Testosterone below range',
				says: 'In men, testosterone is highest in the morning and is lowered by excess weight, type 2 diabetes, acute illness, poor sleep, heavy alcohol and opioid medicines, so a single low value is often repeated as a fasting morning sample. Low values with symptoms such as low libido or fewer morning erections are associated with hypogonadism. In women, a low value is usually of little consequence. Doctors often also check SHBG, LH and FSH.',
				severity: 'info',
				sources: [
					'Synlab CZ, Laboratorní metody: Testosteron (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Male Hypogonadism. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK532933/'
				]
			},
			high: {
				title: 'Testosterone above range',
				says: "In women, a raised testosterone is most often seen with polycystic ovary syndrome, and can also come from contact with a partner's testosterone gel; very high levels are usually looked at more closely. In men, a high value usually reflects testosterone or anabolic steroid use. Doctors usually repeat it and may check SHBG and related hormones.",
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Testosteron (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Polyendocrine Metabolic Ovarian Syndrome. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK459251/',
					'StatPearls: Male Hypogonadism. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK532933/'
				]
			}
		},
		{
			key: 'cortisol',
			low: {
				title: 'Cortisol below range',
				says: "Cortisol follows a daily rhythm: highest early in the morning and low by the afternoon and evening, so a low value from a later sample is often normal. Steroid tablets, inhalers, injections or creams switch off the body's own cortisol production. A low morning cortisol, especially with tiredness, weight loss, dizziness or low sodium, can reflect underactive adrenal glands; doctors usually repeat an early-morning sample or do a stimulation test.",
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Kortizol (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Adrenal Insufficiency. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK441832/'
				]
			},
			high: {
				title: 'Cortisol above range',
				says: "A raised cortisol is common with stress, illness, poor sleep, heavy alcohol use and pregnancy, and the contraceptive pill or HRT raise it by increasing its carrier protein. Some steroid medicines (such as prednisolone) can also read as cortisol in the test. Persistently high levels with weight gain, high blood pressure or easy bruising can point to Cushing's syndrome; doctors then use special tests such as an overnight dexamethasone test.",
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: Kortizol (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Cushing Syndrome. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK470218/'
				]
			}
		},
		{
			key: 'psa',
			low: null,
			high: {
				title: 'PSA above range',
				says: 'PSA rises with age and with an enlarged prostate, which is very common and benign. It also rises for a few days after ejaculation, vigorous cycling, a prostate examination, a urinary infection or prostatitis, and after a catheter. Finasteride and dutasteride roughly halve it, so a value on these tablets is effectively higher. Only a minority of raised PSA results are due to cancer; doctors usually repeat it after a few weeks and may arrange an MRI.',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: PSA celkové (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Prostate-Specific Antigen. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK557495/',
					'NICE NG12 Suspected cancer: recognition and referral (PSA above the age-specific threshold: suspected cancer pathway referral)'
				]
			}
		},
		{
			key: 'nt_probnp',
			low: null,
			high: {
				title: 'NT-proBNP above range',
				says: 'NT-proBNP is released when the heart muscle is stretched or strained. It is raised in heart failure but also with atrial fibrillation, reduced kidney function, lung conditions, older age and after intense exercise; excess weight lowers it. Doctors read it with symptoms such as breathlessness or ankle swelling, and higher values usually lead to a heart scan (echocardiogram).',
				severity: 'attention',
				sources: [
					'Synlab CZ, Laboratorní metody: NT-proBNP (interpretace výsledku), https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody',
					'StatPearls: Natriuretic Peptide B Type Test. NCBI Bookshelf, https://www.ncbi.nlm.nih.gov/books/NBK556136/',
					'NICE NG106 Chronic heart failure in adults: diagnosis and management (2018): NT-proBNP > 2000 ng/L refer urgently for specialist assessment within 2 weeks; 400-2000 within 6 weeks',
					'McDonagh TA et al. 2021 ESC Guidelines for the diagnosis and treatment of acute and chronic heart failure. Eur Heart J 2021;42:3599-726 (NT-proBNP < 125 ng/L makes heart failure unlikely)'
				]
			}
		}
	],
	variation: {
		wbc: {
			rcvUp: 36.9,
			rcvDown: 26.9
		},
		rbc: {
			rcvUp: 8.4,
			rcvDown: 7.8
		},
		hgb: {
			rcvUp: 8.7,
			rcvDown: 8.0
		},
		hct: {
			rcvUp: 8.9,
			rcvDown: 8.2
		},
		mcv: {
			rcvUp: 3.2,
			rcvDown: 3.1
		},
		mch: {
			rcvUp: 3.8,
			rcvDown: 3.7
		},
		mchc: {
			rcvUp: 4.0,
			rcvDown: 3.8
		},
		rdw: {
			rcvUp: 7.5,
			rcvDown: 7.0
		},
		plt: {
			rcvUp: 21.0,
			rcvDown: 17.3
		},
		mpv: {
			rcvUp: 7.7,
			rcvDown: 7.1
		},
		neut_abs: {
			rcvUp: 47.8,
			rcvDown: 32.3
		},
		lymph_abs: {
			rcvUp: 37.5,
			rcvDown: 27.3
		},
		mono_abs: {
			rcvUp: 48.8,
			rcvDown: 32.8
		},
		eos_abs: {
			rcvUp: 95.5,
			rcvDown: 48.8
		},
		baso_abs: {
			rcvUp: 79.0,
			rcvDown: 44.1
		},
		glucose: {
			rcvUp: 14.9,
			rcvDown: 12.9
		},
		hba1c: {
			rcvUp: 7.5,
			rcvDown: 7.0
		},
		insulin: {
			rcvUp: 100.7,
			rcvDown: 50.2
		},
		creatinine: {
			rcvUp: 16.1,
			rcvDown: 13.9
		},
		egfr: {
			rcvUp: 19.6,
			rcvDown: 16.4
		},
		uric_acid: {
			rcvUp: 27.0,
			rcvDown: 21.3
		},
		urea: {
			rcvUp: 49.1,
			rcvDown: 32.9
		},
		sodium: {
			rcvUp: 4.8,
			rcvDown: 4.6
		},
		potassium: {
			rcvUp: 12.7,
			rcvDown: 11.3
		},
		chloride: {
			rcvUp: 5.6,
			rcvDown: 5.3
		},
		calcium: {
			rcvUp: 10.7,
			rcvDown: 9.7
		},
		magnesium: {
			rcvUp: 11.1,
			rcvDown: 10.0
		},
		phosphate: {
			rcvUp: 24.1,
			rcvDown: 19.4
		},
		alt: {
			rcvUp: 43.2,
			rcvDown: 30.2
		},
		ast: {
			rcvUp: 31.4,
			rcvDown: 23.9
		},
		ggt: {
			rcvUp: 29.5,
			rcvDown: 22.8
		},
		alp: {
			rcvUp: 20.0,
			rcvDown: 16.7
		},
		ldh: {
			rcvUp: 19.0,
			rcvDown: 15.9
		},
		ck: {
			rcvUp: 56.4,
			rcvDown: 36.1
		},
		amylase: {
			rcvUp: 21.9,
			rcvDown: 18.0
		},
		lipase: {
			rcvUp: 26.9,
			rcvDown: 21.2
		},
		bilirubin: {
			rcvUp: 79.1,
			rcvDown: 44.2
		},
		bilirubin_direct: {
			rcvUp: 78.7,
			rcvDown: 44.0
		},
		albumin: {
			rcvUp: 10.3,
			rcvDown: 9.3
		},
		total_protein: {
			rcvUp: 10.7,
			rcvDown: 9.7
		},
		cholesterol: {
			rcvUp: 17.1,
			rcvDown: 14.6
		},
		hdl: {
			rcvUp: 18.9,
			rcvDown: 15.9
		},
		ldl: {
			rcvUp: 26.7,
			rcvDown: 21.1
		},
		non_hdl: {
			rcvUp: 25.7,
			rcvDown: 20.4
		},
		triglycerides: {
			rcvUp: 72.6,
			rcvDown: 42.1
		},
		tsh: {
			rcvUp: 63.9,
			rcvDown: 39.0
		},
		ft4: {
			rcvUp: 16.3,
			rcvDown: 14.0
		},
		ft3: {
			rcvUp: 15.6,
			rcvDown: 13.5
		},
		iron: {
			rcvUp: 112.4,
			rcvDown: 52.9
		},
		ferritin: {
			rcvUp: 45.4,
			rcvDown: 31.2
		},
		transferrin: {
			rcvUp: 9.7,
			rcvDown: 8.9
		},
		tsat: {
			rcvUp: 113.8,
			rcvDown: 53.2
		},
		vitamin_d: {
			rcvUp: 22.5,
			rcvDown: 18.3
		},
		vitamin_b12: {
			rcvUp: 61.6,
			rcvDown: 38.1
		},
		folate: {
			rcvUp: 98.0,
			rcvDown: 49.5
		},
		crp: {
			rcvUp: 151.5,
			rcvDown: 60.2
		},
		inr: {
			rcvUp: 11.4,
			rcvDown: 10.3
		},
		aptt: {
			rcvUp: 9.5,
			rcvDown: 8.7
		},
		aptt_ratio: {
			rcvUp: 9.5,
			rcvDown: 8.7
		},
		fibrinogen: {
			rcvUp: 40.5,
			rcvDown: 28.8
		},
		testosterone: {
			rcvUp: 50.0,
			rcvDown: 33.3
		},
		cortisol: {
			rcvUp: 56.4,
			rcvDown: 36.1
		},
		psa: {
			rcvUp: 23.4,
			rcvDown: 19.0
		},
		nt_probnp: {
			rcvUp: 153.7,
			rcvDown: 60.6
		}
	},
	pairs: [
		{
			id: 'tsh_ft4',
			a: 'tsh',
			b: 'ft4',
			relation: 'negative',
			why: 'TSH from the pituitary tells the thyroid to make T4, and T4 in turn switches TSH off, so the two normally move in opposite directions. TSH reacts strongly to small changes in free T4, so it usually moves first and further.',
			windowDays: 0,
			together: {
				title: 'TSH and free T4 moved in opposite directions',
				says: 'TSH and free T4 both changed clearly, in the opposite directions the thyroid feedback loop expects, and at least one is now outside its range. This is the usual way a thyroid that is becoming more or less active shows up, and it is also expected after starting or changing a levothyroxine dose. High-dose biotin (vitamin B7) supplements can mimic an overactive pattern on some lab methods. Doctors usually look at the direction of change, any medicines and whether a repeat test or anti-TPO is needed.',
				severity: 'attention',
				require: 'one_outside'
			},
			aAlone: {
				title: 'TSH changed while free T4 stayed steady',
				says: 'TSH moved clearly while free T4 stayed about the same. TSH is very sensitive, so this is often the earliest sign of a thyroid drifting, but it also shifts during recovery from an illness and in the weeks after a levothyroxine dose change. Doctors usually repeat TSH with free T4 after 6 to 12 weeks before drawing conclusions.',
				severity: 'info',
				require: 'one_outside'
			},
			bAlone: {
				title: 'Free T4 changed while TSH stayed steady',
				says: 'Free T4 moved clearly but TSH did not follow. Common harmless reasons are taking levothyroxine shortly before the blood test, a different lab method, high-dose biotin supplements, or the first months after treatment for an overactive thyroid, when TSH can stay low while free T4 falls. If it persists, doctors may repeat the test on another method and, less often, look at the pituitary.',
				severity: 'info',
				require: 'one_outside'
			},
			opposite: {
				title: 'TSH and free T4 moved the same way',
				says: 'TSH and free T4 both rose, or both fell, which goes against the usual feedback loop. Both rising is most often a test or timing effect, such as antibodies that interfere with the TSH test, or levothyroxine taken irregularly and then just before the test; both falling is common during or soon after a serious illness or with steroid medicines. Doctors usually repeat the test, sometimes on a different method, and only rarely look further at the pituitary.',
				severity: 'attention',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Koulouri O, Moran C, Halsall D, Chatterjee K, Gurnell M. Pitfalls in the measurement and interpretation of thyroid function tests. Best Pract Res Clin Endocrinol Metab 2013;27:745-62. PMC3857600',
				'Pirahanchi Y et al. Physiology, Thyroid Stimulating Hormone (archived). StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated May 2023. NBK499850',
				'2026 ETA guideline on interference in immunoassay measurements used in assessment of thyroid function. PMC13482799',
				'NICE NG145 Thyroid disease: assessment and management (2019)'
			]
		},
		{
			id: 'ft4_ft3',
			a: 'ft4',
			b: 'ft3',
			relation: 'positive',
			why: "Most T3, the active hormone, is made from T4 in the body's tissues, so when thyroid activity changes the two usually rise or fall together.",
			windowDays: 0,
			together: {
				title: 'Free T4 and free T3 moved together',
				says: 'Free T4 and free T3 changed clearly in the same direction and at least one is outside its range. This is the usual pattern when thyroid activity truly changes, or after a change in thyroid medicine. Doctors usually read this alongside TSH.',
				severity: 'attention',
				require: 'one_outside'
			},
			bAlone: {
				title: 'Free T3 fell while free T4 held steady',
				says: 'Free T3 dropped clearly while free T4 did not. The body converts less T4 into T3 during illness, after surgery, and with strict dieting or fasting, so this is often the body saving energy rather than a thyroid problem. Doctors usually recheck thyroid tests once the person is well again.',
				severity: 'info',
				direction: 'down',
				require: 'none'
			},
			strength: 'moderate',
			sources: [
				'Ganesan K et al. Euthyroid Sick Syndrome. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated December 2022. NBK482219',
				'Koulouri O, Moran C, Halsall D, Chatterjee K, Gurnell M. Pitfalls in the measurement and interpretation of thyroid function tests. Best Pract Res Clin Endocrinol Metab 2013;27:745-62. PMC3857600'
			]
		},
		{
			id: 'tsh_ldl',
			a: 'tsh',
			b: 'ldl',
			relation: 'positive',
			why: 'Thyroid hormone helps the liver clear LDL cholesterol from the blood, so when the thyroid slows down (TSH rising) LDL tends to rise, and it usually falls again once thyroid levels are corrected.',
			windowDays: 30,
			together: {
				title: 'TSH and LDL cholesterol rose together',
				says: 'TSH and LDL cholesterol both rose clearly and at least one is above range. An underactive thyroid is a well-known, reversible cause of higher cholesterol, so doctors usually check thyroid function before or alongside starting cholesterol medicine. The two are usually looked at together at a routine visit.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Patil N et al. Hypothyroidism. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated February 2024. NBK519536',
				'Mach F et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J 2020;41:111-88'
			]
		},
		{
			id: 'alt_ast',
			a: 'alt',
			b: 'ast',
			relation: 'positive',
			why: 'ALT and AST are both enzymes released when liver cells are irritated, so in most liver conditions they rise and fall together. AST is also found in muscle, heart and red blood cells, while ALT is mostly in the liver.',
			windowDays: 0,
			together: {
				title: 'ALT and AST moved together',
				says: 'Both liver enzymes changed clearly in the same direction and at least one is outside its range. Rising together usually reflects irritated liver cells, commonly from fatty liver, alcohol, medicines or a virus; falling together usually indicates things are settling. Doctors usually ask about alcohol, medicines and weight and may arrange a liver screen.',
				severity: 'attention',
				require: 'one_outside'
			},
			bAlone: {
				title: 'AST rose while ALT stayed steady',
				says: 'AST went up clearly but ALT, the more liver-specific enzyme, did not. This often points to a source outside the liver, especially muscle after hard exercise or an injury, and sometimes to a sample damaged (haemolysed) during collection or to alcohol. Doctors often check CK, a muscle enzyme, and repeat the test after a few days without strenuous exercise.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (British Society of Gastroenterology). Gut 2018;67:6-19. PMC5754852',
				'Jogu P et al. Liver Function Tests. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated June 2026. NBK482489',
				'Pettersson J et al. Muscular exercise can cause highly pathological liver function tests in healthy men. Br J Clin Pharmacol 2008;65:253-9. PMID 17764474'
			]
		},
		{
			id: 'alt_ggt',
			a: 'alt',
			b: 'ggt',
			relation: 'positive',
			why: 'Both enzymes rise when the liver is under strain from fat build-up or alcohol, so they often move together. GGT also responds to alcohol and some medicines on its own.',
			windowDays: 0,
			together: {
				title: 'ALT and GGT rose together',
				says: 'ALT and GGT both rose clearly and at least one is above range. This combination is often seen with fatty liver linked to weight gain or blood sugar, with regular alcohol, or with certain medicines. Cutting down alcohol and losing weight usually bring both down over weeks to months.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (British Society of Gastroenterology). Gut 2018;67:6-19. PMC5754852',
				'Jogu P et al. Liver Function Tests. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated June 2026. NBK482489'
			]
		},
		{
			id: 'alp_ggt',
			a: 'alp',
			b: 'ggt',
			relation: 'positive',
			why: 'ALP comes from both the liver (bile ducts) and bone, while GGT comes from the liver but not from bone. When both rise, the liver or bile ducts are the likely source; when only ALP rises, bone is more likely.',
			windowDays: 0,
			together: {
				title: 'ALP and GGT rose together',
				says: 'ALP and GGT both rose clearly, which usually indicates the extra ALP is coming from the liver or bile ducts rather than bone. This is often seen when bile flow is slowed, for example by gallstones, some medicines or fatty liver. Doctors may arrange a liver ultrasound.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			aAlone: {
				title: 'ALP rose while GGT stayed steady',
				says: 'ALP went up clearly while GGT did not, which suggests the extra ALP is from bone rather than the liver. Normal reasons include growth in teenagers, a healing fracture and late pregnancy; low vitamin D is a common, treatable cause in adults. Doctors usually check vitamin D, calcium and phosphate, and sometimes a bone-specific ALP.',
				severity: 'info',
				direction: 'up',
				require: 'none'
			},
			bAlone: {
				title: 'GGT rose while ALP stayed steady',
				says: 'GGT went up clearly while ALP did not, so a bile-duct problem is less likely. GGT on its own most often responds to alcohol, weight gain and fatty liver, or to medicines such as some epilepsy drugs. GGT typically falls back over about a month after alcohol is cut out.',
				severity: 'info',
				direction: 'up',
				require: 'none'
			},
			strength: 'strong',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (British Society of Gastroenterology). Gut 2018;67:6-19. PMC5754852',
				'Lowe D et al. Serum Alkaline Phosphatase: Clinical and Laboratory Perspectives. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated March 2026. NBK459201',
				'Jogu P et al. Liver Function Tests. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated June 2026. NBK482489',
				'Old and new biomarkers of alcohol abuse: narrative review (GGT half-life about 2-3 weeks, normalises in about 4-6 weeks of abstinence; MCV normalises over 2-4 months). PMC10054673; Protein biomarkers of alcohol abuse, PMC3535006'
			]
		},
		{
			id: 'bilirubin_alt',
			a: 'bilirubin',
			b: 'alt',
			relation: 'positive',
			why: 'When liver cells are injured they handle bilirubin less well, so in hepatitis bilirubin rises along with ALT. Bilirubin can also rise on its own, without liver damage, because of how it is made and processed.',
			windowDays: 0,
			together: {
				title: 'Bilirubin and ALT rose together',
				says: 'Bilirubin and ALT both rose clearly and both are above range. Irritated liver cells that are also struggling to clear bilirubin is a combination doctors take seriously, especially after starting a new medicine or supplement. Doctors look at it promptly, particularly alongside yellow eyes, dark urine or feeling unwell.',
				severity: 'prompt',
				require: 'both_outside',
				towards: 'up'
			},
			aAlone: {
				title: 'Bilirubin rose while liver enzymes stayed steady',
				says: "Bilirubin went up clearly while ALT stayed about the same. With otherwise normal liver tests this is most often Gilbert's syndrome, a common, harmless inherited trait in which bilirubin rises with fasting, illness, dehydration, hard exercise or menstruation. Doctors usually repeat the test on a fasting sample with a direct (conjugated) bilirubin and a blood count to rule out faster red cell breakdown.",
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'moderate',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (British Society of Gastroenterology). Gut 2018;67:6-19. PMC5754852',
				'Grant LM et al. Gilbert Syndrome. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated October 2024. NBK470200',
				"Hy's law (ALT/AST >= 3x ULN with bilirubin >= 2x ULN) as a marker of severe drug-induced liver injury; Risk of acute liver failure in patients with drug-induced liver injury: evaluation of Hy's law and a new prognostic model. PMC4655161"
			]
		},
		{
			id: 'bilirubin_alp',
			a: 'bilirubin',
			b: 'alp',
			relation: 'positive',
			why: 'When bile cannot drain properly, both ALP (made in the bile duct lining) and bilirubin (normally passed out in bile) build up in the blood.',
			windowDays: 0,
			together: {
				title: 'Bilirubin and ALP rose together',
				says: 'Bilirubin and ALP both rose clearly and both are above range. Together they are often seen when the flow of bile is blocked or slowed, for example by a gallstone in the bile duct, and doctors usually arrange an ultrasound promptly. They give it more priority with pain in the upper right abdomen, fever, itching, pale stools or dark urine.',
				severity: 'prompt',
				require: 'both_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Jogu P et al. Liver Function Tests. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated June 2026. NBK482489',
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (British Society of Gastroenterology). Gut 2018;67:6-19. PMC5754852'
			]
		},
		{
			id: 'bilirubin_direct_split',
			a: 'bilirubin',
			b: 'bilirubin_direct',
			relation: 'positive',
			why: 'Total bilirubin is the sum of unconjugated bilirubin (made when old red cells are broken down) and direct, conjugated bilirubin (processed by the liver and passed into bile). Which part rises tells doctors where the problem lies.',
			windowDays: 0,
			together: {
				title: 'Total and direct bilirubin rose together',
				says: 'Both total and direct (conjugated) bilirubin rose clearly. A rise in the direct part usually indicates bilirubin that has been processed by the liver but is not draining well into the bile, which can come from the liver itself or from the bile ducts. Doctors usually look at the other liver tests and may arrange an ultrasound.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			aAlone: {
				title: 'Bilirubin rose but the direct part did not',
				says: "Total bilirubin went up clearly while the direct (conjugated) part stayed steady, so the increase is in unconjugated bilirubin. This is typical of Gilbert's syndrome, which is common and harmless and is often brought out by fasting or illness; less often it comes from faster breakdown of red blood cells. Doctors usually check a blood count and sometimes LDH or reticulocytes to rule that out.",
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Grant LM et al. Gilbert Syndrome. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated October 2024. NBK470200',
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (British Society of Gastroenterology). Gut 2018;67:6-19. PMC5754852',
				'Jogu P et al. Liver Function Tests. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated June 2026. NBK482489'
			]
		},
		{
			id: 'ldh_bilirubin',
			a: 'ldh',
			b: 'bilirubin',
			relation: 'positive',
			why: 'When red blood cells break down faster than normal (haemolysis) they release LDH, and the freed haemoglobin is turned into unconjugated bilirubin, so the two rise together.',
			windowDays: 0,
			together: {
				title: 'LDH and bilirubin rose together',
				says: 'LDH and bilirubin both rose clearly and both are above range. Together they can point to red blood cells breaking down faster than usual, especially if haemoglobin dropped at the same time; a sample damaged during collection can also raise LDH. Doctors may check a blood count, reticulocytes and haptoglobin.',
				severity: 'attention',
				require: 'both_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (British Society of Gastroenterology). Gut 2018;67:6-19. PMC5754852',
				'Grant LM et al. Gilbert Syndrome. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated October 2024. NBK470200'
			]
		},
		{
			id: 'ck_ast',
			a: 'ck',
			b: 'ast',
			relation: 'positive',
			why: 'CK is a muscle enzyme, and AST is also present in muscle, so muscle strain or injury raises both. This is why a raised AST is not always from the liver.',
			windowDays: 0,
			together: {
				title: 'CK and AST rose together',
				says: 'CK and AST both rose clearly, which usually indicates the AST is coming from muscle rather than the liver. Hard exercise, especially weight training, can raise both for up to a week, and so can a fall, an injection into muscle or some medicines such as statins. Doctors usually repeat the tests after a week without strenuous exercise and ask about muscle pain or weakness.',
				severity: 'info',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'strong',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (British Society of Gastroenterology). Gut 2018;67:6-19. PMC5754852',
				'Pettersson J et al. Muscular exercise can cause highly pathological liver function tests in healthy men. Br J Clin Pharmacol 2008;65:253-9. PMID 17764474',
				'Jogu P et al. Liver Function Tests. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated June 2026. NBK482489'
			]
		},
		{
			id: 'albumin_calcium',
			a: 'albumin',
			b: 'calcium',
			relation: 'positive',
			why: 'About 40% of the calcium in blood is carried on albumin, so when albumin goes up or down the measured total calcium follows, even if the active (free) calcium has not changed.',
			windowDays: 0,
			together: {
				title: 'Albumin and calcium moved together',
				says: 'Albumin and calcium changed clearly in the same direction. Because albumin carries calcium, this is often a change in the carrier rather than in calcium itself: both rise with dehydration or a long tourniquet, and both fall during illness or when protein levels are low. The albumin-adjusted calcium is usually the better guide, and it is the value doctors look at if it is also outside range.',
				severity: 'info',
				require: 'one_outside'
			},
			bAlone: {
				title: 'Calcium changed while albumin stayed steady',
				says: 'Calcium moved clearly while albumin, its main carrier, stayed about the same, so this is more likely a real change in calcium. Doctors usually repeat the test and, if calcium is high or low, check parathyroid hormone (PTH), vitamin D, magnesium and kidney function, and review medicines such as thiazide water tablets, lithium or vitamin D.',
				severity: 'attention',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Gounden V et al. Hypoalbuminemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated August 2026. NBK526080',
				'Tides within ourselves: how posture can affect blood volume, blood cells and clinical reasoning. PMC5457476'
			]
		},
		{
			id: 'albumin_total_protein',
			a: 'albumin',
			b: 'total_protein',
			relation: 'positive',
			why: 'Total protein is albumin plus the globulins (mainly antibodies and inflammation proteins), so the two move together when blood is more or less concentrated. When total protein changes without albumin, the globulins are what changed.',
			windowDays: 0,
			together: {
				title: 'Albumin and total protein moved together',
				says: 'Albumin and total protein changed clearly in the same direction. This often reflects how concentrated the blood was: both rise with dehydration or standing for a long time before the test, and both fall with illness, low protein intake, or protein loss through the kidneys or gut. Doctors usually look further when both are falling and outside range.',
				severity: 'info',
				require: 'one_outside'
			},
			bAlone: {
				title: 'Total protein rose while albumin did not',
				says: 'Total protein rose clearly while albumin stayed steady, which indicates the other proteins, the globulins, went up. This is often seen with ongoing inflammation, long-standing infection or liver conditions, and less commonly with an abnormal antibody protein. If it persists, doctors usually check a protein electrophoresis.',
				severity: 'attention',
				direction: 'up',
				require: 'none'
			},
			strength: 'strong',
			sources: [
				'Gounden V et al. Hypoalbuminemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated August 2026. NBK526080',
				'Tishkowski K, Zubair M. Erythrocyte Sedimentation Rate. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated July 2025. NBK557485'
			]
		},
		{
			id: 'albumin_crp',
			a: 'albumin',
			b: 'crp',
			relation: 'negative',
			why: 'During inflammation the liver makes more CRP and less albumin, so CRP rises as albumin falls.',
			windowDays: 0,
			together: {
				title: 'Albumin fell as CRP rose',
				says: 'Albumin dropped clearly while CRP rose, the usual pattern when the body is fighting an infection or inflammation, because the liver switches from making albumin to making inflammation proteins. Albumin usually recovers over a few weeks once the inflammation settles. Doctors usually look further if CRP stays high or albumin keeps falling.',
				severity: 'info',
				require: 'one_outside',
				towards: 'down'
			},
			strength: 'moderate',
			sources: [
				'Gulhar R et al. Physiology, Acute Phase Reactants. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated April 2023. NBK519570',
				'Gounden V et al. Hypoalbuminemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated August 2026. NBK526080'
			]
		},
		{
			id: 'albumin_hgb',
			a: 'albumin',
			b: 'hgb',
			relation: 'positive',
			why: 'Neither albumin nor red cells pass easily out of the blood vessels, so a change in the watery part of the blood (plasma) moves both up or down together, for example with dehydration, posture or fluid retention.',
			windowDays: 0,
			together: {
				title: 'Albumin and haemoglobin moved together',
				says: 'Albumin and haemoglobin changed clearly in the same direction. When both shift together the usual explanation is a change in how concentrated the blood was, rather than in either one: both run higher with dehydration or after standing, and lower after lying down for a while, with extra fluid, or in pregnancy. A repeat under similar conditions (well hydrated, seated, same time of day) is the usual way to tell before reading much into either value.',
				severity: 'info',
				require: 'one_outside'
			},
			strength: 'moderate',
			sources: [
				'Tides within ourselves: how posture can affect blood volume, blood cells and clinical reasoning. PMC5457476',
				'Experimental basis of standardized specimen collection: effect of posture on blood picture (albumin, haemoglobin, haematocrit rise when upright). PMID 3356238'
			]
		},
		{
			id: 'ferritin_crp',
			a: 'ferritin',
			b: 'crp',
			relation: 'positive',
			why: "Ferritin is the body's iron-store protein, but it is also an acute-phase protein that rises with infection and inflammation, together with CRP. So a ferritin rise alongside CRP does not by itself mean more stored iron.",
			windowDays: 0,
			together: {
				title: 'Ferritin rose together with CRP',
				says: 'Ferritin and CRP both rose clearly. Ferritin goes up during infection or inflammation, so this rise most likely reflects the inflammation rather than extra iron, and it can also hide low iron stores. Doctors usually recheck ferritin a few weeks after recovery, together with transferrin saturation.',
				severity: 'info',
				require: 'one_outside',
				towards: 'up'
			},
			aAlone: {
				title: 'Ferritin rose without a rise in CRP',
				says: 'Ferritin went up clearly while CRP stayed steady, so short-term inflammation is a less likely explanation. Common reasons include fatty liver, regular alcohol, weight gain and diabetes; recent iron tablets or infusions and, less often, inherited iron overload (haemochromatosis) are others. Doctors usually check transferrin saturation and liver tests next.',
				severity: 'attention',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Gulhar R et al. Physiology, Acute Phase Reactants. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated April 2023. NBK519570',
				'WHO guideline on use of ferritin concentrations to assess iron status in individuals and populations (2020)',
				'Associations between metabolic hyperferritinemia, fibrosis-promoting alleles, and clinical outcomes in steatotic liver disease. PMC10872664',
				'HFE-Related Hemochromatosis. GeneReviews, NCBI Bookshelf NBK1440'
			]
		},
		{
			id: 'ferritin_tsat',
			a: 'ferritin',
			b: 'tsat',
			relation: 'positive',
			why: 'Ferritin shows how much iron is stored and transferrin saturation shows how much iron is in transit in the blood. They fall together as iron runs low and rise together when iron builds up.',
			windowDays: 0,
			together: {
				title: 'Ferritin and transferrin saturation moved together',
				says: 'Ferritin and transferrin saturation changed clearly in the same direction. Both falling is the usual way iron stores run down, from blood loss such as heavy periods, low intake or poor absorption; both rising can follow iron treatment, and when both are high without treatment doctors think about iron overload. Doctors usually look further when either is outside range.',
				severity: 'attention',
				require: 'one_outside'
			},
			bAlone: {
				title: 'Transferrin saturation rose while ferritin stayed steady',
				says: 'Transferrin saturation rose clearly while ferritin did not. An iron tablet or iron-rich meal shortly before the test is a common reason, since blood iron swings a lot from hour to hour; in inherited haemochromatosis, raised saturation is often the first change before ferritin climbs. Doctors usually repeat it, ideally without iron supplements beforehand.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			opposite: {
				title: 'Ferritin and transferrin saturation moved apart',
				says: 'Ferritin and transferrin saturation moved in opposite directions. Ferritin rising while saturation falls is typical of inflammation, when the body locks iron away in storage and less reaches the blood, and it is a common cause of mild anaemia during long-term illness; the reverse is less common and often follows an iron tablet taken shortly before the test. Doctors usually look at CRP and the blood count.',
				severity: 'info',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Jogu P et al. Iron-Deficiency Anemia (archived). StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated February 2026. NBK448065',
				'Gulhar R et al. Physiology, Acute Phase Reactants. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated April 2023. NBK519570',
				'The Diagnosis and Management of Hereditary Haemochromatosis (raised transferrin saturation is the earliest biochemical abnormality). PMC2826266; Haemochromatosis revisited, PMC9724105',
				'EASL Clinical Practice Guidelines on haemochromatosis. J Hepatol 2022. PMC11138169'
			]
		},
		{
			id: 'iron_transferrin',
			a: 'iron',
			b: 'transferrin',
			relation: 'negative',
			why: 'When iron runs low the liver makes more transferrin to capture what iron there is, so blood iron falls as transferrin rises. Inflammation is different: transferrin is a negative acute-phase protein, so inflammation lowers both.',
			windowDays: 0,
			together: {
				title: 'Iron fell as transferrin rose',
				says: 'Blood iron fell clearly while transferrin rose, the pattern usually seen as the body runs short of iron. Doctors usually check ferritin and the blood count, and look for causes such as heavy periods, diet or blood loss from the gut.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'down'
			},
			opposite: {
				title: 'Iron and transferrin moved the same way',
				says: 'Blood iron and transferrin changed in the same direction instead of opposite. Both falling together is common with infection, inflammation or long-term illness and with poor nutrition, rather than a simple shortage of iron; both rising is unusual and is often down to test timing. This change is usually read together with ferritin and CRP rather than on its own.',
				severity: 'info',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Jogu P et al. Iron-Deficiency Anemia (archived). StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated February 2026. NBK448065',
				'Gulhar R et al. Physiology, Acute Phase Reactants. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated April 2023. NBK519570'
			]
		},
		{
			id: 'ferritin_alt',
			a: 'ferritin',
			b: 'alt',
			relation: 'positive',
			why: 'Liver cells contain a lot of ferritin and release it when irritated, and fatty liver raises ferritin through low-grade inflammation, so ferritin and ALT often rise together without any iron overload.',
			windowDays: 0,
			together: {
				title: 'Ferritin rose together with ALT',
				says: 'Ferritin and ALT both rose clearly. This pairing is often seen with fatty liver and regular alcohol, where ferritin reflects liver irritation rather than too much iron. Doctors usually check transferrin saturation: if it is normal, iron overload is unlikely and the focus is on the liver, weight and alcohol.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Associations between metabolic hyperferritinemia, fibrosis-promoting alleles, and clinical outcomes in steatotic liver disease. PMC10872664',
				'Gulhar R et al. Physiology, Acute Phase Reactants. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated April 2023. NBK519570'
			]
		},
		{
			id: 'hgb_ferritin',
			a: 'hgb',
			b: 'ferritin',
			relation: 'positive',
			why: 'Ferritin falls first as iron stores empty; once they run out the bone marrow cannot make enough haemoglobin, so haemoglobin follows ferritin down.',
			windowDays: 0,
			together: {
				title: 'Haemoglobin and ferritin fell together',
				says: 'Haemoglobin and ferritin both dropped clearly, the usual way iron-deficiency anaemia develops as stores run out and red cell production slows. Common causes include heavy periods, pregnancy, low intake and blood loss from the gut. Doctors usually look for the cause as well as starting iron.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'down'
			},
			strength: 'moderate',
			sources: [
				'Jogu P et al. Iron-Deficiency Anemia (archived). StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated February 2026. NBK448065',
				'Snook J et al. BSG guidelines for the management of iron deficiency anaemia in adults. Gut 2021;70:2030-51. PMC8515119'
			]
		},
		{
			id: 'hgb_hct',
			a: 'hgb',
			b: 'hct',
			relation: 'positive',
			why: 'Haematocrit is the share of blood volume taken up by red cells and haemoglobin is the oxygen-carrying protein inside them, so both reflect the amount of red cells in a given volume of blood.',
			windowDays: 0,
			together: {
				title: 'Haemoglobin and haematocrit moved together',
				says: 'Haemoglobin and haematocrit changed clearly in the same direction, so the amount of red cells per volume of blood really changed. Both rising is often due to dehydration, smoking, living at altitude or testosterone treatment; both falling is the usual pattern of anaemia or of extra fluid in the blood. When they are outside range, doctors usually read them along with the rest of the blood count.',
				severity: 'attention',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Mondal H et al. Hematocrit. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated October 2024. NBK542276',
				'Tides within ourselves: how posture can affect blood volume, blood cells and clinical reasoning. PMC5457476'
			]
		},
		{
			id: 'hgb_rbc',
			a: 'hgb',
			b: 'rbc',
			relation: 'positive',
			why: 'Haemoglobin depends on both the number of red cells and how much haemoglobin each one holds, so the two usually move together; when they separate, the size or filling of the cells has changed.',
			windowDays: 0,
			aAlone: {
				title: 'Haemoglobin fell while the red cell count held',
				says: 'Haemoglobin dropped clearly while the number of red cells stayed about the same, so each cell is carrying less haemoglobin. This is often an early sign of low iron, when new cells come out smaller and paler. Doctors usually look at MCV, MCH and ferritin next.',
				severity: 'info',
				direction: 'down',
				require: 'none'
			},
			bAlone: {
				title: 'Red cell count rose while haemoglobin did not',
				says: 'The red cell count went up clearly but haemoglobin did not, which indicates the cells are smaller. A high count of small cells with a near-normal haemoglobin is typical of thalassaemia trait, a common inherited feature in people with Mediterranean, Middle Eastern, Asian or African ancestry that usually needs no treatment. Doctors usually compare MCV with ferritin and may test for thalassaemia trait if iron is normal.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Maner BS et al. Mean Corpuscular Volume. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated July 2024. NBK545275',
				'Mondal H et al. Hematocrit. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated October 2024. NBK542276',
				'Jogu P et al. Iron-Deficiency Anemia (archived). StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated February 2026. NBK448065'
			]
		},
		{
			id: 'mcv_mch',
			a: 'mcv',
			b: 'mch',
			relation: 'positive',
			why: 'MCV is the average size of a red cell and MCH the average amount of haemoglobin in it; bigger cells hold more haemoglobin, so the two nearly always move together.',
			windowDays: 0,
			together: {
				title: 'Red cell size and haemoglobin content moved together',
				says: 'MCV and MCH changed clearly in the same direction. Both falling is typical of low iron or thalassaemia trait; both rising is often seen with low vitamin B12 or folate, regular alcohol, liver conditions, an underactive thyroid or some medicines such as methotrexate. When they are outside range, the usual next tests are ferritin, B12 and folate.',
				severity: 'attention',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Maner BS et al. Mean Corpuscular Volume. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated July 2024. NBK545275'
			]
		},
		{
			id: 'ggt_mcv',
			a: 'ggt',
			b: 'mcv',
			relation: 'positive',
			why: 'Regular alcohol raises GGT by stimulating liver enzymes and also enlarges red cells, so both rise with drinking. GGT falls within weeks of stopping, MCV more slowly over two to four months because red cells live about 120 days.',
			windowDays: 0,
			together: {
				title: 'GGT and red cell size rose together',
				says: 'GGT and MCV both rose clearly. This combination is often linked with regular alcohol, and also with liver conditions or some medicines. Doctors usually ask about drinking; if alcohol is the reason, GGT usually settles within about a month and MCV over a few months.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (British Society of Gastroenterology). Gut 2018;67:6-19. PMC5754852',
				'Maner BS et al. Mean Corpuscular Volume. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated July 2024. NBK545275',
				'Old and new biomarkers of alcohol abuse: narrative review (GGT half-life about 2-3 weeks, normalises in about 4-6 weeks of abstinence; MCV normalises over 2-4 months). PMC10054673; Protein biomarkers of alcohol abuse, PMC3535006'
			]
		},
		{
			id: 'crp_esr',
			a: 'crp',
			b: 'esr',
			relation: 'positive',
			why: 'Both rise with inflammation. CRP changes within hours to days, while ESR depends on slower-moving blood proteins and on the red cells themselves, so it rises and falls more slowly and is affected by other things.',
			windowDays: 0,
			together: {
				title: 'CRP and ESR moved together',
				says: 'CRP and ESR changed clearly in the same direction and at least one is outside its range. Both rising usually reflects an infection or inflammation somewhere in the body, and both falling usually indicates it is settling, for example with treatment. Doctors usually look further if they are rising without an obvious reason such as a recent cold.',
				severity: 'attention',
				require: 'one_outside'
			},
			aAlone: {
				title: 'CRP rose while ESR stayed steady',
				says: 'CRP went up clearly while ESR did not. CRP reacts within hours, while ESR takes days to catch up, so this is common early in an infection or after a short-lived one; a recent minor illness is a frequent reason. Doctors usually repeat both if there is no clear cause.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			bAlone: {
				title: 'ESR rose while CRP stayed steady',
				says: 'ESR went up clearly while CRP did not. ESR is raised by things other than active inflammation, including anaemia, pregnancy, older age, kidney disease and higher levels of antibody proteins, and it lags behind as inflammation settles. If it stays high, doctors usually check the blood count, kidney function and sometimes a protein electrophoresis.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Tishkowski K, Zubair M. Erythrocyte Sedimentation Rate. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated July 2025. NBK557485',
				'Singh B et al. C-Reactive Protein: Clinical Relevance and Interpretation. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated May 2025. NBK441843',
				'Gulhar R et al. Physiology, Acute Phase Reactants. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated April 2023. NBK519570'
			]
		},
		{
			id: 'crp_neutrophils',
			a: 'crp',
			b: 'neut_abs',
			relation: 'positive',
			why: 'Bacterial infections push both up: the bone marrow releases more neutrophils and the liver makes more CRP. Viral infections often raise CRP less and may not raise neutrophils at all.',
			windowDays: 0,
			together: {
				title: 'CRP and neutrophils rose together',
				says: 'CRP and the neutrophil count both rose clearly, a pattern often seen with a bacterial infection or other active inflammation. Doctors usually assess it alongside any fever or feeling unwell; otherwise the values are usually repeated once any illness has passed.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			bAlone: {
				title: 'Neutrophils rose while CRP stayed steady',
				says: 'Neutrophils went up clearly while CRP did not, so infection is a less likely cause. Common reasons include steroid medicines, smoking, hard exercise, stress and pregnancy. Doctors usually repeat the count and look at the rest of the blood count if it stays high.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'moderate',
			sources: [
				'Tahir N et al. Neutrophilia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated April 2023. NBK570571',
				'Singh B et al. C-Reactive Protein: Clinical Relevance and Interpretation. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated May 2025. NBK441843'
			]
		},
		{
			id: 'crp_fibrinogen',
			a: 'crp',
			b: 'fibrinogen',
			relation: 'positive',
			why: 'Fibrinogen, the main clotting protein, is also an acute-phase protein, so infection and inflammation raise it together with CRP, though more slowly.',
			windowDays: 0,
			together: {
				title: 'CRP and fibrinogen rose together',
				says: 'CRP and fibrinogen both rose clearly. The liver makes more fibrinogen during inflammation, so this usually reflects an infection, injury, surgery or an inflammatory condition rather than a clotting problem in itself. It is usually rechecked once the cause has settled.',
				severity: 'info',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Gulhar R et al. Physiology, Acute Phase Reactants. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated April 2023. NBK519570'
			]
		},
		{
			id: 'crp_platelets',
			a: 'crp',
			b: 'plt',
			relation: 'positive',
			why: 'Inflammation signals, especially IL-6, stimulate the bone marrow to make more platelets, so platelets often climb during and shortly after a rise in CRP.',
			windowDays: 0,
			together: {
				title: 'CRP and platelets rose together',
				says: 'CRP and platelets both rose clearly. Platelets often climb during and after an infection or inflammation and usually return to normal once it settles, so this is most often a reaction rather than a blood disorder. Doctors usually recheck the count a few weeks after recovery.',
				severity: 'info',
				require: 'one_outside',
				towards: 'up'
			},
			bAlone: {
				title: 'Platelets rose while CRP stayed steady',
				says: 'Platelets went up clearly without a rise in CRP. Low iron is a common reason, as are recent bleeding, recovery from an infection, or not having a spleen. If the count stays above range, doctors usually check ferritin and repeat the blood count, and refer on only if no cause is found.',
				severity: 'attention',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'moderate',
			sources: [
				'Rokkam VR et al. Secondary Thrombocytosis. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated October 2026. NBK560810',
				'Gulhar R et al. Physiology, Acute Phase Reactants. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated April 2023. NBK519570'
			]
		},
		{
			id: 'neutrophils_lymphocytes',
			a: 'neut_abs',
			b: 'lymph_abs',
			relation: 'negative',
			why: "Stress hormones, including steroid medicines and the body's own cortisol during an acute illness, push neutrophils up and lymphocytes down at the same time.",
			windowDays: 0,
			together: {
				title: 'Neutrophils up, lymphocytes down',
				says: 'Neutrophils rose clearly while lymphocytes fell, a common stress pattern in the blood count. It is often seen with steroid medicines such as prednisone, after surgery, during an acute illness or infection, and after intense physical stress. It usually reverses within days once the trigger passes; doctors look further only if it persists without a reason.',
				severity: 'info',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Tahir N et al. Neutrophilia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated April 2023. NBK570571',
				'Ronchetti S et al. How glucocorticoids affect the neutrophil life. Int J Mol Sci 2018. PMC6321245'
			]
		},
		{
			id: 'creatinine_urea',
			a: 'creatinine',
			b: 'urea',
			relation: 'positive',
			why: 'Both are waste products cleared by the kidneys, so when kidney filtration falls both rise. Urea is also affected by protein intake, hydration and bleeding into the gut, and creatinine by muscle mass.',
			windowDays: 0,
			together: {
				title: 'Creatinine and urea rose together',
				says: 'Creatinine and urea both rose clearly, which usually reflects kidneys filtering less, at least for now. Dehydration, a recent illness and some medicines (water tablets, blood pressure medicines such as ACE inhibitors, anti-inflammatory painkillers) are common reversible causes. Doctors usually repeat the test and review eGFR and medicines.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			aAlone: {
				title: 'Creatinine rose while urea stayed steady',
				says: 'Creatinine went up clearly while urea did not. Apart from kidney function, creatinine rises with more muscle, creatine supplements, a large meat meal before the test, and some medicines such as trimethoprim that slow its removal without harming the kidneys. These are relevant context when the result is read, and doctors may repeat it or check cystatin C.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			bAlone: {
				title: 'Urea rose while creatinine stayed steady',
				says: 'Urea went up clearly while creatinine did not. This is often due to dehydration, a high-protein diet, steroid medicines or a recent illness, and less often bleeding in the stomach or upper gut, which shows as black, tarry stools. Doctors give it more priority alongside black stools or dizziness.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Gounden V et al. Renal Function Tests. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated July 2024. NBK507821',
				'Hosten AO. BUN and Creatinine. In: Clinical Methods, 3rd ed. NCBI Bookshelf NBK305'
			]
		},
		{
			id: 'potassium_creatinine',
			a: 'potassium',
			b: 'creatinine',
			relation: 'positive',
			why: 'The kidneys remove most of the potassium we eat, so when kidney function drops (creatinine rising) potassium tends to rise, especially with medicines that hold potassium back.',
			windowDays: 0,
			together: {
				title: 'Potassium and creatinine rose together',
				says: 'Potassium and creatinine both rose clearly. Reduced clearance by the kidneys is the usual link, and medicines such as ACE inhibitors, ARBs, spironolactone and anti-inflammatory painkillers often play a part. Doctors usually repeat the test and review medicines.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			aAlone: {
				title: 'Potassium rose while creatinine stayed steady',
				says: 'Potassium went up clearly while kidney function stayed steady. A frequent harmless cause is the sample itself: a long tourniquet, fist clenching, a delay before processing, or damaged red cells can all release potassium into the tube. Doctors usually repeat it promptly and, if it is confirmed, look at medicines and diet.',
				severity: 'attention',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'moderate',
			sources: [
				'Simon LV et al. Hyperkalemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated December 2025. NBK470284'
			]
		},
		{
			id: 'uric_acid_creatinine',
			a: 'uric_acid',
			b: 'creatinine',
			relation: 'positive',
			why: 'About two thirds of uric acid leaves the body through the kidneys, so when kidney function falls uric acid tends to rise with creatinine.',
			windowDays: 0,
			together: {
				title: 'Uric acid and creatinine rose together',
				says: 'Uric acid and creatinine both rose clearly, which often happens when the kidneys clear less, for example with dehydration, water tablets or reduced kidney function. It is most relevant with a history of gout or kidney stones.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			aAlone: {
				title: 'Uric acid rose while kidney function held steady',
				says: 'Uric acid went up clearly while creatinine did not, so the change more likely comes from diet or metabolism. Common reasons are alcohol (especially beer), sugary drinks, red meat and seafood, weight gain, fasting and water tablets. It is most relevant when there is joint pain or a history of gout.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'moderate',
			sources: [
				'Leslie SW et al. Hyperuricemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated October 2023. NBK459218'
			]
		},
		{
			id: 'ntprobnp_creatinine',
			a: 'nt_probnp',
			b: 'creatinine',
			relation: 'positive',
			why: 'NT-proBNP is released by a stretched heart and is partly cleared by the kidneys, so it rises both when the heart is under strain and when kidney function falls.',
			windowDays: 0,
			together: {
				title: 'NT-proBNP and creatinine rose together',
				says: 'NT-proBNP and creatinine both rose clearly. Part of the NT-proBNP rise can come from the kidneys clearing it less well, but heart and kidney strain often go together, for example with fluid build-up. Doctors usually look at this promptly, particularly alongside breathlessness, ankle swelling or weight gain over a few days.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			aAlone: {
				title: 'NT-proBNP rose while kidney function held steady',
				says: 'NT-proBNP went up clearly while creatinine stayed steady, so reduced kidney clearance is unlikely to explain it. It is often a sign that the heart is working harder, and it also rises with an irregular heartbeat such as atrial fibrillation, with lung conditions and with age. Doctors may arrange an ECG or a heart scan.',
				severity: 'attention',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'moderate',
			sources: [
				'Renal clearance of N-terminal pro-brain natriuretic peptide is markedly decreased in chronic kidney disease. PMC7892492',
				'Associations of NT-proBNP, estimated glomerular filtration rate, and mortality in US adults. PMC10526685'
			]
		},
		{
			id: 'sodium_chloride',
			a: 'sodium',
			b: 'chloride',
			relation: 'positive',
			why: "Sodium and chloride make up most of the salt in blood and usually rise and fall together with water balance. When chloride moves on its own it usually reflects a shift in the body's acid-base balance, because chloride trades places with bicarbonate.",
			windowDays: 0,
			together: {
				title: 'Sodium and chloride moved together',
				says: 'Sodium and chloride changed clearly in the same direction, which usually reflects water balance: both rise when the body is short of water and both fall with too much water or some medicines, such as thiazide water tablets or certain antidepressants. Doctors usually look further when sodium is outside range.',
				severity: 'attention',
				require: 'one_outside'
			},
			bAlone: {
				title: 'Chloride changed while sodium stayed steady',
				says: "Chloride moved clearly while sodium did not. Chloride falling on its own is often seen after vomiting or with water tablets, and rising on its own with diarrhoea or after a saline drip, because chloride trades places with bicarbonate. Doctors may check bicarbonate (not in this app's list of tests) to look at the acid-base balance.",
				severity: 'info',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Shrimanker I et al. Electrolytes. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated July 2023. NBK541123',
				'Alkalosis. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing. NBK545269 (vomiting causes chloride loss and metabolic alkalosis)'
			]
		},
		{
			id: 'glucose_sodium',
			a: 'glucose',
			b: 'sodium',
			relation: 'negative',
			why: 'Very high blood sugar draws water out of cells into the blood and dilutes sodium, so measured sodium falls as glucose rises, by roughly 2 mmol/L for every 5.6 mmol/L of extra glucose.',
			windowDays: 0,
			together: {
				title: 'Glucose up, sodium down',
				says: 'Glucose rose clearly while sodium fell. High blood sugar pulls water into the bloodstream and dilutes sodium, so part or all of the low sodium may be from the sugar itself, and it usually corrects as glucose comes down. A very high glucose, or strong thirst, drowsiness or passing a lot of urine, is something doctors treat as needing prompt review.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Hillier TA, Abbott RD, Barrett EJ. Hyponatremia: evaluating the correction factor for hyperglycemia. Am J Med 1999;106:399-403. PMID 10225241',
				'Rout P et al. Hyponatremia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated June 2026. NBK470386'
			]
		},
		{
			id: 'calcium_phosphate',
			a: 'calcium',
			b: 'phosphate',
			relation: 'negative',
			why: 'Parathyroid hormone (PTH) raises calcium and makes the kidneys pass out phosphate, so PTH problems push the two in opposite directions. Vitamin D and kidney function affect both, which can make them move together instead.',
			windowDays: 0,
			together: {
				title: 'Calcium and phosphate moved in opposite directions',
				says: 'Calcium and phosphate moved clearly in opposite directions and at least one is outside its range. This see-saw is the typical effect of parathyroid hormone: calcium rising with phosphate falling can point to an overactive parathyroid gland, and the reverse is seen with an underactive one or with reduced kidney function. Doctors usually check PTH, vitamin D, magnesium and kidney function, and repeat calcium with albumin.',
				severity: 'attention',
				require: 'one_outside'
			},
			opposite: {
				title: 'Calcium and phosphate moved the same way',
				says: 'Calcium and phosphate changed in the same direction. Both falling is often seen with low vitamin D or poor intake or absorption, while both rising can follow high-dose vitamin D, and phosphate tends to rise as kidney function falls. Phosphate also varies with meals and time of day, so a different sampling time can explain part of it. Vitamin D and kidney function are the tests doctors commonly look at next.',
				severity: 'info',
				require: 'one_outside'
			},
			strength: 'moderate',
			sources: [
				'Helbing A et al. Primary Hyperparathyroidism. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated January 2026. NBK441895',
				'Rout P et al. Hyperphosphatemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated June 2023. NBK551586',
				'Kaur J et al. Hypophosphatemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated February 2024. NBK493172'
			]
		},
		{
			id: 'magnesium_calcium',
			a: 'magnesium',
			b: 'calcium',
			relation: 'positive',
			why: 'The parathyroid glands need magnesium to release PTH, so when magnesium runs low calcium tends to fall too, and it is hard to correct until magnesium is replaced.',
			windowDays: 0,
			together: {
				title: 'Magnesium and calcium fell together',
				says: 'Magnesium and calcium both dropped clearly. Low magnesium blunts the hormone that keeps calcium up, so calcium often follows it down; common causes include long-term stomach-acid medicines (PPIs), water tablets, diarrhoea and alcohol. Doctors usually correct magnesium first.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'down'
			},
			strength: 'moderate',
			sources: [
				'Gragossian A et al. Hypomagnesemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated November 2023. NBK500003'
			]
		},
		{
			id: 'magnesium_potassium',
			a: 'magnesium',
			b: 'potassium',
			relation: 'positive',
			why: 'Low magnesium makes the kidneys lose potassium, so the two often fall together, and potassium may not recover until magnesium is replaced.',
			windowDays: 0,
			together: {
				title: 'Magnesium and potassium fell together',
				says: 'Magnesium and potassium both dropped clearly. They are often lost together through water tablets, diarrhoea or vomiting, alcohol or long-term PPIs, and low magnesium itself makes the kidneys waste potassium. Potassium supplements alone may not work until magnesium is corrected.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'down'
			},
			strength: 'moderate',
			sources: [
				'Gragossian A et al. Hypomagnesemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated November 2023. NBK500003'
			]
		},
		{
			id: 'glucose_hba1c',
			a: 'glucose',
			b: 'hba1c',
			relation: 'positive',
			why: 'HbA1c reflects average blood sugar over the past two to three months, so over time it follows the trend in fasting glucose, though more slowly.',
			windowDays: 14,
			together: {
				title: 'Glucose and HbA1c moved together',
				says: 'Fasting glucose and HbA1c changed clearly in the same direction, so the change in blood sugar control is likely real rather than a one-off reading. Rising together often follows weight gain, less activity, steroid medicines or the natural progression of diabetes; falling together usually reflects lifestyle changes or treatment working. Doctors usually review the trend when either is above range.',
				severity: 'attention',
				require: 'one_outside'
			},
			aAlone: {
				title: 'Glucose changed while HbA1c stayed steady',
				says: 'Fasting glucose moved clearly but HbA1c did not. A single glucose reading is affected by not being fully fasted, stress, illness, a late meal or a steroid medicine, while HbA1c shows the longer average. Doctors usually repeat glucose fasting before reading much into it.',
				severity: 'info',
				require: 'one_outside'
			},
			bAlone: {
				title: 'HbA1c changed while glucose stayed steady',
				says: 'HbA1c moved clearly while fasting glucose stayed about the same. HbA1c depends on how long red cells live: low iron can push it up, while recent blood loss, iron treatment, pregnancy or kidney disease can pull it down, and sugar levels after meals can rise before fasting glucose does. Doctors often check the blood count and ferritin, or use another test such as a glucose tolerance test.',
				severity: 'info',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Eyth E et al. Hemoglobin A1C. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated June 2025. NBK549816',
				'American Diabetes Association. Standards of Care in Diabetes 2026, Section 2 Diagnosis and Classification. Diabetes Care 2026;49 Suppl 1'
			]
		},
		{
			id: 'glucose_triglycerides',
			a: 'glucose',
			b: 'triglycerides',
			relation: 'positive',
			why: 'When insulin works poorly the liver makes more triglyceride-rich particles and clears them less well, so higher blood sugar and higher triglycerides tend to go together. Both also rise after a meal.',
			windowDays: 0,
			together: {
				title: 'Glucose and triglycerides rose together',
				says: 'Glucose and triglycerides both rose clearly. The simplest explanation is a sample taken after eating, since both rise after a meal; if the sample was fasting, this pairing is often seen with insulin resistance, weight gain, alcohol or worsening diabetes control. A fasting repeat is the usual way to tell, and doctors look further if it persists.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Karanchi H et al. Hypertriglyceridemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated August 2023. NBK459368',
				'Freeman AM et al. Insulin Resistance. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated August 2023. NBK507839',
				'Nordestgaard BG et al. Fasting is not routinely required for determination of a lipid profile: EAS/EFLM joint consensus statement. Eur Heart J 2016;37:1944-58'
			]
		},
		{
			id: 'insulin_glucose',
			a: 'insulin',
			b: 'glucose',
			relation: 'positive',
			why: 'Insulin keeps glucose in range. When the body becomes resistant to insulin, the pancreas makes more of it, so insulin can rise for years while glucose still looks normal.',
			windowDays: 0,
			together: {
				title: 'Insulin and glucose rose together',
				says: 'Fasting insulin and glucose both rose clearly, so blood sugar is creeping up even with more insulin being made. This pattern is often seen as insulin resistance progresses towards prediabetes. Doctors usually check HbA1c.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			aAlone: {
				title: 'Insulin rose while glucose stayed steady',
				says: 'Fasting insulin went up clearly while glucose stayed about the same, which indicates the body needed more insulin to keep sugar normal. This is often seen with insulin resistance linked to weight gain, inactivity or fatty liver, and also when the sample was not fully fasting. HOMA-IR is a score that combines the two values.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'moderate',
			sources: [
				'Freeman AM et al. Insulin Resistance. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated August 2023. NBK507839'
			]
		},
		{
			id: 'triglycerides_hdl',
			a: 'triglycerides',
			b: 'hdl',
			relation: 'negative',
			why: 'Triglyceride-rich particles swap their fat for cholesterol carried on HDL, so when triglycerides go up HDL usually comes down, and the other way round.',
			windowDays: 0,
			together: {
				title: 'Triglycerides up, HDL down',
				says: 'Triglycerides rose clearly while HDL fell, a pattern often linked with insulin resistance, weight gain around the waist, inactivity and a diet high in sugar and refined starch. It tends to reverse with weight loss and exercise. Doctors usually read it along with blood sugar and blood pressure.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			opposite: {
				title: 'Triglycerides and HDL moved the same way',
				says: 'Triglycerides and HDL changed in the same direction instead of opposite. Both rising together is often seen with regular alcohol, and with oestrogen-containing tablets such as some contraceptive pills or HRT; both falling is less common. Any of these is relevant context when the results are reviewed.',
				severity: 'info',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Karanchi H et al. Hypertriglyceridemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated August 2023. NBK459368',
				'Mach F et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J 2020;41:111-88',
				'Metabolic and biochemical effects of low-to-moderate alcohol consumption (meta-analysis: alcohol raises HDL and apoA1). PMC3568441; The effect of alcohol on postprandial and fasting triglycerides, PMC3179875'
			]
		},
		{
			id: 'cholesterol_ldl',
			a: 'cholesterol',
			b: 'ldl',
			relation: 'positive',
			why: 'LDL carries most of the cholesterol in blood, so total cholesterol usually rises and falls with LDL.',
			windowDays: 0,
			together: {
				title: 'Total and LDL cholesterol moved together',
				says: 'Total and LDL cholesterol changed clearly in the same direction. Rising together often follows diet changes, weight gain, stopping a cholesterol medicine, menopause or an underactive thyroid; falling together usually reflects treatment or lifestyle changes working. Doctors usually review it when LDL is above the target set for the person.',
				severity: 'info',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Mach F et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J 2020;41:111-88',
				'Patil N et al. Hypothyroidism. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated February 2024. NBK519536'
			]
		},
		{
			id: 'uric_acid_triglycerides',
			a: 'uric_acid',
			b: 'triglycerides',
			relation: 'positive',
			why: 'Alcohol, sugary drinks (fructose) and insulin resistance raise both uric acid and triglycerides, and the two are part of the same metabolic picture.',
			windowDays: 0,
			together: {
				title: 'Uric acid and triglycerides rose together',
				says: 'Uric acid and triglycerides both rose clearly. This pairing is often linked with alcohol (beer in particular), sugary drinks, weight gain and insulin resistance. It is most relevant with a history of gout, and the same lifestyle changes usually bring both down.',
				severity: 'info',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Leslie SW et al. Hyperuricemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated October 2023. NBK459218',
				'Karanchi H et al. Hypertriglyceridemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated August 2023. NBK459368'
			]
		},
		{
			id: 'alt_triglycerides',
			a: 'alt',
			b: 'triglycerides',
			relation: 'positive',
			why: 'Fatty liver, the most common cause of a raised ALT, is driven by the same insulin resistance that raises triglycerides, so the two often rise and fall together with weight.',
			windowDays: 0,
			together: {
				title: 'ALT and triglycerides rose together',
				says: 'ALT and triglycerides both rose clearly, a combination often seen as fat builds up in the liver with weight gain, alcohol or insulin resistance. Losing even a modest amount of weight usually brings both down. Doctors may check blood sugar and a liver scan or fibrosis score.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Karanchi H et al. Hypertriglyceridemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated August 2023. NBK459368',
				'Jogu P et al. Liver Function Tests. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated June 2026. NBK482489'
			]
		},
		{
			id: 'triglycerides_calcium',
			a: 'triglycerides',
			b: 'calcium',
			relation: 'positive',
			why: 'Population studies find only a weak link between triglycerides and calcium (correlations around 0.1 to 0.2), and a study following changes over time found no direct link. The practical connection is a laboratory one: very high triglycerides make the sample milky and can make calcium read falsely high on some analysers.',
			windowDays: 0,
			together: {
				title: 'Triglycerides and calcium rose together',
				says: 'Triglycerides and calcium both rose clearly. There is no strong reason in the body for them to move together, but a very fatty (milky) sample, usually from eating before the test, can make calcium read falsely high on some lab methods. A repeat of both on a fasting sample is the usual way to sort this out before reading the calcium; a calcium that stays high when fasting is a real finding.',
				severity: 'info',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'weak',
			sources: [
				'Jin Y et al. Serum calcium levels are not associated with coronary heart disease. Vasc Health Risk Manag 2013;9:517-20. PMC3772709 (calcium vs triglycerides r = 0.13-0.17)',
				'A structural equation model for assessment of links between changes in serum triglycerides, urate and glucose and changes in serum calcium, magnesium and phosphate in type 2 diabetes and non-diabetes metabolism (Vindeln cohort). PMC3265426',
				'Soleimani N, Mohammadzadeh S, Asadian F. Lipemia interferences in biochemical tests, investigating the efficacy of different removal methods in comparison with ultracentrifugation as the gold standard. J Anal Methods Chem 2020. PMC7037534',
				'Corrected serum ionized calcium as a risk factor related to adult dyslipidemia (5,416 Chinese adults). Front Cardiovasc Med 2022;9:916991. PMC9299357'
			]
		},
		{
			id: 'amylase_lipase',
			a: 'amylase',
			b: 'lipase',
			relation: 'positive',
			why: 'Both enzymes are made by the pancreas and leak into the blood when it is inflamed. Amylase also comes from the salivary glands, and both are partly cleared by the kidneys.',
			windowDays: 0,
			together: {
				title: 'Amylase and lipase rose together',
				says: 'Amylase and lipase both rose clearly and both are above range, which points to the pancreas as the source. With tummy pain spreading to the back, vomiting or fever, doctors treat this as needing prompt review; gallstones, alcohol and very high triglycerides are common triggers of pancreas inflammation.',
				severity: 'prompt',
				require: 'both_outside',
				towards: 'up'
			},
			aAlone: {
				title: 'Amylase rose while lipase stayed steady',
				says: 'Amylase went up clearly while lipase, the more pancreas-specific enzyme, did not. This often comes from the salivary glands, from reduced clearance by the kidneys, or from macroamylasaemia, a harmless condition in which amylase sticks to a blood protein and is cleared slowly. Without symptoms doctors often do no more than repeat it, sometimes with a urine amylase.',
				severity: 'info',
				direction: 'up',
				require: 'one_outside'
			},
			strength: 'strong',
			sources: [
				'Zubair M et al. Evaluation of Hyperamylasemia. StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing, updated November 2026. NBK559273',
				'Macroamylasemia; a dilemma in morbidity. PMC4497705'
			]
		},
		{
			id: 'testosterone_hct',
			a: 'testosterone',
			b: 'hct',
			relation: 'positive',
			why: 'Testosterone stimulates red blood cell production, partly by lowering the iron-regulating hormone hepcidin, so haematocrit tends to rise with testosterone, especially on testosterone treatment.',
			windowDays: 30,
			together: {
				title: 'Testosterone and haematocrit rose together',
				says: 'Testosterone and haematocrit both rose clearly. Testosterone stimulates red cell production, so this is an expected effect of testosterone treatment, but a haematocrit that keeps climbing makes the blood thicker. Doctors may adjust the dose or how it is given if haematocrit goes above about 50 to 54%.',
				severity: 'attention',
				require: 'one_outside',
				towards: 'up'
			},
			strength: 'moderate',
			sources: [
				'Bhasin S et al. Testosterone therapy in men with hypogonadism: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab 2018;103:1715-44',
				'Diagnosis, management, and outcomes of drug-induced erythrocytosis: a systematic review. PMC12051125; Bachman E et al. Testosterone suppresses hepcidin in men. PMC3050108'
			]
		}
	]
};
