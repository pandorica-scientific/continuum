// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The data `$lib/health/patterns` runs on: derived values, rules over
 * combinations of results, medicines and what they are known to move, and
 * trends. Each item names the guideline, paper or product information it was
 * taken from.
 *
 * Compiled from a research pass over clinical guidelines (NICE, KDIGO, ESC/EAS,
 * ETA/ATA, WHO, ADA), the primary papers behind each formula, and the Czech
 * and Spanish medicine registers (SÚKL, CIMA). Wording is for a household and
 * never a diagnosis: each rule says what a combination is often seen with and
 * that it is worth asking a doctor about.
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
			says: 'A high TSH together with a low free T4 is often seen when the thyroid is underactive. Worth discussing with your doctor.',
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
			says: 'TSH is a little high while free T4 is normal. This is common and often settles. Guidelines suggest repeating TSH, free T4 and anti-TPO after 2-3 months before deciding anything.',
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
			says: 'TSH is 10 or higher while free T4 is still normal. UK guidance is to repeat the test after about 3 months; if TSH is still 10 or higher, treatment is usually discussed, especially under about 65-70. Worth raising with your doctor.',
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
			says: "A raised TSH with thyroid antibodies (anti-TPO) is often seen when the immune system is slowly affecting the thyroid (Hashimoto's). It makes a move to an underactive thyroid more likely over the years. Worth discussing with your doctor, especially if planning a pregnancy.",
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
			says: 'A low TSH with a high free T4 or free T3 is often seen when the thyroid is overactive. Worth contacting your doctor soon rather than waiting for a routine visit, particularly with a racing heart, weight loss or tremor.',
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
			says: 'TSH is fully suppressed (below 0.1) while thyroid hormones are normal. When this lasts, it is linked to a higher chance of an irregular heartbeat and bone thinning, especially after 65. Guidance is to repeat the test after about 3 months. Worth asking your doctor.',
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
			says: 'A low free T4 normally makes TSH rise. When TSH stays normal or low the signal may be coming from the pituitary gland rather than the thyroid. This pattern also appears after a serious illness or with some medicines. Worth discussing with your doctor.',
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
			says: 'Free T4 is high but TSH is not low, which is an unusual mix. It is most often a laboratory effect (biotin, interfering antibodies) or taking levothyroxine shortly before the blood test, and only rarely a pituitary cause. Worth asking your doctor whether to repeat it, ideally on a different lab method.',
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
			says: 'Too much thyroid hormone speeds up bone turnover, and in some people with an overactive thyroid (about 1 in 5 in published case series) calcium rises a little. This is the main recognised link between thyroid results and calcium. If calcium stays high once the thyroid has settled, doctors usually check parathyroid hormone (PTH). Worth raising with your doctor.',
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
			says: 'You take levothyroxine together with calcium, iron or a stomach-acid medicine (PPI). These are known to reduce how much levothyroxine is absorbed, which can push TSH up. Taking levothyroxine several hours apart from calcium and iron (labels say at least 2 to 4 hours) often helps. Worth asking your doctor or pharmacist before changing anything.',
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
			says: 'TSH is fully suppressed while you take levothyroxine, which can mean the dose is more than your body needs right now. Over time this is linked to bone thinning and an irregular heartbeat, especially after 65. Worth asking your doctor whether the dose is still right.',
			unless:
				'TSH deliberately kept low after thyroid cancer treatment (your specialist will have said so); biotin.',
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
			says: 'Calcium is low. If you take levothyroxine because of thyroid surgery, the small parathyroid glands next to the thyroid, which control calcium, can sometimes be affected. Worth mentioning to your doctor, particularly with tingling or cramps.',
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
			says: 'You take an antithyroid medicine (such as thiamazole/Thyrozol or carbimazole) and your neutrophils, the white cells that fight infection, are low. This is a known rare side effect that needs prompt medical advice, and urgent care if you have a fever or sore throat.',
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
			says: 'You take amiodarone, which contains a lot of iodine and is well known to make the thyroid either underactive or overactive. Your TSH is out of range. Worth raising with the doctor who prescribes it.',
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
			says: 'You take lithium, which commonly slows the thyroid. Your TSH is high. Worth raising at your next lithium review; it is usually manageable without stopping lithium.',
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
			says: 'You take lithium, which can make the parathyroid glands overactive and raise calcium. Your calcium is high. Worth raising at your next lithium review (a PTH test is the usual next step).',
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
			says: 'You take biotin (common in hair, skin and nail supplements). On many lab machines biotin makes TSH read falsely low and free T4/T3 falsely high. Worth repeating the test after stopping biotin for at least 2 days (longer for high doses), and telling the lab or doctor.',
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
			says: 'You take an oestrogen-containing pill (contraceptive or HRT). Oestrogen raises the protein that carries cortisol in the blood, so total cortisol often reads high without the body actually making too much. Worth mentioning when the result is discussed.',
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
			says: 'Calcium (adjusted for albumin) is clearly high. At this level doctors want to see the result soon, and urgently with thirst, confusion, vomiting or constipation.',
			unless:
				'Sample taken with a prolonged tourniquet or not fasting can raise calcium slightly; confirm with a repeat.',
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
			says: 'Calcium (adjusted for albumin) is 2.6 or higher. UK guidance is to repeat the test; if it is this high on two occasions, a parathyroid hormone (PTH) test is the usual next step. Worth raising with your doctor.',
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
			says: 'High calcium together with low phosphate is the pattern often seen when the parathyroid glands make too much hormone. A PTH test usually sorts this out. Worth discussing with your doctor.',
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
			says: "You take a thiazide-type water tablet (e.g. hydrochlorothiazide, indapamide), which reduces calcium loss in urine and can raise blood calcium. It can also unmask an overactive parathyroid. Worth raising with your doctor; don't stop it on your own.",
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
			says: 'You take vitamin D (or calcifediol/calcitriol) and your calcium or vitamin D level is high. Too much vitamin D is a known cause of high calcium, especially with weekly or monthly high-dose products. Worth checking the dose with your doctor or pharmacist.',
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
			says: 'Calcium and magnesium are both low. A lack of magnesium stops the parathyroid glands from working properly, so calcium often only recovers once magnesium is corrected. Worth raising with your doctor.',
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
			says: 'Potassium and magnesium are both low. Low magnesium makes the kidneys lose potassium, so potassium is hard to correct until magnesium is. Water tablets and long-term stomach-acid medicines are common causes. Worth raising with your doctor.',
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
			says: 'Low calcium with high phosphate is often seen when the parathyroid glands make too little hormone (for example after neck surgery), or with reduced kidney function. Worth discussing with your doctor.',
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
			says: 'Vitamin D is very low and alkaline phosphatase is raised while the liver marker GGT is normal, which points to bone as the source. Together this is often seen when bones are short of vitamin D (softening of bone). Worth discussing with your doctor.',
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
			says: 'Vitamin D is very low and calcium is low. Vitamin D is needed to absorb calcium, so these often go together. Worth discussing with your doctor before starting high-dose supplements.',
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
			says: 'Alkaline phosphatase is raised but the liver markers GGT and ALT are normal, so the ALP is more likely coming from bone (growth, a healing fracture, low vitamin D, or other bone conditions) than from the liver. Worth mentioning to your doctor.',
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
			says: 'You take a proton pump inhibitor (e.g. omeprazole, pantoprazole). Long-term use, usually over a year, is a known cause of low magnesium, which can also lower calcium and potassium. Worth asking your doctor whether you still need it or need magnesium checked.',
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
			says: 'You receive a bone-strengthening injection or infusion (denosumab/Prolia or zoledronic acid) and your calcium is low. These medicines are known to lower calcium, especially with low vitamin D or reduced kidney function. Worth raising with your doctor before the next dose.',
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
			says: 'Haemoglobin and ferritin (iron stores) are both low, a combination often seen with iron deficiency. In men and in women after the menopause, doctors normally look for the reason, often in the gut. Worth discussing with your doctor.',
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
			says: 'Iron stores (ferritin) are low but haemoglobin is still normal. This is common, especially with periods, pregnancy or a plant-based diet, and can cause tiredness. Worth mentioning to your doctor.',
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
			says: 'CRP shows inflammation, which pushes ferritin up. With inflammation, a ferritin below about 70 can still mean low iron stores. Worth mentioning if tiredness or anaemia is being looked into.',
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
			says: 'Low haemoglobin with raised CRP, normal or high ferritin and low transferrin saturation is the pattern often seen when long-standing inflammation or infection locks iron away (anaemia of inflammation). Worth discussing with your doctor.',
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
			says: 'Transferrin saturation and ferritin are both high. Together this is the pattern used to look for iron overload, including the inherited condition haemochromatosis. Worth discussing with your doctor; a repeat fasting test and a gene test are usual next steps.',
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
			says: 'Ferritin is above 1000 without a raised CRP. Levels this high deserve a look at the liver and at iron overload. Worth contacting your doctor.',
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
			says: 'Ferritin is high, transferrin saturation is normal, and liver enzymes or triglycerides are raised. This mix is most often linked to fatty liver, alcohol or insulin resistance rather than iron overload. Worth discussing with your doctor.',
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
			says: 'Vitamin B12 is low and the blood count shows large red cells or anaemia. Together this is often seen with B12 deficiency, which is worth treating early to protect the nerves. Worth discussing with your doctor.',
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
			says: 'Folate is low and the blood count shows large red cells or anaemia, a combination often seen with folate deficiency. B12 is usually checked too before treatment. Worth discussing with your doctor.',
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
			says: 'You take metformin or a stomach-acid medicine (PPI); both are known to lower vitamin B12 over time. Your B12 is low or borderline. Worth asking your doctor whether a follow-up test (active B12 or MMA) or a supplement makes sense.',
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
			says: 'Red cells are larger than usual and GGT is raised while B12/folate are not low. This combination is often seen with regular alcohol intake or liver conditions, and with some medicines (e.g. methotrexate). Worth discussing with your doctor.',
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
			says: 'Red cells are small even though iron stores are normal, and there are many of them. This pattern is often seen with thalassaemia trait, a common inherited and usually harmless trait that matters for family planning. Worth asking your doctor about a haemoglobin test (electrophoresis).',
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
			says: 'Haematocrit and haemoglobin are both high. If this persists, doctors look for a reason (smoking, sleep apnoea, testosterone, dehydration, or a bone-marrow cause). Worth raising with your doctor.',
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
			says: 'You use testosterone, which is well known to raise the red-cell count. Above 54% guidelines advise pausing or adjusting treatment because thick blood raises clot risk. Worth contacting your prescriber soon.',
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
			says: "Haemoglobin, white cells and platelets are all low at the same time. This needs a doctor's review soon to find out why.",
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
			says: 'Haemoglobin is low and kidney function is reduced. Kidneys make the hormone that drives red-cell production, so anaemia becomes more common as kidney function falls. Iron is usually checked as well. Worth discussing with your doctor.',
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
			says: "White cells and CRP are both clearly raised. This combination is often seen with an active bacterial infection or strong inflammation. If you feel unwell and haven't been seen, contact your doctor.",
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
			says: 'Platelets are above 450 with no sign of inflammation or low iron, the two common reasons. If this persists, doctors usually look further. Worth raising with your doctor.',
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
			says: 'Blood globulin (the antibody-protein fraction) is high together with anaemia, high calcium or reduced kidney function. Doctors usually check blood proteins (protein electrophoresis) when this mix appears. Worth discussing with your doctor.',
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
			says: 'Potassium is high enough that doctors want to know quickly, because it can affect heart rhythm. Contact a doctor soon. Often it is a sample problem (delay or haemolysis), and a fast repeat test settles it.',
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
			says: 'You take a medicine that keeps potassium in the body (ACE inhibitor, ARB, sacubitril/valsartan, spironolactone or eplerenone). Potassium is mildly high, a known effect that usually leads to a dose or diet review. Worth raising with your doctor.',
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
			says: 'Potassium is high and kidney function is considerably reduced. Kidneys remove potassium, so these often go together. Worth discussing with your doctor or kidney team.',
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
			says: 'You take a water tablet (thiazide or loop diuretic), which is well known to lower potassium. Your potassium is low. Worth raising with your doctor.',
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
			says: 'You take a medicine known to lower sodium (thiazide water tablets, SSRI/SNRI antidepressants, carbamazepine or oxcarbazepine). Your sodium is clearly low. Worth contacting your doctor, sooner if you feel confused, unsteady or nauseous.',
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
			says: 'Sodium is very low. Doctors want to know about this soon, and urgently with confusion, vomiting, drowsiness or a fall.',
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
			says: 'Low cortisol together with low sodium and high potassium is the pattern often seen when the adrenal glands are not making enough hormone. Contact a doctor soon, urgently if you feel faint, are vomiting or have belly pain.',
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
			says: "You take a steroid medicine (e.g. prednisone, methylprednisolone, dexamethasone, or high-dose inhaled steroids). These can switch off the body's own cortisol, so a low result is expected. It also means the steroid should not be stopped suddenly without medical advice. Worth mentioning at your next review.",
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
			says: 'Urea is raised out of proportion to creatinine. This is often seen with not drinking enough, a high-protein diet, steroid medicines or, less often, bleeding in the upper gut (black stools). Worth mentioning to your doctor.',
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
			says: 'You take a water tablet (thiazide or loop diuretic), which is known to raise uric acid; a high uric acid can lead to gout. Worth mentioning to your doctor, especially if you have had painful swollen joints.',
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
			says: "You take metformin and your kidney function (eGFR) is below 30. Metformin labels say it should not be used at this level, and the dose is reviewed between 30 and 45. Contact your doctor; don't stop diabetes medicines on your own.",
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
			says: 'You take an anti-inflammatory painkiller (ibuprofen, diclofenac, naproxen and similar) together with an ACE inhibitor or ARB. This combination, especially with a water tablet, is known to strain the kidneys and raise potassium, and your creatinine or potassium is high. Worth asking your doctor or pharmacist about a different painkiller.',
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
			says: "NT-proBNP, a marker released when the heart is under strain, is raised while kidney function is normal (so the kidneys don't explain it). Depending on symptoms, doctors often arrange a heart scan (echocardiogram); UK guidance does so within 6 weeks when the level is 400-2000 ng/L. Worth discussing with your doctor.",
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
			says: 'NT-proBNP is very high. UK guidance asks for a specialist assessment within 2 weeks at this level. Contact your doctor soon, and urgently with breathlessness or swollen legs.',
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
			says: 'ALT is more than three times the upper limit and the pattern points to the liver cells themselves (for example viruses, fatty liver, alcohol or medicines). Worth contacting your doctor.',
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
			says: 'Liver enzymes are very high. Doctors want to see this soon, and urgently with yellow skin or eyes, confusion or bleeding.',
			unless: 'Very hard exercise or muscle injury raises AST (check CK).',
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
			says: 'ALP and GGT are raised together and the pattern points to the bile ducts (bile flow) rather than the liver cells. Doctors usually arrange an ultrasound. Worth discussing with your doctor.',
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
			says: 'AST is raised and more than twice ALT. This ratio is often seen with alcohol-related liver injury, and also with muscle injury. Worth discussing with your doctor.',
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
			says: 'The FIB-4 score, calculated from AST, ALT, platelets and age, is in the range where scarring of the liver is more likely. Guidelines suggest a liver stiffness scan or specialist review. Worth discussing with your doctor.',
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
			says: "The FIB-4 liver score is in a grey zone that can't rule liver scarring in or out. Guidelines suggest a second test (liver stiffness scan or ELF blood test), particularly with diabetes, overweight or regular alcohol. Worth mentioning to your doctor.",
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
			says: 'Only GGT is raised. On its own this is most often linked to alcohol, being overweight or fatty liver, or medicines such as some epilepsy drugs. Worth mentioning to your doctor.',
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
			says: "Bilirubin is mildly raised, almost all of it the 'unconjugated' kind, while liver enzymes and haemoglobin are normal. This pattern is very often due to Gilbert's syndrome, a common harmless inherited trait that shows up more when fasting or ill. Worth mentioning to your doctor once so it is on record.",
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
			says: "Bilirubin is raised and most of it is the 'conjugated' kind, which points to the liver or bile ducts. Worth contacting your doctor, sooner with yellow eyes, dark urine or pale stools.",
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
			says: 'Low haemoglobin with raised unconjugated bilirubin and high LDH is the pattern often seen when red cells break down faster than normal (haemolysis). Doctors usually add reticulocyte and haptoglobin tests. Worth discussing with your doctor soon.',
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
			says: 'Albumin is low, clotting time (INR) is prolonged and bilirubin is raised. These all depend on the liver, so together they can mean the liver is struggling. Contact a doctor soon.',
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
			says: "AST (and sometimes ALT) is raised while CK, a muscle enzyme, is very high. These 'liver' enzymes also come from muscle, so hard exercise or a muscle injury is the likelier source. Worth mentioning if the liver results are being discussed.",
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
			says: "You take a statin and CK, a muscle enzyme, is more than four times the upper limit. Statins occasionally affect muscles. Worth contacting your doctor, especially with muscle pain or weakness; don't stop the statin without advice.",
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
			says: 'You take a statin and CK is more than ten times the upper limit. Contact your doctor soon, urgently with muscle pain, weakness or dark urine.',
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
			says: 'You take a statin and ALT is more than three times the upper limit. Statin labels advise a review at this level, although statins are rarely the only cause. Worth raising with your doctor.',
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
			says: 'You take methotrexate and a result is outside the limits used for methotrexate monitoring (liver enzymes, white cells or platelets). Guidelines say to contact the prescriber before the next dose.',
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
			says: 'ALT is raised together with high triglycerides, low HDL or higher blood sugar. This combination is often seen with fatty liver linked to metabolism (MASLD). Worth discussing with your doctor, who may calculate a liver scarring score.',
			sources: ['EASL-EASD-EASO Clinical Practice Guidelines on MASLD. J Hepatol 2024;81:492-542']
		},
		{
			id: 'pancreas_enzymes_high',
			title: 'Lipase or amylase more than 3 times the limit',
			severity: 'prompt',
			optionalInputs: ['lipase', 'amylase', 'triglycerides'],
			when: 'lipase > 3 * lipase.high OR amylase > 3 * amylase.high',
			windowDays: 0,
			says: 'Pancreas enzymes are more than three times the upper limit. With upper belly pain this needs urgent care; without pain, contact your doctor soon.',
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
			says: 'Fasting glucose and HbA1c from the same blood draw are both above the levels guidelines use for diabetes. Worth booking a visit with your doctor soon to talk it through.',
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
			says: 'Fasting glucose and HbA1c are both raised but below the diabetes range, a picture often called prediabetes. At this stage lifestyle changes work well. Worth discussing with your doctor.',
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
			says: 'HbA1c and glucose point in different directions. HbA1c depends on how long red cells live, so anaemia, low iron, recent blood loss, kidney disease, pregnancy or haemoglobin variants can make it misleading. Worth asking your doctor which to trust.',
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
			says: 'You take a steroid medicine (e.g. prednisone, dexamethasone), which commonly raises blood sugar. Your glucose or HbA1c is high. Worth contacting your doctor, sooner if very thirsty or passing a lot of urine.',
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
			says: 'You use insulin or a sulfonylurea (e.g. gliclazide, glimepiride) and glucose was below 3.0. Glucose this low counts as significant hypoglycaemia. Contact your diabetes team soon about your doses.',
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
			says: "High triglycerides, low HDL and raised fasting glucose are three of the five features of 'metabolic syndrome' (waist size and blood pressure are the others). Together they raise heart and diabetes risk. Worth discussing with your doctor.",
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
			says: 'Triglycerides are extremely high, which raises the risk of pancreatitis. UK guidance asks for urgent specialist referral at this level (unless due to alcohol or uncontrolled diabetes). Contact your doctor soon.',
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
			says: 'Triglycerides are above 10, the level linked to a higher risk of pancreatitis. UK guidance is to repeat a fasting test after 5 days to 2 weeks. Worth contacting your doctor.',
			unless: 'Not fasting (still worth repeating fasting).',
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
			says: 'LDL, non-HDL or total cholesterol is high enough that guidelines suggest a specialist look and thinking about inherited high cholesterol (familial hypercholesterolaemia), especially if relatives had heart problems young. Worth discussing with your doctor; family members may also benefit from testing.',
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
			says: 'LDL cholesterol and TSH are both raised. An underactive thyroid is a well-known cause of higher cholesterol, and guidelines advise checking it before or alongside cholesterol treatment. Worth discussing together with your doctor.',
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
			says: 'You take warfarin (or acenocoumarol/phenprocoumon) and INR is above 5, which raises bleeding risk. Contact your anticoagulation clinic or doctor today about your dose, and seek urgent care if you are bleeding.',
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
			says: 'Clotting time (INR) is prolonged and you have no anticoagulant recorded. This can come from the liver, low vitamin K (diet, antibiotics, poor absorption) or a sample issue. Worth contacting your doctor.',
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
			says: 'You take finasteride or dutasteride, which roughly halve PSA after 6 months. Doubled for comparison, your PSA is above the usual range for your age. Worth discussing with your doctor.',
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
			says: 'You use testosterone, and PSA is above 4. Guidelines for men on testosterone suggest a urology opinion at this level. Worth contacting your prescriber.',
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
			says: 'Calcium (adjusted for albumin) is very low. At this level doctors want to know soon, and urgently with tingling around the mouth or in the fingers, muscle cramps or spasms.',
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
					how: 'Lowers TSH (intended); TSH < 0.1 suggests over-replacement, high TSH under-replacement or poor absorption. Check 6-8 weeks after a dose change.'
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
					how: 'Rare agranulocytosis (usually first 3 months). Neutrophils < 1.0 needs prompt review; fever or sore throat needs urgent review.'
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
					how: 'Causes hypothyroidism or thyrotoxicosis (iodine load, destructive thyroiditis). Monitor TSH before starting and every 6 months, and for up to a year after stopping.'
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
					how: 'Long-term use can reduce kidney function; monitor every 6 months.'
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
					how: 'Commonly lowers B12; risk rises with dose and duration. Consider periodic B12, and test it with anaemia or neuropathy.'
				},
				{
					analyte: 'egfr',
					how: 'No direct effect, but contraindicated at eGFR < 30 and dose reviewed at 30-45.'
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
					how: 'Muscle symptoms with or without CK rise. CK > 4x ULN needs review, > 10x ULN prompt review (myopathy). SmPCs: stop if > 5x ULN.'
				},
				{
					analyte: 'alt',
					how: 'Mild transaminase rise common; persistent > 3x ULN warrants dose review.'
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
					how: 'Muscle symptoms with or without CK rise. CK > 4x ULN needs review, > 10x ULN prompt review (myopathy). SmPCs: stop if > 5x ULN.'
				},
				{
					analyte: 'alt',
					how: 'Mild transaminase rise common; persistent > 3x ULN warrants dose review.'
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
					how: 'Muscle symptoms with or without CK rise. CK > 4x ULN needs review, > 10x ULN prompt review (myopathy). SmPCs: stop if > 5x ULN.'
				},
				{
					analyte: 'alt',
					how: 'Mild transaminase rise common; persistent > 3x ULN warrants dose review.'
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
					how: 'Muscle symptoms with or without CK rise. CK > 4x ULN needs review, > 10x ULN prompt review (myopathy). SmPCs: stop if > 5x ULN.'
				},
				{
					analyte: 'alt',
					how: 'Mild transaminase rise common; persistent > 3x ULN warrants dose review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises potassium. Check 2-4 weeks after starting or increasing the dose. 5.5-5.9 review, >= 6.0 usually stop or reduce.'
				},
				{
					analyte: 'creatinine',
					how: 'Expected small creatinine rise (eGFR dip) after starting. A rise > 30% within 4 weeks needs review.'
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
					how: 'Raises haematocrit (erythrocytosis). > 54% pause or adjust.'
				},
				{
					analyte: 'hgb',
					how: 'Raises haemoglobin.'
				},
				{
					analyte: 'psa',
					how: 'PSA may rise. > 1.4 ug/L rise in the first year, or PSA > 4, needs urology referral.'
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
					how: 'Lowers PSA by about 50% after 6 months (also the 1 mg hair-loss dose). Double the value for comparison; any confirmed rise from the lowest value needs evaluation.'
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
					how: 'Lowers PSA by about 50% after 6 months (also the 1 mg hair-loss dose). Double the value for comparison; any confirmed rise from the lowest value needs evaluation.'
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
					how: 'Prolongs INR (intended; usual target 2-3). INR > 5 needs same-day advice.'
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
					how: 'Transaminase rise; > 100 U/L withhold and discuss.'
				},
				{
					analyte: 'neut_abs',
					how: 'Bone-marrow suppression; neutrophils < 1.6 withhold and discuss.'
				},
				{
					analyte: 'plt',
					how: 'Platelets < 140 withhold and discuss.'
				},
				{
					analyte: 'mcv',
					how: 'MCV rises (folate antagonism); > 105 review.'
				},
				{
					analyte: 'creatinine',
					how: 'Rise > 30% over 12 months needs review (methotrexate is cleared by the kidneys).'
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
					how: "Raises cortisol-binding globulin, so total cortisol reads high. Stop 6 weeks before Cushing's testing if clinically possible."
				},
				{
					analyte: 'tsh',
					how: 'Raises thyroxine-binding globulin. In people on levothyroxine the dose need often rises, so TSH climbs; recheck TSH ~6-8 weeks after starting oral oestrogen.'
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
					how: 'Excess raises calcium. Weekly/monthly high-dose products and calcifediol carry the highest risk; calcitriol/alfacalcidol need calcium monitoring.'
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
					how: 'Excess raises calcium. Weekly/monthly high-dose products and calcifediol carry the highest risk; calcitriol/alfacalcidol need calcium monitoring.'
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
					how: 'Excess raises calcium. Weekly/monthly high-dose products and calcifediol carry the highest risk; calcitriol/alfacalcidol need calcium monitoring.'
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
					how: 'Excess raises calcium. Weekly/monthly high-dose products and calcifediol carry the highest risk; calcitriol/alfacalcidol need calcium monitoring.'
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
					how: 'Hypocalcaemia, highest risk with CKD and low vitamin D. Correct before each dose.'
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
					how: 'Can raise creatinine; dose by kidney function.'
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
					how: "Reduce kidney blood flow, especially with ACEi/ARB plus a diuretic ('triple whammy') or dehydration."
				},
				{
					analyte: 'potassium',
					how: 'Raise potassium.'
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
					how: "Reduce kidney blood flow, especially with ACEi/ARB plus a diuretic ('triple whammy') or dehydration."
				},
				{
					analyte: 'potassium',
					how: 'Raise potassium.'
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
					how: "Reduce kidney blood flow, especially with ACEi/ARB plus a diuretic ('triple whammy') or dehydration."
				},
				{
					analyte: 'potassium',
					how: 'Raise potassium.'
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
					how: "Reduce kidney blood flow, especially with ACEi/ARB plus a diuretic ('triple whammy') or dehydration."
				},
				{
					analyte: 'potassium',
					how: 'Raise potassium.'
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
					how: "Reduce kidney blood flow, especially with ACEi/ARB plus a diuretic ('triple whammy') or dehydration."
				},
				{
					analyte: 'potassium',
					how: 'Raise potassium.'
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
					how: 'Expected initial eGFR dip (often 3-5 mL/min, sometimes up to ~30%) in the first weeks. This protects the kidneys and should not by itself be flagged as decline.'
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
					how: 'Expected initial eGFR dip (often 3-5 mL/min, sometimes up to ~30%) in the first weeks. This protects the kidneys and should not by itself be flagged as decline.'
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
			says: 'Kidney function (eGFR) has been falling by more than 5 points a year, which kidney guidelines call rapid decline. Worth discussing with your doctor.',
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
			says: 'Kidney function (eGFR) has fallen by a quarter or more within a year. Guidelines treat a sustained fall this size as a real change rather than normal day-to-day variation, so it is usually re-checked. Worth discussing with your doctor.',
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
			says: "Creatinine rose by more than 30% within 4 weeks of starting or increasing an ACE inhibitor or ARB. A small rise is expected and fine, but above 30% guidelines advise the prescriber to review. Contact your doctor; don't stop it yourself.",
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
			says: 'Creatinine has risen by more than 30% within a year while you take methotrexate, which the kidneys clear. Monitoring guidelines advise discussing this with your prescriber.',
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
			says: "HbA1c has moved from the normal range into the 'prediabetes' range. This is the stage where lifestyle changes help most. Worth mentioning to your doctor.",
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
			says: 'Ferritin (iron stores) has fallen by half or more over several months. A steady fall usually has a reason (diet, periods, blood loss, poor absorption) worth looking into with your doctor, even while it is still in range.',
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
			says: 'Haemoglobin has dropped by about 15% or more since the previous test, within 3 months. A fall this size is worth checking with your doctor.',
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
			says: 'You take a blood thinner and haemoglobin has dropped by about 15% or more since the previous test, within 3 months, which can be a sign of hidden bleeding. Contact your doctor soon, urgently with black stools, vomiting blood or feeling faint.',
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
			says: 'PSA has been rising by more than 0.75 a year over several tests. PSA rises naturally with age and prostate size and after cycling or infection, and guidelines put limited weight on speed alone, but it is worth mentioning at your next visit.',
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
			says: 'You take finasteride or dutasteride, which keep PSA low, and PSA has gone up on two tests in a row. The labels advise checking any confirmed rise from the lowest value on treatment. Worth discussing with your doctor.',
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
			says: 'B12 has been drifting down while you take metformin, a known effect. Worth asking your doctor whether to check further or supplement.',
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
			says: 'Kidney function (eGFR) has stayed below 60 for more than 3 months, the time point kidney guidelines use for long-term kidney disease. A urine albumin test usually comes next. Worth discussing with your doctor.',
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
			says: 'HbA1c has been in the diabetes range on two separate tests. Guidelines look for two results like this, or two different tests that agree, before drawing a conclusion. Worth booking a visit with your doctor.',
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
			says: "Glucose has been 7.0 or more on two separate days. If both were fasting samples, that is in the diabetes range by the guidelines' measure; a sample after eating reads higher. Worth booking a visit with your doctor.",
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
			says: 'PSA has risen by more than 1.4 since before testosterone treatment started, within its first year. Endocrine guidelines suggest a urology opinion at this point. Worth contacting your prescriber.',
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
			says: 'Calcium (adjusted for albumin) has been 2.6 or more on two separate tests. UK guidance recommends a parathyroid hormone (PTH) test at this point. Worth raising with your doctor.',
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
			says: 'TSH has been 10 or more on tests at least 3 months apart. UK guidance suggests discussing levothyroxine treatment at this point. Worth booking a visit.',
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
			says: 'Eosinophils (white cells involved in allergy and parasites) have been clearly raised on two tests a month or more apart. Doctors usually look for a cause at this level. Worth raising with your doctor.',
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
			says: 'Lymphocytes have stayed above 5 for three months or more. After an infection they usually settle, so a persistent rise is worth asking your doctor about (a blood film is the usual next step).',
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
			says: 'ALT has stayed above range for more than 6 months. Liver guidelines recommend looking for a cause (fatty liver, alcohol, viruses, medicines, iron) whatever the level. Worth discussing with your doctor.',
			sources: [
				'Newsome PN et al. Guidelines on the management of abnormal liver blood tests (BSG). Gut 2018;67:6-19'
			]
		}
	],
	outside: [],
	variation: {},
	pairs: []
};
