// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Typical reference ranges for every test in the catalogue, by sex and age,
 * from birth to old age, in each test's canonical unit.
 *
 * Only ever the fallback: a range printed on a report is that lab's, for its
 * method, and always wins. These are what a value is held against when the
 * paper printed none, and the screens label them "typical" wherever they show.
 *
 * Sources, in order of preference: large harmonised and population studies
 * (CALIPER for children, NORIP, Pathology Harmony, AACB), the intervals major
 * laboratories and manufacturers publish (Roche, Labor Berlin, Czech and German
 * labs, Mayo, ARUP), and guidelines for the tests read against a decision
 * limit rather than a population (ESC/EAS lipids, ADA/WHO glucose and HbA1c,
 * KDIGO eGFR, ESC NT-proBNP, WHO ferritin, IOM/EFSA vitamin D). Each test
 * names its sources.
 *
 * `kind` says which a range is: `population` — the central 95 % of healthy
 * people; `decision` — a clinical cut-off or target, which healthy people can
 * sit either side of; `mixed` — one for some ages, the other for the rest, as
 * the note says. Bands are `ageFrom` inclusive, `ageTo` exclusive, in years.
 * Pregnancy, time of day, fasting and menstrual phase change several of these;
 * the notes say where, and the app does not model them.
 */
import type { RangeRule } from './catalogue';

export type RangeKind = 'population' | 'decision' | 'mixed';

export interface Reference {
	kind: RangeKind;
	ranges: readonly RangeRule[];
	note: string;
	sources: readonly string[];
}

export const REFERENCE: Record<string, Reference> = {
	wbc: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.005,
				low: 9.0,
				high: 34
			},
			{
				ageFrom: 0.005,
				ageTo: 0.019,
				low: 5,
				high: 21
			},
			{
				ageFrom: 0.019,
				ageTo: 0.038,
				low: 5,
				high: 20
			},
			{
				ageFrom: 0.038,
				ageTo: 0.5,
				low: 5,
				high: 19.5
			},
			{
				ageFrom: 0.5,
				ageTo: 2,
				low: 6,
				high: 17.5
			},
			{
				ageFrom: 2,
				ageTo: 4,
				low: 5.5,
				high: 17
			},
			{
				ageFrom: 4,
				ageTo: 6,
				low: 5,
				high: 15.5
			},
			{
				ageFrom: 6,
				ageTo: 8,
				low: 4.5,
				high: 14.5
			},
			{
				ageFrom: 8,
				ageTo: 15,
				low: 4.5,
				high: 13.5
			},
			{
				ageFrom: 15,
				low: 4.0,
				high: 11.0
			}
		],
		note: "Children's bands are the Czech Haematology Society (ČHS) tables as Synlab CZ prints them; for the first two days the wider of two printed tables is used. Counts are highest just after birth. The adult band 4.0–11.0 is the UK Pathology Harmony interval, chosen as the wider European one; Czech labs print the ČHS adult interval 4.0–10.0, so a Czech report may flag 10–11 as high. The adult band could not be checked against the primary UK source. Infection, stress, exercise, smoking, steroids and pregnancy raise the count. Some healthy people of African ancestry run lower (benign ethnic neutropenia).",
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			'https://www.labweb.cz/labmet/ctl/inf02380.htm',
			'UK Pathology Harmony Phase II adult FBC ranges (Hb, WBC, platelets), as cited by NHS trusts, e.g. https://mft.nhs.uk/the-trust/other-departments/laboratory-medicine/haematology/reference-ranges/',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABQ.htm'
		]
	},
	rbc: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.008,
				low: 4.0,
				high: 6.6
			},
			{
				ageFrom: 0.008,
				ageTo: 0.038,
				low: 3.9,
				high: 6.3
			},
			{
				ageFrom: 0.038,
				ageTo: 0.083,
				low: 3.6,
				high: 6.2
			},
			{
				ageFrom: 0.083,
				ageTo: 0.167,
				low: 3.0,
				high: 5.0
			},
			{
				ageFrom: 0.167,
				ageTo: 0.25,
				low: 2.7,
				high: 4.9
			},
			{
				ageFrom: 0.25,
				ageTo: 0.5,
				low: 3.1,
				high: 4.5
			},
			{
				ageFrom: 0.5,
				ageTo: 2,
				low: 3.7,
				high: 5.3
			},
			{
				ageFrom: 2,
				ageTo: 6,
				low: 3.9,
				high: 5.3
			},
			{
				ageFrom: 6,
				ageTo: 12,
				low: 4.0,
				high: 5.2
			},
			{
				sex: 'female',
				ageFrom: 12,
				ageTo: 15,
				low: 4.1,
				high: 5.1
			},
			{
				sex: 'male',
				ageFrom: 12,
				ageTo: 15,
				low: 4.5,
				high: 5.3
			},
			{
				sex: 'female',
				ageFrom: 15,
				low: 3.8,
				high: 5.2
			},
			{
				sex: 'male',
				ageFrom: 15,
				low: 4.0,
				high: 5.8
			}
		],
		note: 'All bands are the Czech Haematology Society (ČHS) tables as Synlab CZ prints them. Values are high at birth and lowest at 2–3 months, a normal low point in infancy. The ranges split by sex from 12 years, and the adult band starts at 15. Pregnancy lowers the count because the blood is diluted.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			'https://www.labweb.cz/labmet/lin/inf01675.htm',
			"Nathan & Oski's Hematology of Infancy and Childhood / Harriet Lane Handbook paediatric CBC tables (the ČHS paediatric red-cell table reproduces these)",
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABQ.htm'
		]
	},
	hgb: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.008,
				low: 145,
				high: 225
			},
			{
				ageFrom: 0.008,
				ageTo: 0.038,
				low: 135,
				high: 215
			},
			{
				ageFrom: 0.038,
				ageTo: 0.083,
				low: 125,
				high: 205
			},
			{
				ageFrom: 0.083,
				ageTo: 0.167,
				low: 100,
				high: 180
			},
			{
				ageFrom: 0.167,
				ageTo: 0.25,
				low: 90,
				high: 140
			},
			{
				ageFrom: 0.25,
				ageTo: 0.5,
				low: 95,
				high: 135
			},
			{
				ageFrom: 0.5,
				ageTo: 2,
				low: 105,
				high: 135
			},
			{
				ageFrom: 2,
				ageTo: 6,
				low: 115,
				high: 135
			},
			{
				ageFrom: 6,
				ageTo: 12,
				low: 115,
				high: 155
			},
			{
				sex: 'female',
				ageFrom: 12,
				ageTo: 15,
				low: 120,
				high: 160
			},
			{
				sex: 'male',
				ageFrom: 12,
				ageTo: 15,
				low: 130,
				high: 160
			},
			{
				sex: 'female',
				ageFrom: 15,
				low: 120,
				high: 160
			},
			{
				sex: 'male',
				ageFrom: 15,
				low: 130,
				high: 175
			}
		],
		note: "Children's bands are the Czech Haematology Society (ČHS) tables as Synlab CZ prints them: Hb is high at birth and falls to a natural low at 2–3 months (lower still in preterm babies). For adults the lower limit is the WHO 2024 anaemia cut-off (women 120, men 130; 110 in pregnancy) and the upper limit is ČHS (women 160, men 175). Czech labs print ČHS men 135–175, so a Czech report may flag a man at 130–134 whom WHO would not call anaemic. Heel-prick samples read higher than venous ones. Altitude and smoking raise Hb, and older men run about 5 g/L lower.",
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'https://iris.who.int/handle/10665/376196',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			'https://ceskalaboratorni.cz/laboratorni-prirucka/hemoglobin',
			"Nathan & Oski's Hematology of Infancy and Childhood / Harriet Lane Handbook paediatric CBC tables (the ČHS paediatric red-cell table reproduces these)",
			'UK Pathology Harmony Phase II adult FBC ranges (Hb, WBC, platelets), as cited by NHS trusts, e.g. https://mft.nhs.uk/the-trust/other-departments/laboratory-medicine/haematology/reference-ranges/',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABQ.htm',
			'CALIPER Hematology Reference Standards (I), Tahmasebi et al., Am J Clin Pathol 2020;154:330-341, https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/'
		]
	},
	hct: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.008,
				low: 45,
				high: 67
			},
			{
				ageFrom: 0.008,
				ageTo: 0.038,
				low: 42,
				high: 66
			},
			{
				ageFrom: 0.038,
				ageTo: 0.083,
				low: 39,
				high: 63
			},
			{
				ageFrom: 0.083,
				ageTo: 0.167,
				low: 31,
				high: 55
			},
			{
				ageFrom: 0.167,
				ageTo: 0.25,
				low: 28,
				high: 42
			},
			{
				ageFrom: 0.25,
				ageTo: 0.5,
				low: 29,
				high: 41
			},
			{
				ageFrom: 0.5,
				ageTo: 2,
				low: 33,
				high: 39
			},
			{
				ageFrom: 2,
				ageTo: 6,
				low: 34,
				high: 40
			},
			{
				ageFrom: 6,
				ageTo: 12,
				low: 35,
				high: 45
			},
			{
				sex: 'female',
				ageFrom: 12,
				ageTo: 15,
				low: 36,
				high: 46
			},
			{
				sex: 'male',
				ageFrom: 12,
				ageTo: 15,
				low: 37,
				high: 49
			},
			{
				sex: 'female',
				ageFrom: 15,
				low: 35,
				high: 47
			},
			{
				sex: 'male',
				ageFrom: 15,
				low: 40,
				high: 50
			}
		],
		note: 'All bands are the Czech Haematology Society (ČHS) tables as Synlab CZ prints them. Czech labs print haematocrit as a fraction (for example 0.45 L/L), which is 45 % here. The age pattern follows haemoglobin: high at birth, lowest in early infancy. UK labs vary, and some let men go up to 52–54 %.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			"Nathan & Oski's Hematology of Infancy and Childhood / Harriet Lane Handbook paediatric CBC tables (the ČHS paediatric red-cell table reproduces these)",
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABQ.htm'
		]
	},
	mcv: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.008,
				low: 95,
				high: 121
			},
			{
				ageFrom: 0.008,
				ageTo: 0.038,
				low: 88,
				high: 126
			},
			{
				ageFrom: 0.038,
				ageTo: 0.083,
				low: 86,
				high: 124
			},
			{
				ageFrom: 0.083,
				ageTo: 0.167,
				low: 85,
				high: 123
			},
			{
				ageFrom: 0.167,
				ageTo: 0.25,
				low: 77,
				high: 115
			},
			{
				ageFrom: 0.25,
				ageTo: 0.5,
				low: 74,
				high: 108
			},
			{
				ageFrom: 0.5,
				ageTo: 2,
				low: 70,
				high: 86
			},
			{
				ageFrom: 2,
				ageTo: 6,
				low: 75,
				high: 87
			},
			{
				ageFrom: 6,
				ageTo: 12,
				low: 77,
				high: 95
			},
			{
				sex: 'female',
				ageFrom: 12,
				ageTo: 15,
				low: 78,
				high: 102
			},
			{
				sex: 'male',
				ageFrom: 12,
				ageTo: 15,
				low: 78,
				high: 98
			},
			{
				ageFrom: 15,
				low: 82,
				high: 98
			}
		],
		note: 'All bands are the Czech Haematology Society (ČHS) tables as Synlab CZ prints them. Newborn red cells are large (up to about 120 fL); MCV then falls to a low of about 70 fL between 6 months and 2 years and rises slowly to adult values, so an adult range would wrongly flag a toddler. The adult band is ČHS 82–98; many UK and international labs use 80–100, so the same value may be flagged on one report and not on another.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			'https://ceskalaboratorni.cz/laboratorni-prirucka/mcv-mean-cell-volume',
			'https://www.nemlib.cz/vysetreni/str-obj-erytr-mcv/',
			"Nathan & Oski's Hematology of Infancy and Childhood / Harriet Lane Handbook paediatric CBC tables (the ČHS paediatric red-cell table reproduces these)",
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABQ.htm',
			'CALIPER Hematology Reference Standards (I), Tahmasebi et al., Am J Clin Pathol 2020;154:330-341, https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/'
		]
	},
	mch: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.008,
				low: 31,
				high: 37
			},
			{
				ageFrom: 0.008,
				ageTo: 0.038,
				low: 28,
				high: 40
			},
			{
				ageFrom: 0.038,
				ageTo: 0.083,
				low: 28,
				high: 40
			},
			{
				ageFrom: 0.083,
				ageTo: 0.167,
				low: 28,
				high: 40
			},
			{
				ageFrom: 0.167,
				ageTo: 0.25,
				low: 26,
				high: 34
			},
			{
				ageFrom: 0.25,
				ageTo: 0.5,
				low: 25,
				high: 35
			},
			{
				ageFrom: 0.5,
				ageTo: 2,
				low: 23,
				high: 31
			},
			{
				ageFrom: 2,
				ageTo: 6,
				low: 24,
				high: 30
			},
			{
				ageFrom: 6,
				ageTo: 12,
				low: 25,
				high: 33
			},
			{
				ageFrom: 12,
				ageTo: 15,
				low: 25,
				high: 35
			},
			{
				ageFrom: 15,
				low: 28,
				high: 34
			}
		],
		note: 'All bands are the Czech Haematology Society (ČHS) tables as Synlab CZ prints them. MCH follows MCV: high at birth and lowest between 6 months and 2 years. The adult band is ČHS 28–34; UK labs commonly use 27–32 or 27–33.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			"Nathan & Oski's Hematology of Infancy and Childhood / Harriet Lane Handbook paediatric CBC tables (the ČHS paediatric red-cell table reproduces these)",
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABQ.htm'
		]
	},
	mchc: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.008,
				low: 290,
				high: 370
			},
			{
				ageFrom: 0.008,
				ageTo: 0.038,
				low: 280,
				high: 380
			},
			{
				ageFrom: 0.038,
				ageTo: 0.083,
				low: 280,
				high: 380
			},
			{
				ageFrom: 0.083,
				ageTo: 0.167,
				low: 290,
				high: 370
			},
			{
				ageFrom: 0.167,
				ageTo: 0.25,
				low: 290,
				high: 370
			},
			{
				ageFrom: 0.25,
				ageTo: 0.5,
				low: 300,
				high: 360
			},
			{
				ageFrom: 0.5,
				ageTo: 2,
				low: 300,
				high: 360
			},
			{
				ageFrom: 2,
				ageTo: 6,
				low: 310,
				high: 370
			},
			{
				ageFrom: 6,
				ageTo: 12,
				low: 310,
				high: 370
			},
			{
				ageFrom: 12,
				ageTo: 15,
				low: 310,
				high: 370
			},
			{
				ageFrom: 15,
				low: 320,
				high: 360
			}
		],
		note: 'All bands are the Czech Haematology Society (ČHS) tables as Synlab CZ prints them. Czech labs report MCHC in kg/L (for example 0.320–0.360), which is ×1000 here; older reports in g/dL need ×10. MCHC changes little with age. A high value is often caused by the sample itself (fatty blood or cold agglutinins) rather than by the red cells.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			"Nathan & Oski's Hematology of Infancy and Childhood / Harriet Lane Handbook paediatric CBC tables (the ČHS paediatric red-cell table reproduces these)",
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABQ.htm'
		]
	},
	rdw: {
		kind: 'population',
		ranges: [
			{
				ageTo: 15,
				low: 11.5,
				high: 14.5
			},
			{
				ageFrom: 15,
				low: 10.0,
				high: 15.2
			}
		],
		note: 'These bands are for RDW-CV: the Czech Haematology Society (ČHS) child and adult intervals as Synlab CZ prints them. RDW-SD, given in fL, is a different measure and is not comparable. Results depend on the analyser. Newborns and young infants often run above 14.5 because fetal and adult red cells are mixed, but ČHS gives one band for all children.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/',
			'ČHS via LabMet: https://www.labweb.cz/labmet/ctl/inf33712.htm',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABQ.htm'
		]
	},
	plt: {
		kind: 'population',
		ranges: [
			{
				ageTo: 15,
				low: 150,
				high: 450
			},
			{
				ageFrom: 15,
				low: 150,
				high: 400
			}
		],
		note: "Children's and adult bands are the Czech Haematology Society (ČHS) intervals as Synlab CZ prints them; ČHS and UK Pathology Harmony agree on the adult 150–400. Babies often run above 450 in the first months, which is usually normal, and healthy term newborns can be slightly below 150. Platelets fall gradually after about 60 and are slightly higher in women, but the bands do not split by age or sex. Clumping in the sample tube can give a falsely low count.",
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/',
			'ČHS via LabMet: https://www.labweb.cz/labmet/ctl/inf02686.htm',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			'UK Pathology Harmony Phase II adult FBC ranges (Hb, WBC, platelets), as cited by NHS trusts, e.g. https://mft.nhs.uk/the-trust/other-departments/laboratory-medicine/haematology/reference-ranges/',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y'
		]
	},
	mpv: {
		kind: 'population',
		ranges: [
			{
				low: 7.8,
				high: 12.8
			}
		],
		note: 'The band 7.8–12.8 for all ages is what Czech labs such as Synlab CZ and ÚVN Praha print. Some Czech Haematology Society (ČHS) tables give a narrower 7.8–11.0, so a healthy result of 11–12.5 may be flagged on some reports. MPV depends strongly on the analyser (Sysmex reads higher than Beckman or Siemens) and rises the longer the sample stands before testing. There is no reliable age or sex split; treat this range as a rough guide.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/',
			'ÚVN Praha haematology reference ranges: https://www.uvn.cz/cs/doc/referencni-mista-ohkt-a-okb/1591-referencni-rozmezi-hematologie/file',
			'ČHS via LabMet: https://www.labweb.cz/labmet/ctl/inf04724.htm'
		]
	},
	neut_pct: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.005,
				low: 51,
				high: 75
			},
			{
				ageFrom: 0.005,
				ageTo: 0.019,
				low: 35,
				high: 59
			},
			{
				ageFrom: 0.019,
				ageTo: 0.038,
				low: 30,
				high: 50
			},
			{
				ageFrom: 0.038,
				ageTo: 0.083,
				low: 25,
				high: 45
			},
			{
				ageFrom: 0.083,
				ageTo: 0.5,
				low: 22,
				high: 45
			},
			{
				ageFrom: 0.5,
				ageTo: 1,
				low: 21,
				high: 42
			},
			{
				ageFrom: 1,
				ageTo: 2,
				low: 21,
				high: 43
			},
			{
				ageFrom: 2,
				ageTo: 4,
				low: 23,
				high: 52
			},
			{
				ageFrom: 4,
				ageTo: 6,
				low: 32,
				high: 61
			},
			{
				ageFrom: 6,
				ageTo: 8,
				low: 41,
				high: 63
			},
			{
				ageFrom: 8,
				ageTo: 10,
				low: 43,
				high: 64
			},
			{
				ageFrom: 10,
				ageTo: 15,
				low: 44,
				high: 67
			},
			{
				ageFrom: 15,
				low: 45,
				high: 70
			}
		],
		note: 'All bands are the Czech Haematology Society (ČHS) tables as Synlab CZ prints them; for the first days the wider of two printed tables is used. Neutrophils dominate at birth, fall below lymphocytes from about 1 week until 4–6 years, then become dominant again, so a lower percentage in a young child is normal. The absolute count is more useful than the percentage. A manual (microscope) count uses 47–70 % for adults.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			'https://www.labweb.cz/labmet/lin/inf12483.htm',
			'https://www.nemlib.cz/vysetreni/neutrofilni-segmenty/',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABR.htm',
			"Nathan & Oski's Hematology of Infancy and Childhood / Harriet Lane Handbook paediatric CBC tables (the ČHS paediatric red-cell table reproduces these)"
		]
	},
	neut_abs: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.005,
				low: 4.6,
				high: 24
			},
			{
				ageFrom: 0.005,
				ageTo: 0.019,
				low: 1.8,
				high: 11.8
			},
			{
				ageFrom: 0.019,
				ageTo: 0.038,
				low: 1.5,
				high: 10.8
			},
			{
				ageFrom: 0.038,
				ageTo: 0.083,
				low: 1.3,
				high: 8.8
			},
			{
				ageFrom: 0.083,
				ageTo: 0.5,
				low: 1.1,
				high: 9.6
			},
			{
				ageFrom: 0.5,
				ageTo: 1,
				low: 1.3,
				high: 8.1
			},
			{
				ageFrom: 1,
				ageTo: 2,
				low: 1.3,
				high: 8.2
			},
			{
				ageFrom: 2,
				ageTo: 4,
				low: 1.3,
				high: 9.5
			},
			{
				ageFrom: 4,
				ageTo: 6,
				low: 1.6,
				high: 10.1
			},
			{
				ageFrom: 6,
				ageTo: 8,
				low: 1.9,
				high: 9.7
			},
			{
				ageFrom: 8,
				ageTo: 10,
				low: 1.9,
				high: 9.1
			},
			{
				ageFrom: 10,
				ageTo: 15,
				low: 2.0,
				high: 9.6
			},
			{
				ageFrom: 15,
				low: 2.0,
				high: 7.0
			}
		],
		note: 'All bands are the current Czech Haematology Society (ČHS) tables as Synlab CZ prints them; for the first two days the wider of two printed tables is used. ČHS child limits are the WBC limits multiplied by the percentage limits, so they are wide. The adult band is ČHS 2.0–7.0; UK labs commonly use 2.0–7.5. Counts of 1.0–1.5 can be normal in people of African or Middle-Eastern ancestry (Duffy-null). A count below 0.5 needs urgent medical attention.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			'https://www.nemlib.cz/vysetreni/neutrofily-abs-poc/',
			'https://ceskalaboratorni.cz/laboratorni-prirucka/neutrofily',
			'http://old.fnplzen.cz/pracoviste/ukbh/detail.asp?id=532',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABR.htm'
		]
	},
	lymph_pct: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.005,
				low: 21,
				high: 41
			},
			{
				ageFrom: 0.005,
				ageTo: 0.019,
				low: 31,
				high: 51
			},
			{
				ageFrom: 0.019,
				ageTo: 0.038,
				low: 38,
				high: 58
			},
			{
				ageFrom: 0.038,
				ageTo: 0.083,
				low: 46,
				high: 66
			},
			{
				ageFrom: 0.083,
				ageTo: 0.5,
				low: 46,
				high: 71
			},
			{
				ageFrom: 0.5,
				ageTo: 1,
				low: 51,
				high: 71
			},
			{
				ageFrom: 1,
				ageTo: 2,
				low: 49,
				high: 71
			},
			{
				ageFrom: 2,
				ageTo: 4,
				low: 40,
				high: 69
			},
			{
				ageFrom: 4,
				ageTo: 6,
				low: 32,
				high: 60
			},
			{
				ageFrom: 6,
				ageTo: 8,
				low: 29,
				high: 52
			},
			{
				ageFrom: 8,
				ageTo: 10,
				low: 28,
				high: 49
			},
			{
				ageFrom: 10,
				ageTo: 15,
				low: 25,
				high: 48
			},
			{
				ageFrom: 15,
				low: 20,
				high: 45
			}
		],
		note: 'All bands are the Czech Haematology Society (ČHS) tables as Synlab CZ prints them. Lymphocytes make up most of the white cells between about 1 week and 4–6 years; this is normal and not a sign of infection.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'ČHS ČLS JEP (Czech Haematology Society, laboratory section): Referenční meze KO, RET, NRBC a DIF u dětí, v3 (2018, rev. 2023/2025), as reproduced by Czech hospital lab handbooks',
			'https://www.nemlib.cz/vysetreni/lymfocyty/',
			'https://klatovy.nemocnicepk.cz/data/folders/13%20-%20P%C5%99ehled%20referen%C4%8Dn%C3%ADch%20mez%C3%AD%20hematolo-f317.pdf',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABR.htm'
		]
	},
	lymph_abs: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.005,
				low: 1.9,
				high: 13.9
			},
			{
				ageFrom: 0.005,
				ageTo: 0.019,
				low: 1.6,
				high: 10.7
			},
			{
				ageFrom: 0.019,
				ageTo: 0.038,
				low: 1.9,
				high: 11.6
			},
			{
				ageFrom: 0.038,
				ageTo: 0.083,
				low: 2.3,
				high: 12.9
			},
			{
				ageFrom: 0.083,
				ageTo: 0.5,
				low: 2.3,
				high: 13.8
			},
			{
				ageFrom: 0.5,
				ageTo: 1,
				low: 3.1,
				high: 12.4
			},
			{
				ageFrom: 1,
				ageTo: 2,
				low: 2.9,
				high: 12.4
			},
			{
				ageFrom: 2,
				ageTo: 4,
				low: 2.2,
				high: 11.7
			},
			{
				ageFrom: 4,
				ageTo: 6,
				low: 1.6,
				high: 9.3
			},
			{
				ageFrom: 6,
				ageTo: 8,
				low: 1.3,
				high: 7.5
			},
			{
				ageFrom: 8,
				ageTo: 10,
				low: 1.3,
				high: 6.6
			},
			{
				ageFrom: 10,
				ageTo: 15,
				low: 1.1,
				high: 6.5
			},
			{
				ageFrom: 15,
				low: 0.8,
				high: 4.0
			}
		],
		note: "All bands are the Czech Haematology Society (ČHS) tables as Synlab CZ prints them; the first-days band combines two printed tables. Babies have much higher counts than adults, so an adult limit would wrongly flag almost every healthy baby. ČHS limits are the WBC limits multiplied by the percentage limits, so the upper limits are wide; Nathan & Oski and CALIPER give narrower child ranges (CALIPER 0–1 y 3.3–8.8, 1–5 y 1.8–7.1). A baby's count below about 2.5–3.0 deserves attention even where the band's lower limit is lower. Recent viral illness and stress change the count, and it falls slightly in older adults.",
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/',
			'ČHS via LabMet: https://www.labweb.cz/labmet/ctl/inf03590.htm',
			'https://www.nemlib.cz/vysetreni/lymfocyty-abs-poc/',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABR.htm',
			"Nathan & Oski's Hematology of Infancy and Childhood / Harriet Lane Handbook paediatric CBC tables (the ČHS paediatric red-cell table reproduces these)",
			'CALIPER Hematology Reference Standards (I), Tahmasebi et al., Am J Clin Pathol 2020;154:330-341, https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/'
		]
	},
	mono_pct: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.005,
				low: 2,
				high: 10
			},
			{
				ageFrom: 0.005,
				ageTo: 0.038,
				low: 3,
				high: 15
			},
			{
				ageFrom: 0.038,
				ageTo: 0.5,
				low: 1,
				high: 13
			},
			{
				ageFrom: 0.5,
				ageTo: 6,
				low: 1,
				high: 9
			},
			{
				ageFrom: 6,
				ageTo: 8,
				high: 9
			},
			{
				ageFrom: 8,
				ageTo: 10,
				high: 8
			},
			{
				ageFrom: 10,
				ageTo: 15,
				high: 9
			},
			{
				ageFrom: 15,
				low: 2,
				high: 12
			}
		],
		note: 'All bands are the Czech Haematology Society (ČHS) analyser tables as Synlab CZ prints them. The lower limit is 0 for ages 6–15, so none is shown. The adult band is 2–12 %; a manual (microscope) count uses 2–10 %. CALIPER (Canada, Beckman analyser) gives 4.6–12.1 % for ages 0–15, so other labs may flag differently.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABR.htm'
		]
	},
	mono_abs: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.003,
				low: 0.2,
				high: 3.4
			},
			{
				ageFrom: 0.003,
				ageTo: 0.083,
				low: 0.2,
				high: 3.2
			},
			{
				ageFrom: 0.083,
				ageTo: 0.5,
				low: 0.1,
				high: 2.5
			},
			{
				ageFrom: 0.5,
				ageTo: 2,
				low: 0.1,
				high: 1.6
			},
			{
				ageFrom: 2,
				ageTo: 4,
				high: 1.5
			},
			{
				ageFrom: 4,
				ageTo: 6,
				high: 1.4
			},
			{
				ageFrom: 6,
				ageTo: 8,
				high: 1.3
			},
			{
				ageFrom: 8,
				ageTo: 10,
				high: 1.1
			},
			{
				ageFrom: 10,
				ageTo: 15,
				high: 1.2
			},
			{
				ageFrom: 15,
				low: 0.08,
				high: 1.2
			}
		],
		note: 'Bands follow the Czech Haematology Society (ČHS) tables as Synlab CZ and FN Plzeň print them. ČHS child lower limits from 2 years are at or close to 0, so none is shown; some Czech lab tables print 0.5–0.6 for certain child ages, which appears to be a decimal slip. The adult band is ČHS 0.08–1.2; UK labs commonly use 0.2–0.8 or 0.2–1.0.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'ČHS via LabMet: https://www.labweb.cz/labmet/ctl/inf03596.htm',
			'https://www.nemlib.cz/vysetreni/monocyty-abs-poc/',
			'https://old.fnplzen.cz/pracoviste/ukbh/detail.asp?id=534',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABR.htm'
		]
	},
	eos_pct: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.005,
				high: 4
			},
			{
				ageFrom: 0.005,
				ageTo: 0.019,
				high: 8
			},
			{
				ageFrom: 0.019,
				ageTo: 8,
				high: 7
			},
			{
				ageFrom: 8,
				ageTo: 10,
				high: 4
			},
			{
				ageFrom: 10,
				ageTo: 15,
				high: 7
			},
			{
				ageFrom: 15,
				high: 5
			}
		],
		note: 'Upper limit only, from the Czech Haematology Society (ČHS) analyser tables as Synlab CZ prints them; the lower limit is 0. The adult limit is 5 %. CALIPER (Canada) gives somewhat higher child upper limits, about 8–9 %. Allergy, asthma, eczema and parasites raise eosinophils. Morning cortisol lowers them, so they are lowest around 8–10 am.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABR.htm'
		]
	},
	eos_abs: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.005,
				high: 1.4
			},
			{
				ageFrom: 0.005,
				ageTo: 0.019,
				high: 1.7
			},
			{
				ageFrom: 0.019,
				ageTo: 0.5,
				high: 1.4
			},
			{
				ageFrom: 0.5,
				ageTo: 2,
				high: 1.2
			},
			{
				ageFrom: 2,
				ageTo: 4,
				high: 0.5
			},
			{
				ageFrom: 4,
				ageTo: 6,
				high: 1.1
			},
			{
				ageFrom: 6,
				ageTo: 8,
				high: 1.0
			},
			{
				ageFrom: 8,
				ageTo: 10,
				high: 0.5
			},
			{
				ageFrom: 10,
				ageTo: 15,
				high: 1.0
			},
			{
				ageFrom: 15,
				high: 0.5
			}
		],
		note: 'Upper limit only, from the Czech Haematology Society (ČHS) tables as Synlab CZ prints them; the first-days value is the wider of two printed tables. ČHS upper limits are the WBC limit multiplied by the percentage limit, which is why they are uneven (0.5 at 2–4 and 8–10 years, 1.0–1.1 in the neighbouring bands). In adults, above 0.5 counts as raised and above 1.5 as markedly raised.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'ČHS via LabMet: https://www.labweb.cz/labmet/ctl/inf03501.htm',
			'https://www.nemlib.cz/vysetreni/eosinofily-abs-poc/',
			'https://ceskalaboratorni.cz/laboratorni-prirucka/eozinofily-relativne',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y'
		]
	},
	baso_pct: {
		kind: 'population',
		ranges: [
			{
				high: 2
			}
		],
		note: 'Upper limit only: 2 % is the Czech Haematology Society (ČHS) analyser value for all ages, as Synlab CZ prints it. Many labs use 0–1 % or 0–2 %, and a manual (microscope) count uses 0–1 %. Analyser basophil percentages are imprecise at such low levels.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7403759/',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y',
			'https://laboratorni-prirucka.bulovka.cz/HVEZDAIABR.htm'
		]
	},
	baso_abs: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.005,
				high: 0.7
			},
			{
				ageFrom: 0.005,
				ageTo: 0.5,
				high: 0.4
			},
			{
				ageFrom: 0.5,
				ageTo: 15,
				high: 0.3
			},
			{
				ageFrom: 15,
				high: 0.2
			}
		],
		note: 'Upper limit only, from the Czech Haematology Society (ČHS) tables as Synlab CZ prints them; the first-days value is the wider of two printed tables. The adult limit is ČHS 0.2; UK labs commonly use 0.1. One Synlab table prints 1.2 for 6 months–2 years, which appears to be a misprint; 0.3 is used.',
		sources: [
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot__v10.pdf',
			'https://www.synlab.cz/fileadmin/user_upload/VD.Plz_02_P2_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_hematologick%C3%BDch_hodnot_01.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1455',
			'ČHS via LabMet: https://www.labweb.cz/labmet/ctl/inf03470.htm',
			'https://www.nemlib.cz/vysetreni/bazofily-abs-poc/',
			'ČHS ČLS JEP: Referenční meze KO, RET, NRBC a DIF dospělých, v2 rev2 (valid from 18.6.2021), adults 15–120 y'
		]
	},
	glucose: {
		kind: 'mixed',
		ranges: [
			{
				ageTo: 0.0055,
				low: 2.2,
				high: 5.0
			},
			{
				ageFrom: 0.0055,
				ageTo: 0.083,
				low: 2.8,
				high: 5.0
			},
			{
				ageFrom: 0.083,
				ageTo: 18,
				low: 3.3,
				high: 5.6
			},
			{
				ageFrom: 18,
				low: 3.9,
				high: 5.6
			}
		],
		note: 'These ranges assume a fasting sample; a non-fasting value above 5.6 is not abnormal by itself. The adult band is a decision limit from the Czech diabetes and clinical biochemistry societies (ČSKB/ČDS, the same as ADA): 5.6–6.9 is impaired fasting glucose, and 7.0 or more is in the diabetes range and needs a repeat test. WHO, IDF and UK labs put the upper normal at 6.0–6.1, and Synlab CZ prints 3.50–5.59. Newborn and child bands are only roughly population-based and could not be checked against a primary source; for at-risk newborns doctors use higher low limits (2.8 in the first 48 hours, 3.3 after). Pregnancy uses lower cut-offs, and meter readings differ from lab plasma.',
		sources: [
			'https://www.cskb.cz/wp-content/uploads/2020/11/DM_doporuceni-revize-2020.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1542',
			'https://iris.who.int/handle/10665/43588',
			'https://www.nice.org.uk/guidance/ph38/chapter/Recommendations',
			'ČSKB + Czech Diabetes Society recommendation (2005/2006): fasting venous plasma upper limit lowered 6.1 -> 5.6 mmol/L, diabetes >= 7.0: https://nts.prolekare.cz/cls/odkazy/kbm0604_211.pdf',
			'Masaryk University clinical biochemistry teaching material, S/P-glucose 3.9-5.6 mmol/L: https://is.muni.cz/el/med/jaro2016/KBSM/um/Glukoza.pdf',
			'ADA Standards of Care in Diabetes (Diabetes Care, annual supplement): normal fasting < 5.6 (100 mg/dL), IFG 5.6-6.9, diabetes >= 7.0; hypoglycaemia level 1 < 3.9, level 2 < 3.0',
			'WHO/IDF 2006 definition and diagnosis of diabetes: IFG 6.1-6.9 mmol/L',
			'Pediatric Endocrine Society 2015 neonatal hypoglycaemia recommendations (target > 2.8 mmol/L in first 48 h, > 3.3 mmol/L after 48 h); BAPM 2017 framework (operational threshold ~2.0 mmol/L)',
			'Tietz Textbook / Harriet Lane Handbook neonatal and child glucose (newborn day 1 ~2.2-3.3; > 1 day 2.8-5.0; child 3.3-5.6 mmol/L)'
		]
	},
	hba1c: {
		kind: 'mixed',
		ranges: [
			{
				ageFrom: 0.5,
				low: 20,
				high: 42
			}
		],
		note: "The band 20–42 mmol/mol is the adult reference interval Synlab CZ and the Czech societies (ČSKB/ČDS) print, and 42 is also where the UK and European 'high risk' zone starts; Czech labs mark 38–48 as borderline and the American ADA flags from 39. 48 or more is the diabetes threshold and needs confirming. For people treated for diabetes, a personal target replaces this range. No band is given before about 6 months because fetal haemoglobin interferes. Anaemia, recent blood loss or transfusion, haemoglobin variants, kidney disease and pregnancy can make results falsely low or high. From DCCT %: (% − 2.15) × 10.929.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1541',
			'https://www.cskb.cz/wp-content/uploads/2020/11/DM_doporuceni-revize-2020.pdf',
			'https://iris.who.int/handle/10665/70523',
			'https://www.nice.org.uk/guidance/ph38/chapter/Recommendations',
			'IFCC/DCCT reference: non-diabetic population 20-42 mmol/mol (4.0-6.0 %), used by Czech labs (ČSKB) and UK',
			"WHO 2011 report 'Use of glycated haemoglobin (HbA1c) in the diagnosis of diabetes mellitus': diabetes >= 48 mmol/mol (6.5 %)",
			'ADA Standards of Care in Diabetes: prediabetes 39-47 mmol/mol (5.7-6.4 %), diabetes >= 48',
			'NICE PH38 / WHO-UK expert position: 42-47 mmol/mol = high risk (non-diabetic hyperglycaemia)',
			'ISPAD 2022 Clinical Practice Consensus: glycaemic target for children with diabetes < 53 mmol/mol (7 %)'
		]
	},
	insulin: {
		kind: 'population',
		ranges: [
			{
				low: 2.6,
				high: 24.9
			}
		],
		note: "The band 2.6–24.9 mIU/L is the Roche fasting adult interval used by most Czech and German labs on Roche; Synlab CZ prints 2.5–24.0 over 15 years and 3.8–13.6 under 15. Child and age-split bands could not be checked against a primary source. It applies to a fasting sample only: a non-fasting value can be several times higher. Results depend strongly on the assay (assays from different makers differ by up to about 30 %), so the lab's own range matters more than usual. Prepubertal children run lower, while puberty and pregnancy raise insulin. 1 mIU/L = 1 µIU/mL = 6.0 pmol/L.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1470',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'Roche Elecsys Insulin package insert, fasting adult 2.6-24.9 µIU/mL (also used by Mayo Clinic Laboratories and most Czech/German labs on Roche); URL not verified this session'
		]
	},
	creatinine: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.041,
				low: 28,
				high: 81
			},
			{
				ageFrom: 0.041,
				ageTo: 2,
				low: 9,
				high: 28
			},
			{
				ageFrom: 2,
				ageTo: 5,
				low: 18,
				high: 38
			},
			{
				ageFrom: 5,
				ageTo: 12,
				low: 27,
				high: 54
			},
			{
				ageFrom: 12,
				ageTo: 15,
				low: 40,
				high: 72
			},
			{
				sex: 'male',
				ageFrom: 15,
				ageTo: 19,
				low: 55,
				high: 96
			},
			{
				sex: 'female',
				ageFrom: 15,
				ageTo: 19,
				low: 43,
				high: 74
			},
			{
				sex: 'male',
				ageFrom: 19,
				low: 60,
				high: 105
			},
			{
				sex: 'female',
				ageFrom: 19,
				low: 45,
				high: 90
			}
		],
		note: "Children's bands are CALIPER enzymatic (IDMS-traceable) values converted from mg/dL; in the first days a newborn's value mirrors the mother's and falls over 2–3 weeks. The adult band is NORIP (Nordic harmonised), the widest European choice; Czech labs following ČSKB print men 64–104, women 49–90, and Synlab CZ prints its own, wider child bands. The CALIPER and NORIP tables could not be checked against the primary source. Older Jaffe methods read higher, especially in infants. Creatinine follows muscle mass: low in frail older people, high in muscular people or after a large meat meal or creatine supplements, and lower in pregnancy. Some Czech labs raise the upper limit after 60.",
		sources: [
			'https://www.cskb.cz/wp-content/uploads/2023/03/KBM-2021-2-dop-nefrol.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1458',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'CALIPER, Colantonio DA et al. Clin Chem 2012;58:854-868 (doi:10.1373/clinchem.2011.177741) - enzymatic creatinine, Abbott ARCHITECT; values as adopted by UCSF Clinical Laboratories: https://www.testmenu.com/UCSFClinLab/Tests/811783',
			'IFCC C-ETPLM international laboratory survey on neonatal/paediatric AKI, Clin Chem Lab Med 2026 (lists CALIPER enzymatic 5-12 y 27-54, 12-15 y 40-72 µmol/L): https://doi.org/10.1515/cclm-2026-0626',
			'NORIP, Rustad P et al. Scand J Clin Lab Invest 2004;64:271-284 (adult F 45-90, M 60-105 µmol/L): http://nyenga.net/norip/SJCLI/final/main.pdf',
			'synlab Deutschland, Kreatinin (enzymatisch): adults M 0.72-1.18, F 0.55-1.02 mg/dL: https://leistungsverzeichnis.synlab.de/kreatinin-enzymatisch_an_de_9947',
			'WikiSkripta (CZ) Kreatinin: adults F 49-90, M 64-104 µmol/L: https://www.wikiskripta.eu/w/Kreatinin'
		]
	},
	urea: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.041,
				low: 1.1,
				high: 7.9
			},
			{
				ageFrom: 0.041,
				ageTo: 1,
				low: 1.3,
				high: 5.8
			},
			{
				ageFrom: 1,
				ageTo: 10,
				low: 3.2,
				high: 7.6
			},
			{
				sex: 'male',
				ageFrom: 10,
				ageTo: 19,
				low: 2.6,
				high: 7.2
			},
			{
				sex: 'female',
				ageFrom: 10,
				ageTo: 19,
				low: 2.6,
				high: 6.5
			},
			{
				ageFrom: 19,
				ageTo: 60,
				low: 2.5,
				high: 7.8
			},
			{
				ageFrom: 60,
				low: 2.9,
				high: 8.2
			}
		],
		note: "Children's bands follow CALIPER, adults 19–60 UK Pathology Harmony 2.5–7.8, and from 60 Tietz 2.9–8.2, reflecting the rise with age; none of these could be checked against the primary source. Czech labs print different bands (Synlab CZ, for example, 19–50 years women 2.6–6.7, men 3.2–7.3, and men over 50 up to 9.2). Urea depends heavily on protein intake and hydration: a high-protein diet, dehydration, gut bleeding and steroids raise it; pregnancy, a low-protein diet and liver disease lower it. A high urea alone does not mean kidney disease; read it with creatinine and eGFR. From BUN in mg/dL: × 0.357.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1229',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'CALIPER paediatric urea as implemented by Shared Health Manitoba (reporting change 11 March 2024): https://apps.sbgh.mb.ca/labmanual/test/loadDocumentPdf?documentId=3361',
			'Friščić et al., CALIPER verification in Croatian newborns, Biochem Med 2024;34:020705 (CALIPER newborn urea 1.1-8.0 adopted): https://www.biochemia-medica.com/en/journal/34/2/10.11613/BM.2024.020705/fullArticle',
			'Pathology Harmony (UK) agreed adult intervals, 2011: https://labmed.org.uk/asset/EEA82309-7E93-417D-9B8991B0C65C52FB',
			'Czech national code list DASTA/NČLP, urea in serum (<4 wk 1.4-4.3; <15 y 1.8-6.4; <60 y 2.5-6.4; >60 y 2.9-7.5): https://ciselniky.dasta.mzcr.cz/CD_DS4/hypertext/KVAAA.htm',
			'synlab czech, Urea (> 50 y F 3.5-7.2, M 3.0-9.2): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1229',
			'Tietz Textbook of Clinical Chemistry, urea > 60 y 2.9-8.2 mmol/L'
		]
	},
	egfr: {
		kind: 'mixed',
		ranges: [
			{
				ageTo: 0.038,
				low: 11
			},
			{
				ageFrom: 0.038,
				ageTo: 0.154,
				low: 16
			},
			{
				ageFrom: 0.154,
				ageTo: 2,
				low: 52
			},
			{
				ageFrom: 2,
				ageTo: 40,
				low: 90
			},
			{
				ageFrom: 40,
				low: 60
			}
		],
		note: "Lower limit only. From 40 years the limit is 60, the KDIGO kidney-disease threshold, because GFR falls slowly with age and 60–89 is normal for many older adults. From 2 to 40 it is 90 (KDIGO G1); 60–89 is 'mildly decreased' and counts as kidney disease only with other signs, such as protein in the urine. Under 2 years the bands are measured-GFR averages minus 2 SD and could not be checked against a primary source; labs rarely report eGFR at this age. Czech labs mostly use CKD-EPI 2009, and equations differ by up to about 10. eGFR is unreliable in pregnancy, at extremes of muscle mass and in acute kidney injury.",
		sources: [
			'https://www.cskb.cz/wp-content/uploads/2023/03/KBM-2021-2-dop-nefrol.pdf',
			'https://pubmed.ncbi.nlm.nih.gov/31506289/',
			'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD (G1 >= 90, G2 60-89, CKD if < 60 for > 3 months or markers of damage; children > 2 y use adult categories): https://kdigo.org/guidelines/ckd-evaluation-and-management/',
			'Normal measured GFR by age (Heilbron/Schwartz data as tabulated by Hogg et al., Pediatrics 2003): term 1 week 40.6 ± 14.8, 2-8 weeks 65.8 ± 24.8, > 8 weeks 95.7 ± 21.7, 2-12 y 133 ± 27 mL/min/1.73m²',
			'Delanaye P et al. CKD: a call for an age-adapted definition. J Am Soc Nephrol 2019;30:1785-1805 (proposed thresholds < 75 under 40 y, < 60 at 40-65 y, < 45 over 65 y): https://pubmed.ncbi.nlm.nih.gov/31506289/'
		]
	},
	uric_acid: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.115,
				low: 143,
				high: 340
			},
			{
				ageFrom: 0.115,
				ageTo: 1,
				low: 120,
				high: 340
			},
			{
				ageFrom: 1,
				ageTo: 15,
				low: 140,
				high: 340
			},
			{
				sex: 'female',
				ageFrom: 15,
				low: 140,
				high: 340
			},
			{
				sex: 'male',
				ageFrom: 15,
				low: 220,
				high: 420
			}
		],
		note: "All bands are what Synlab CZ prints, including the first weeks of life; the sex split starts at 15. CALIPER (Canada) gives narrower child values, about 100–280 under 12. Women's levels rise after menopause towards men's. Alcohol, purine-rich food, fasting, diuretics and dehydration raise uric acid. For people with gout the treatment target is below 360 whatever this range says. mg/dL × 59.48 = µmol/L.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1443',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'FN Hradec Králové ÚKBD, Kyselina močová (adults M 202-417, F 143-339 µmol/L, Roche): https://www.fnhk.cz/ukbd/seznam-metod/kyselina-mocova',
			'Czech lab handbooks citing Masopust, Klinická biochemie 1998 (1-15 y 140-340; M 15+ 220-420; F 15+ 140-340): https://prevedig.cz/pro-lekare/seznam-vysetreni/biochemie/zakladni-biochemie/kyselina-mocova',
			'LabMet (CZ), kyselina močová (1 month-15 y 120-320; F 15+ 150-350; M 15+ 210-420): https://www.labweb.cz/labmet/ctl/inf03077.htm',
			'CALIPER, Colantonio DA et al. Clin Chem 2012;58:854-868 (doi:10.1373/clinchem.2011.177741) (1-<12 y 1.7-4.7 mg/dL both sexes; from 12 y M 2.5-7.5, F 2.5-5.7 mg/dL, via secondary review)',
			'EULAR 2016 gout recommendations: treatment target < 360 µmol/L (6 mg/dL), < 300 in severe gout'
		]
	},
	sodium: {
		kind: 'population',
		ranges: [
			{
				low: 133,
				high: 146
			}
		],
		note: 'One range for all ages: UK Pathology Harmony 133–146, the widest European interval, because sodium barely changes with age or sex. Synlab CZ prints narrower bands (adults 136–145, children from 1 month 138–145 or 139–146, over 90 years 132–146), so a Czech report may flag a value that is inside this range. Values below 130 or above 150 matter at any age. Very high fats or protein in the blood, or a sample taken from an arm with a drip, can make sodium read falsely low.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1395',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'Pathology Harmony (UK) agreed adult intervals, 2011: https://labmed.org.uk/asset/EEA82309-7E93-417D-9B8991B0C65C52FB',
			'synlab czech, laboratorní metody (parameter 1395): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1395 (< 1 month 133-146; 1 month-1 y 139-146; adults 136-145)',
			'Friščić et al., Croatian newborns, Biochem Med 2024 (CALIPER sodium interval verified in newborns): https://www.biochemia-medica.com/en/journal/34/2/10.11613/BM.2024.020705/fullArticle'
		]
	},
	potassium: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.083,
				low: 3.6,
				high: 6.1
			},
			{
				ageFrom: 0.083,
				ageTo: 1,
				low: 3.6,
				high: 5.8
			},
			{
				ageFrom: 1,
				ageTo: 15,
				low: 3.1,
				high: 5.1
			},
			{
				ageFrom: 15,
				low: 3.5,
				high: 5.3
			}
		],
		note: 'Child bands are what Synlab CZ prints. The adult band uses the wider UK Pathology Harmony upper limit 5.3; Czech labs print 3.5–5.1, so a Czech report flags 5.2–5.3 as high. Newborns run higher, but heel-prick and difficult draws often damage red cells and give a falsely high result. Serum reads about 0.1–0.4 higher than plasma, and delayed or chilled samples, fist clenching and high platelet or white cell counts raise it falsely. In adults, values below 3.0 or above 6.0 need urgent attention.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1466',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'synlab czech, laboratorní metody (parameter 1466): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1466 (< 1 m 3.6-6.1; 1 m-1 y 3.6-5.8; 1-15 y 3.1-5.1; > 15 y 3.5-5.1)',
			'Pathology Harmony (UK) agreed adult intervals, 2011: https://labmed.org.uk/asset/EEA82309-7E93-417D-9B8991B0C65C52FB (adult 3.5-5.3)',
			'UK paediatric ranges (MTW / North Bristol NHS): < 4 weeks 3.4-6.0 mmol/L: https://www.nbt.nhs.uk/sites/default/files/document/Age%20Related%20Reference%20Ranges.pdf',
			'Friščić et al., Biochem Med 2024: own newborn interval (day 2-11) 3.4-5.2 mmol/L after CALIPER failed verification: https://www.biochemia-medica.com/en/journal/34/2/10.11613/BM.2024.020705/fullArticle'
		]
	},
	chloride: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.083,
				low: 98,
				high: 113
			},
			{
				ageFrom: 0.083,
				low: 95,
				high: 108
			}
		],
		note: 'The newborn band is what Synlab CZ prints; from 1 month the wider UK Pathology Harmony range 95–108 is used, while Czech labs often print 98–107 (one Synlab table uses 97–108 for adults). Chloride follows sodium and acid-base balance and rarely matters on its own. Some bromide-containing medicines make it read falsely high on some analysers.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1631',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'synlab czech, laboratorní metody (parameter 1631): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1631 (< 1 month 98-113; 1 month-90 y 98-107)',
			'Pathology Harmony (UK) agreed adult intervals, 2011: https://labmed.org.uk/asset/EEA82309-7E93-417D-9B8991B0C65C52FB (adult 95-108)'
		]
	},
	calcium: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.027,
				low: 1.9,
				high: 2.6
			},
			{
				ageFrom: 0.027,
				ageTo: 2,
				low: 2.25,
				high: 2.75
			},
			{
				ageFrom: 2,
				ageTo: 12,
				low: 2.2,
				high: 2.7
			},
			{
				ageFrom: 12,
				ageTo: 18,
				low: 2.1,
				high: 2.55
			},
			{
				ageFrom: 18,
				low: 2.15,
				high: 2.55
			}
		],
		note: "Total calcium. All bands are what Synlab CZ prints; another Synlab table is wider (2.00–2.75 from 2 years). Newborns have a normal dip in the first days, and growing children run higher than adults because of bone growth. UK Pathology Harmony uses 2.2–2.6 for albumin-adjusted calcium. Total calcium falls when albumin is low (illness, liver disease, pregnancy); 'adjusted' or ionised calcium (ionised about 1.15–1.30) is a different result and is not comparable. A tight tourniquet raises it slightly.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1679',
			'synlab czech, laboratorní metody (parameter 1679): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1679 (total Ca: 0-10 d 1.90-2.60; 10 d-2 y 2.25-2.75; 2-12 y 2.20-2.70; 12-18 y 2.10-2.55; > 18 y 2.15-2.55; Tietz-derived bands)',
			'Pathology Harmony (UK) agreed adult intervals, 2011: https://labmed.org.uk/asset/EEA82309-7E93-417D-9B8991B0C65C52FB (adult adjusted calcium 2.2-2.6)',
			'UK paediatric ranges (Maidstone & Tunbridge Wells NHS): < 1 month 2.00-2.70; 1 month-1 y 2.20-2.70; > 1 y 2.20-2.60: https://www.mtw.nhs.uk/wp-content/uploads/2025/07/Biochemistry-Paediatric-Reference-Ranges.pdf',
			'Friščić et al., Biochem Med 2024 (CALIPER newborn calcium 2.17-2.74 verified)'
		]
	},
	magnesium: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.417,
				low: 0.62,
				high: 0.91
			},
			{
				ageFrom: 0.417,
				ageTo: 6,
				low: 0.7,
				high: 0.95
			},
			{
				ageFrom: 6,
				ageTo: 12,
				low: 0.7,
				high: 0.86
			},
			{
				ageFrom: 12,
				ageTo: 20,
				low: 0.7,
				high: 0.91
			},
			{
				ageFrom: 20,
				low: 0.66,
				high: 1.07
			}
		],
		note: "All bands are what Synlab CZ prints (based on Tietz); a Croatian newborn study (0.65–0.92) supports the infant band. The adult band 0.66–1.07 is wider than UK Pathology Harmony 0.7–1.0. Serum magnesium is a poor marker of the body's stores, so a normal value does not exclude a deficiency. A damaged (haemolysed) sample raises it; proton-pump inhibitors, diuretics and alcohol lower it.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1416',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'synlab czech, laboratorní metody (parameter 1416): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1416 (< 5 months 0.62-0.91; 5 m-6 y 0.70-0.95; 6-12 y 0.70-0.86; 12-20 y 0.70-0.91; > 20 y 0.66-1.07; Tietz bands)',
			'Pathology Harmony (UK) agreed adult intervals, 2011: https://labmed.org.uk/asset/EEA82309-7E93-417D-9B8991B0C65C52FB (adult 0.7-1.0)',
			'Friščić et al., Biochem Med 2024: own newborn interval 0.65-0.92 mmol/L (CALIPER failed verification): https://www.biochemia-medica.com/en/journal/34/2/10.11613/BM.2024.020705/fullArticle'
		]
	},
	phosphate: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.083,
				low: 1.25,
				high: 2.5
			},
			{
				ageFrom: 0.083,
				ageTo: 1,
				low: 1.15,
				high: 2.15
			},
			{
				ageFrom: 1,
				ageTo: 3,
				low: 1.0,
				high: 1.95
			},
			{
				ageFrom: 3,
				ageTo: 6,
				low: 1.05,
				high: 1.8
			},
			{
				ageFrom: 6,
				ageTo: 9,
				low: 0.95,
				high: 1.75
			},
			{
				ageFrom: 9,
				ageTo: 12,
				low: 1.05,
				high: 1.85
			},
			{
				ageFrom: 12,
				ageTo: 15,
				low: 0.95,
				high: 1.75
			},
			{
				ageFrom: 15,
				ageTo: 18,
				low: 0.95,
				high: 1.6
			},
			{
				ageFrom: 18,
				low: 0.74,
				high: 1.52
			}
		],
		note: 'All bands are what Synlab CZ prints (FN Plzeň matches); the adult 0.74–1.52 is a little wider than UK Pathology Harmony 0.8–1.5. Phosphate is much higher in infants and children because of bone growth and falls to adult levels by the end of puberty. Newborn values are disputed: CALIPER reports up to about 3.4 in the first 2 weeks and UK labs use 1.30–2.60, so a newborn reading just above 2.5 is not necessarily abnormal. It is lower in the fasting morning and higher after meals and in the evening; a damaged or late-separated sample raises it. mg/dL × 0.323 = mmol/L.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1357',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'synlab czech, laboratorní metody (parameter 1357): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1357 (inorganic phosphate, serum, all bands as listed)',
			'FN Plzeň ÚKBH, Fosfor anorganický (0-31 d 1.25-2.50; 1 m-1 y 1.15-2.15; 1-13 y 1.00-2.00; 13-16 y 1.00-1.80; 16-18 y 1.00-1.60): http://old.fnplzen.cz/pracoviste/ukbh/detail.asp?id=117',
			'Pathology Harmony (UK) agreed adult intervals, 2011: https://labmed.org.uk/asset/EEA82309-7E93-417D-9B8991B0C65C52FB (adult 0.8-1.5)',
			'UK paediatric ranges (MTW NHS): < 4 weeks 1.30-2.60; 4 weeks-1 y 1.30-2.40; 1-16 y 0.90-1.80: https://www.mtw.nhs.uk/wp-content/uploads/2025/07/Biochemistry-Paediatric-Reference-Ranges.pdf',
			'CALIPER Abbott ARCHITECT ci8200 (Clin Biochem 2009): 0-<15 days ~1.76-3.37 mmol/L'
		]
	},
	alt: {
		kind: 'population',
		ranges: [
			{
				ageTo: 1,
				high: 51
			},
			{
				ageFrom: 1,
				ageTo: 13,
				high: 30
			},
			{
				sex: 'female',
				ageFrom: 13,
				ageTo: 18,
				high: 24
			},
			{
				sex: 'male',
				ageFrom: 13,
				ageTo: 18,
				high: 33
			},
			{
				sex: 'female',
				ageFrom: 18,
				high: 45
			},
			{
				sex: 'male',
				ageFrom: 18,
				high: 70
			}
		],
		note: "Upper limit only; a low ALT has no meaning. Children's bands are CALIPER-based limits as the Oslo University Hospital handbook prints them; they are much lower than adults', so the jump at 18 is real. Adults use NORIP (Nordic harmonised: women 45, men 70), the wider European interval, which could not be checked against the primary source. Many Czech and German labs print women 35, men 50 (0.58 / 0.83 µkat/L), and Synlab CZ prints 47 for everyone over 15, so a Czech report may flag a value that is inside this range. Assays without P5P read lower than assays with it. Recent exercise, alcohol, fatty liver and many medicines raise ALT.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1833',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'https://pubmed.ncbi.nlm.nih.gov/12482620/',
			'CALIPER-based paediatric intervals as published by Oslo University Hospital lab handbook (0-<1 y 5-51, 1-12 y 11-30, 13-18 y F 8-24 / M 10-33): https://metodebok.no/index.php?action=topic&item=VtFw4RBw',
			'NORIP, Rustad et al. 2004 Scand J Clin Lab Invest 64:271 (IFCC 37 °C), as used by Oslo University Hospital: https://metodebok.no/index.php?action=topic&item=VtFw4RBw',
			'IFCC 37 °C adult intervals, Schumann & Klauke 2003 Clin Chim Acta 327:69, https://doi.org/10.1016/S0009-8981(02)00341-8 (basis of most German/Czech lab ranges)'
		]
	},
	ast: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.041,
				high: 162
			},
			{
				ageFrom: 0.041,
				ageTo: 1,
				high: 67
			},
			{
				ageFrom: 1,
				ageTo: 7,
				high: 44
			},
			{
				ageFrom: 7,
				ageTo: 12,
				high: 36
			},
			{
				sex: 'female',
				ageFrom: 12,
				ageTo: 18,
				high: 26
			},
			{
				sex: 'male',
				ageFrom: 12,
				ageTo: 18,
				high: 35
			},
			{
				sex: 'female',
				ageFrom: 18,
				high: 35
			},
			{
				sex: 'male',
				ageFrom: 18,
				high: 50
			}
		],
		note: "Upper limit only. Children's bands follow CALIPER and agree within about 10 % with labs that use CALIPER; the 12–18 sex split is the least certain. Adults use women 35, men 50, limits many German and Czech labs print; NORIP is a little narrower for men (45), the IFCC 2003 limits are women 31, men 35, and Synlab CZ prints 43 for everyone over 15. None of these bands could be checked against a primary source. A damaged (haemolysed) sample, exercise and muscle injury raise AST. P5P assays read 20–30 % higher.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1709',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'https://pubmed.ncbi.nlm.nih.gov/12482620/',
			'CALIPER, Colantonio et al. 2012 Clin Chem 58:854 (Abbott Architect), https://doi.org/10.1373/clinchem.2011.177741',
			'OHSU lab catalogue (CALIPER age bands: <=146, 61, 40, 33, 32 U/L): https://www.ohsu.edu/lab-services/aspartate-aminotransferase-plasma',
			'IFCC 37 °C adult intervals, Schumann & Klauke 2003 Clin Chim Acta 327:69, https://doi.org/10.1016/S0009-8981(02)00341-8 (basis of most German/Czech lab ranges)',
			'NORIP, Rustad et al. 2004 Scand J Clin Lab Invest 64:271 (IFCC 37 °C), as used by Oslo University Hospital: https://metodebok.no/index.php?action=topic&item=VtFw4RBw'
		]
	},
	ggt: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.041,
				high: 158
			},
			{
				ageFrom: 0.041,
				ageTo: 1,
				high: 92
			},
			{
				ageFrom: 1,
				ageTo: 11,
				high: 13
			},
			{
				ageFrom: 11,
				ageTo: 18,
				high: 17
			},
			{
				sex: 'female',
				ageFrom: 18,
				ageTo: 40,
				high: 45
			},
			{
				sex: 'female',
				ageFrom: 40,
				high: 75
			},
			{
				sex: 'male',
				ageFrom: 18,
				ageTo: 40,
				high: 80
			},
			{
				sex: 'male',
				ageFrom: 40,
				high: 115
			}
		],
		note: "Upper limit only. Newborns have GGT 5–7 times the adult level, falling to adult levels by about 6 months; after age 1 children have very low GGT. Children's bands follow CALIPER. Adults use NORIP, which splits by sex and at age 40 and is the widest European interval. Most Czech, German and UK labs print much lower adult limits (IFCC 2003 men 55, women 38; Synlab CZ men 64, women 36) and Synlab prints higher limits for young children, so a Czech report may flag differently. The CALIPER and NORIP tables could not be checked against the primary source. NORIP's healthy group included moderate drinkers, so alcohol can raise GGT even within this range; enzyme-inducing medicines raise it too.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1544',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'https://pubmed.ncbi.nlm.nih.gov/12482620/',
			'CALIPER white paper, Adeli et al. 2017 Crit Rev Clin Lab Sci 54:358 (1-<11 y 5-13, 11-<19 y 6-17 U/L): https://www.tandfonline.com/doi/full/10.1080/10408363.2017.1379945',
			'OHSU lab catalogue, CALIPER bands (<=158 0-14 d, <=92 to 1 y, <=12, <=15): https://www.ohsu.edu/lab-services/gamma-glutamyl-transferase',
			'NORIP, Rustad et al. 2004 Scand J Clin Lab Invest 64:271 (IFCC 37 °C), as used by Oslo University Hospital: https://metodebok.no/index.php?action=topic&item=VtFw4RBw',
			'North Bristol NHS (adult M <55, F <38): https://www.nbt.nhs.uk/severn-pathology/requesting/test-information/gamma-gt'
		]
	},
	alp: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.041,
				low: 90,
				high: 273
			},
			{
				ageFrom: 0.041,
				ageTo: 1,
				low: 134,
				high: 518
			},
			{
				ageFrom: 1,
				ageTo: 10,
				low: 156,
				high: 369
			},
			{
				ageFrom: 10,
				ageTo: 13,
				low: 141,
				high: 460
			},
			{
				sex: 'female',
				ageFrom: 13,
				ageTo: 15,
				low: 62,
				high: 280
			},
			{
				sex: 'male',
				ageFrom: 13,
				ageTo: 15,
				low: 127,
				high: 517
			},
			{
				sex: 'female',
				ageFrom: 15,
				ageTo: 17,
				low: 54,
				high: 128
			},
			{
				sex: 'male',
				ageFrom: 15,
				ageTo: 17,
				low: 89,
				high: 365
			},
			{
				sex: 'female',
				ageFrom: 17,
				ageTo: 19,
				low: 48,
				high: 95
			},
			{
				sex: 'male',
				ageFrom: 17,
				ageTo: 19,
				low: 59,
				high: 164
			},
			{
				ageFrom: 19,
				low: 30,
				high: 130
			}
		],
		note: "Most of a child's ALP comes from growing bone, so values 2–4 times the adult range are normal. It peaks in the growth spurt (girls about 10–13, boys about 12–15); girls reach adult levels by about 16, boys by 18–20. Children's bands are CALIPER on Abbott analysers, checked against a UK lab table; Roche-based labs print about 10 % lower. Adults use UK Pathology Harmony 30–130; Synlab CZ prints women 30–126, men 30–137, and NORIP 35–105. ALP rises a little after the menopause, in late pregnancy and after fractures. A low ALP can also matter.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1770',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'CALIPER, Colantonio et al. 2012 Clin Chem 58:854 (Abbott Architect), https://doi.org/10.1373/clinchem.2011.177741',
			'North Bristol NHS paediatric biochemistry ranges (UK lab using CALIPER; values confirmed): https://www.nbt.nhs.uk/sites/default/files/Paediatric%20reference%20ranges%20-%20Biochemistry.pdf',
			'Pathology Harmony adult ALP 30-130 U/L (as printed by North Bristol NHS): https://www.nbt.nhs.uk/severn-pathology/requesting/test-information/alp',
			'Mayo Clinic Laboratories ALP (CALIPER moved to Roche): https://www.mayocliniclabs.com/test-catalog/overview/8340',
			'NORIP, Rustad et al. 2004 Scand J Clin Lab Invest 64:271 (IFCC 37 °C), as used by Oslo University Hospital: https://metodebok.no/index.php?action=topic&item=VtFw4RBw'
		]
	},
	bilirubin: {
		kind: 'population',
		ranges: [
			{
				ageFrom: 0.058,
				high: 25
			}
		],
		note: "Upper limit only, from 3 weeks of age. Babies under 3 weeks get no range on purpose: newborn bilirubin is judged against hour-by-hour treatment charts (NICE CG98, AAP 2022) that depend on gestation and risk. From 3 weeks the band is NORIP's 25, the widest European limit; UK Harmony prints 21 and Czech labs 17–21 (Synlab CZ 21), so a Czech report may flag 21–25. Gilbert's syndrome, which is harmless and affects 5–10 % of people, causes mild rises of 20–50 µmol/L, more when fasting or ill. mg/dL × 17.1 = µmol/L.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1698',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'NORIP, Rustad et al. 2004 Scand J Clin Lab Invest 64:271 (IFCC 37 °C), as used by Oslo University Hospital: https://metodebok.no/index.php?action=topic&item=VtFw4RBw',
			'Oslo University Hospital paediatric limits (day 0-1 <100, day 2 <140, day 3 to 2 weeks <200, 3 weeks or older 5-25 µmol/L): https://metodebok.no/index.php?action=topic&item=VtFw4RBw',
			'Pathology Harmony adult bilirubin <21 µmol/L',
			'NICE CG98 neonatal jaundice (hour-specific treatment thresholds): https://www.nice.org.uk/guidance/cg98'
		]
	},
	bilirubin_direct: {
		kind: 'population',
		ranges: [
			{
				ageFrom: 0.058,
				high: 8.6
			}
		],
		note: "Upper limit only, from 3 weeks of age: 8.6 is the conjugated bilirubin limit Synlab CZ prints. 'Direct' and 'conjugated' bilirubin are measured by different methods that still disagree, and labs print anything from 3.4 to 8.6, so the lab's own range matters most here. In babies, a direct or conjugated bilirubin above 17 µmol/L (1 mg/dL) is abnormal at any age and needs prompt medical review (NASPGHAN/ESPGHAN guideline). Newborn charts are not covered.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1697',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'Roche/Jendrassik-type direct bilirubin, typical European lab limit <=5 µmol/L (0.3 mg/dL); current catalogue value kept',
			'NASPGHAN/ESPGHAN cholestatic jaundice in infants guideline, Fawaz et al. 2017 J Pediatr Gastroenterol Nutr 64:154, https://doi.org/10.1097/MPG.0000000000001334'
		]
	},
	albumin: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.041,
				low: 33,
				high: 45
			},
			{
				ageFrom: 0.041,
				ageTo: 1,
				low: 31,
				high: 50
			},
			{
				ageFrom: 1,
				ageTo: 8,
				low: 40,
				high: 49
			},
			{
				ageFrom: 8,
				ageTo: 15,
				low: 42,
				high: 51
			},
			{
				ageFrom: 15,
				low: 35,
				high: 52
			}
		],
		note: "Adults use 35–52 g/L, the bromocresol green (BCG) range most German and Czech labs print, including Synlab CZ; UK Harmony prints 35–50 and some Czech labs 35–53. Children's bands are from the Oslo University Hospital handbook and could not be checked against the primary source; other labs differ by 1–3 g/L or more (Synlab CZ prints under 4 years 28–44, 4–14 years 38–54). Bromocresol purple (BCP) methods read 2–5 g/L lower. Albumin falls slowly with age (NORIP 70+: 34–45) and in pregnancy, and is a few g/L lower when the sample is taken lying down.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1776',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'Oslo University Hospital paediatric albumin (CALIPER-type bands, bromocresol green): https://metodebok.no/index.php?action=topic&item=VtFw4RBw',
			'Roche ALB2 (BCG) adult 35-52 g/L, current catalogue',
			'Pathology Harmony adult albumin 35-50 g/L',
			'NORIP, Rustad et al. 2004 Scand J Clin Lab Invest 64:271 (IFCC 37 °C), as used by Oslo University Hospital: https://metodebok.no/index.php?action=topic&item=VtFw4RBw'
		]
	},
	total_protein: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.041,
				low: 53,
				high: 83
			},
			{
				ageFrom: 0.041,
				ageTo: 1,
				low: 44,
				high: 71
			},
			{
				ageFrom: 1,
				ageTo: 6,
				low: 61,
				high: 75
			},
			{
				ageFrom: 6,
				ageTo: 9,
				low: 64,
				high: 77
			},
			{
				ageFrom: 9,
				ageTo: 18,
				low: 65,
				high: 81
			},
			{
				ageFrom: 18,
				low: 60,
				high: 80
			}
		],
		note: "Children's bands follow CALIPER; a UK NHS table agrees for infants, but the other child bands could not be checked against the primary source. Protein is lowest at about 1–6 months, when the mother's antibodies have faded and the baby's own are still low. Adults use the harmonised UK 60–80 (NORIP 62–78); Czech labs usually print 65–85 and Synlab CZ 64–83, so a Czech report may flag 60–64 as low. Values are 4–8 g/L higher when the sample is taken standing or with a long tourniquet, and lower in pregnancy.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1655',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'CALIPER, Colantonio et al. 2012 Clin Chem 58:854 (Abbott Architect), https://doi.org/10.1373/clinchem.2011.177741',
			'Maidstone & Tunbridge Wells NHS paediatric ranges (1 week-<7 months 44-76, 1-<3 years 56-75 g/L): https://www.mtw.nhs.uk/wp-content/uploads/2025/07/Biochemistry-Paediatric-Reference-Ranges.pdf',
			'Pathology Harmony adult total protein 60-80 g/L',
			'NORIP, Rustad et al. 2004 Scand J Clin Lab Invest 64:271 (IFCC 37 °C), as used by Oslo University Hospital: https://metodebok.no/index.php?action=topic&item=VtFw4RBw'
		]
	},
	ldh: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.041,
				low: 309,
				high: 1222
			},
			{
				ageFrom: 0.041,
				ageTo: 1,
				low: 163,
				high: 452
			},
			{
				ageFrom: 1,
				ageTo: 10,
				low: 192,
				high: 321
			},
			{
				sex: 'female',
				ageFrom: 10,
				ageTo: 15,
				low: 157,
				high: 272
			},
			{
				sex: 'male',
				ageFrom: 10,
				ageTo: 15,
				low: 170,
				high: 283
			},
			{
				ageFrom: 15,
				ageTo: 18,
				low: 130,
				high: 250
			},
			{
				ageFrom: 18,
				ageTo: 70,
				low: 135,
				high: 225
			},
			{
				ageFrom: 70,
				low: 115,
				high: 255
			}
		],
		note: "All values are for the IFCC method at 37 °C; old reports using the DGKC method or 25–30 °C give very different numbers (up to 480 U/L) and are not comparable. Children's bands follow CALIPER as US hospital labs print them. Adults 18–70 use the Roche/IFCC range most German and Czech labs print (Synlab CZ upper limit 223); NORIP is 105–205, and the 70+ band (NORIP) reflects a real rise with age. A damaged or delayed sample raises LDH a lot, as does hard exercise; pregnancy raises it slightly.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1440',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'https://pubmed.ncbi.nlm.nih.gov/12482620/',
			'CALIPER, Colantonio et al. 2012 Clin Chem 58:854 (Abbott Architect), https://doi.org/10.1373/clinchem.2011.177741',
			"Children's Minnesota lab manual (CALIPER bands, IFCC method; values confirmed): https://www.childrensmn.org/Manuals/Lab/chemistry/lactate-dehydrogenase-(ld).pdf",
			'Essentia Health catalogue (0-14 d 309-1222, 15 d-1 y 163-452): https://essentiahealth.testcatalog.org/show/LAB6',
			'Roche/IFCC adult 135-225 U/L (Czech labs 2.25-3.75 µkat/L), current catalogue',
			'NORIP LD (18-69 y 105-205, 70+ 115-255 U/L): https://metodebok.no/index.php?action=topic&item=ZZSPhqHg'
		]
	},
	ck: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.014,
				high: 700
			},
			{
				ageFrom: 0.014,
				ageTo: 0.5,
				high: 330
			},
			{
				sex: 'female',
				ageFrom: 0.5,
				ageTo: 18,
				high: 200
			},
			{
				sex: 'male',
				ageFrom: 0.5,
				ageTo: 18,
				high: 250
			},
			{
				sex: 'female',
				ageFrom: 18,
				high: 210
			},
			{
				sex: 'male',
				ageFrom: 18,
				ageTo: 50,
				high: 400
			},
			{
				sex: 'male',
				ageFrom: 50,
				high: 280
			}
		],
		note: "Upper limit only. CK reflects muscle mass and activity: hard exercise in the previous 2–3 days, falls, injections, statins and an underactive thyroid raise it, people of African ancestry run up to 1.5–2 times higher, and oral contraceptives lower it. Adults use NORIP, the widest European interval; Synlab CZ prints women 169, men 200, so Czech reports flag lower values. Newborn CK is high and falls over the first weeks; the bands under 6 months, from a manufacturer's compilation, are the weakest here. Child bands from 6 months are from the Oslo University Hospital handbook. Puberty raises CK sharply in boys, so a moderately raised CK in an active teenage boy is common.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1633',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'https://pubmed.ncbi.nlm.nih.gov/12482620/',
			'DiaSys (German manufacturer) reference compilation: newborn 468-1200, <=5 d 195-700, <6 months 41-330 U/L: https://www.diasys-diagnostics.com/service-area/support/reference-ranges/analyte/creatine-kinase-ck/analyte.show',
			'Oslo University Hospital lab handbook, <18 y: M 40-250, F 30-200 U/L: https://metodebok.no/index.php?action=topic&item=VtFw4RBw',
			'NORIP, Rustad et al. 2004 Scand J Clin Lab Invest 64:271 (IFCC 37 °C), as used by Oslo University Hospital: https://metodebok.no/index.php?action=topic&item=VtFw4RBw (CK: F 35-210, M 18-49 50-400, M 50+ 40-280)',
			'LIFE Child Leipzig, Creatine kinase serum levels in children revisited, Clin Chim Acta 2024: https://www.sciencedirect.com/science/article/pii/S0009898124019788',
			"Children's Minnesota (CALIPER-referenced: 0-12 y 68-293; 13-18 F 48-200, M 80-354): https://www.childrensmn.org/Manuals/Lab/chemistry/creatine-kinase.pdf"
		]
	},
	amylase: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.041,
				low: 3,
				high: 10
			},
			{
				ageFrom: 0.041,
				ageTo: 0.25,
				low: 2,
				high: 22
			},
			{
				ageFrom: 0.25,
				ageTo: 1,
				low: 3,
				high: 50
			},
			{
				ageFrom: 1,
				ageTo: 18,
				low: 25,
				high: 101
			},
			{
				ageFrom: 18,
				ageTo: 70,
				low: 25,
				high: 125
			},
			{
				ageFrom: 70,
				low: 20,
				high: 160
			}
		],
		note: 'Total amylase. Infants make very little amylase, so low values in the first year are normal; the infant bands follow CALIPER and could not be checked against the primary source (Synlab CZ prints 48–65 under 4 weeks). From 1 year the bands match what Synlab CZ prints (adults 25–125, over 70 20–160); Roche-type labs print 28–100. Many Czech labs report pancreatic amylase instead, which runs at about half (roughly 8–53 U/L) and is not comparable with these bands. Macroamylasaemia is harmless and causes a lasting high amylase with normal lipase. For acute pancreatitis, more than 3 times the upper limit is what matters.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1764',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1763',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'CALIPER, Colantonio et al. 2012 Clin Chem 58:854 (Abbott Architect), https://doi.org/10.1373/clinchem.2011.177741',
			"KK Women's and Children's Hospital eLab book (CALIPER bands, values confirmed; adult 28-100): https://www.kkh.com.sg/our-specialties/elab-book/amylase"
		]
	},
	lipase: {
		kind: 'population',
		ranges: [
			{
				ageTo: 1,
				high: 8
			},
			{
				ageFrom: 1,
				ageTo: 9,
				low: 5,
				high: 31
			},
			{
				ageFrom: 9,
				ageTo: 18,
				low: 7,
				high: 39
			},
			{
				ageFrom: 18,
				high: 67
			}
		],
		note: "All bands are what Synlab CZ prints, converted from µkat/L (× 60); lower limits of 0 are left out. Infants really do run very low. Lipase depends heavily on the method: Roche colorimetric assays use 13–60, while other assays have upper limits from about 40 to over 200 U/L, so the lab's own range matters more than usual. Only values above 3 times the upper limit are clinically decisive.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1426',
			'https://www.synlab.cz/fileadmin/user_upload/VD.PJ_02_P1_Referen%C4%8Dn%C3%AD_rozmez%C3%AD_biochemick%C3%BDch_hodnot__v9.pdf',
			'Roche LIPC colorimetric assay, adult 13-60 U/L (previous catalogue; insert not reachable)',
			'Atlanta classification / ACG: lipase >3x upper reference limit supports acute pancreatitis'
		]
	},
	cholesterol: {
		kind: 'decision',
		ranges: [
			{
				ageFrom: 2,
				ageTo: 18,
				high: 4.4
			},
			{
				ageFrom: 18,
				high: 5.0
			}
		],
		note: "These are decision limits, not population intervals, and fasting is not needed. Adults: below 5.0 is the conventional European desirable level, the limit EAS/EFLM and Czech labs use (Synlab CZ 2.9–5.0); current ESC/EAS guidance sets targets for LDL rather than total cholesterol. Children 2–18 use the US NHLBI 'acceptable' cut-off, below 4.4 (borderline 4.4–5.1, high from 5.2); Synlab CZ prints 4.6–4.8 for children. There is no range under 2 years because lipids are not screened then and depend on feeding. Cholesterol rises in pregnancy and after the menopause and falls during acute illness.",
		sources: [
			'https://www.cskb.cz/wp-content/uploads/2023/04/KBM-2017-1-dop_lipidy-36.pdf',
			'https://www.cskb.cz/wp-content/uploads/2025/02/AtheroRev_2019_04_03_VRABLIK_CSAT_Stanovisko_RED-2.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1643',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1642',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1641',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1238',
			'NHLBI Expert Panel on Cardiovascular Health and Risk Reduction in Children 2011, Pediatrics 128 Suppl 5:S213, https://doi.org/10.1542/peds.2009-2107C',
			'ESC/EAS 2019 dyslipidaemia guidelines, Mach et al. Eur Heart J 2020;41:111, https://doi.org/10.1093/eurheartj/ehz455',
			'EAS/EFLM consensus on non-fasting lipid profiles, Nordestgaard et al. Eur Heart J 2016;37:1944, https://doi.org/10.1093/eurheartj/ehw152'
		]
	},
	hdl: {
		kind: 'decision',
		ranges: [
			{
				ageFrom: 2,
				ageTo: 18,
				low: 1.2
			},
			{
				sex: 'female',
				ageFrom: 18,
				low: 1.2
			},
			{
				sex: 'male',
				ageFrom: 18,
				low: 1.0
			}
		],
		note: "These are decision limits with a lower bound only. Adults: HDL below 1.0 in men or 1.2 in women marks higher cardiovascular risk (ESC/EAS and Czech recommendations; Synlab CZ prints men 1.0–2.1, women 1.2–2.7); EAS/EFLM itself flags below 1.0 for both sexes. Children 2–18 use the US NHLBI 'acceptable' cut-off, above 1.2 (borderline 1.0–1.2). There is no range under 2 years because lipids are not screened then and depend on feeding. Very high HDL (above about 2.3) gives no extra protection.",
		sources: [
			'https://www.cskb.cz/wp-content/uploads/2023/04/KBM-2017-1-dop_lipidy-36.pdf',
			'https://www.cskb.cz/wp-content/uploads/2025/02/AtheroRev_2019_04_03_VRABLIK_CSAT_Stanovisko_RED-2.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1643',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1642',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1641',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1238',
			'NHLBI Expert Panel on Cardiovascular Health and Risk Reduction in Children 2011, Pediatrics 128 Suppl 5:S213, https://doi.org/10.1542/peds.2009-2107C',
			'ESC/EAS 2019 dyslipidaemia guidelines, Mach et al. Eur Heart J 2020;41:111, https://doi.org/10.1093/eurheartj/ehz455',
			'EAS/EFLM consensus on non-fasting lipid profiles, Nordestgaard et al. Eur Heart J 2016;37:1944, https://doi.org/10.1093/eurheartj/ehw152'
		]
	},
	ldl: {
		kind: 'decision',
		ranges: [
			{
				ageFrom: 2,
				ageTo: 18,
				high: 2.8
			},
			{
				ageFrom: 18,
				high: 3.0
			}
		],
		note: "These are decision limits. The adult 3.0 is the ESC/EAS 2019 goal for people at low cardiovascular risk and the limit EAS/EFLM flag; it is the only general cut-off that can be shown. Personal targets are lower with higher risk: below 2.6 (moderate), below 1.8 (high) and below 1.4 (very high), the last two with at least a 50 % cut, so a doctor may set a lower target. Children 2–18 use the US NHLBI 'acceptable' cut-off, below 2.8 (borderline 2.8–3.3). There is no range under 2 years. Calculated (Friedewald) LDL is unreliable when triglycerides are above 4.5 or LDL is very low.",
		sources: [
			'https://www.cskb.cz/wp-content/uploads/2023/04/KBM-2017-1-dop_lipidy-36.pdf',
			'https://www.cskb.cz/wp-content/uploads/2025/02/AtheroRev_2019_04_03_VRABLIK_CSAT_Stanovisko_RED-2.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1643',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1642',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1641',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1238',
			'https://pubmed.ncbi.nlm.nih.gov/26009596/',
			'ESC/EAS 2019 dyslipidaemia guidelines, Mach et al. Eur Heart J 2020;41:111, https://doi.org/10.1093/eurheartj/ehz455',
			'NHLBI Expert Panel on Cardiovascular Health and Risk Reduction in Children 2011, Pediatrics 128 Suppl 5:S213, https://doi.org/10.1542/peds.2009-2107C',
			'EAS consensus on familial hypercholesterolaemia in children, Wiegman et al. Eur Heart J 2015;36:2425, https://doi.org/10.1093/eurheartj/ehv157',
			'EAS/EFLM consensus on non-fasting lipid profiles, Nordestgaard et al. Eur Heart J 2016;37:1944, https://doi.org/10.1093/eurheartj/ehw152'
		]
	},
	non_hdl: {
		kind: 'decision',
		ranges: [
			{
				ageFrom: 2,
				ageTo: 18,
				high: 3.1
			},
			{
				ageFrom: 18,
				high: 3.8
			}
		],
		note: "These are decision limits. Non-HDL is total cholesterol minus HDL and is valid without fasting. The adult 3.8 is the ESC/EAS 2019 low-risk goal (the LDL goal plus 0.8); EAS/EFLM use 3.8 for fasting and 3.9 for non-fasting samples. Risk-based goals are lower: below 3.4 (moderate), 2.6 (high) and 2.2 (very high risk), so a doctor may set a lower target. Children 2–18 use the US NHLBI 'acceptable' cut-off, below 3.1 (borderline 3.1–3.7). There is no range under 2 years.",
		sources: [
			'https://www.cskb.cz/wp-content/uploads/2023/04/KBM-2017-1-dop_lipidy-36.pdf',
			'https://www.cskb.cz/wp-content/uploads/2025/02/AtheroRev_2019_04_03_VRABLIK_CSAT_Stanovisko_RED-2.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1643',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1642',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1641',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1238',
			'ESC/EAS 2019 dyslipidaemia guidelines, Mach et al. Eur Heart J 2020;41:111, https://doi.org/10.1093/eurheartj/ehz455',
			'NHLBI Expert Panel on Cardiovascular Health and Risk Reduction in Children 2011, Pediatrics 128 Suppl 5:S213, https://doi.org/10.1542/peds.2009-2107C',
			'EAS/EFLM consensus on non-fasting lipid profiles, Nordestgaard et al. Eur Heart J 2016;37:1944, https://doi.org/10.1093/eurheartj/ehw152'
		]
	},
	triglycerides: {
		kind: 'decision',
		ranges: [
			{
				ageFrom: 2,
				ageTo: 10,
				high: 0.85
			},
			{
				ageFrom: 10,
				ageTo: 18,
				high: 1.0
			},
			{
				ageFrom: 18,
				high: 1.7
			}
		],
		note: "These are decision limits for a fasting sample. Adults: below 1.7 means lower risk (ESC/EAS 2019; Synlab CZ prints 0.45–1.70); for a non-fasting sample EAS/EFLM flag from 2.0, so 1.7–2.0 after a meal is not necessarily high. Above 10 carries a risk of pancreatitis. Children use the US NHLBI 'acceptable' cut-offs: below 0.85 at 2–9 years (high from 1.1) and below 1.0 at 10–18 (high from 1.5). There is no range under 2 years. Alcohol, a recent meal, pregnancy and poorly controlled diabetes raise triglycerides.",
		sources: [
			'https://www.cskb.cz/wp-content/uploads/2023/04/KBM-2017-1-dop_lipidy-36.pdf',
			'https://www.cskb.cz/wp-content/uploads/2025/02/AtheroRev_2019_04_03_VRABLIK_CSAT_Stanovisko_RED-2.pdf',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1643',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1642',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1641',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody/parametru/1238',
			'ESC/EAS 2019 dyslipidaemia guidelines, Mach et al. Eur Heart J 2020;41:111, https://doi.org/10.1093/eurheartj/ehz455',
			'NHLBI Expert Panel on Cardiovascular Health and Risk Reduction in Children 2011, Pediatrics 128 Suppl 5:S213, https://doi.org/10.1542/peds.2009-2107C',
			'EAS/EFLM consensus on non-fasting lipid profiles, Nordestgaard et al. Eur Heart J 2016;37:1944, https://doi.org/10.1093/eurheartj/ehw152'
		]
	},
	tsh: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.016,
				low: 0.7,
				high: 15.2
			},
			{
				ageFrom: 0.016,
				ageTo: 0.25,
				low: 0.72,
				high: 11.0
			},
			{
				ageFrom: 0.25,
				ageTo: 1,
				low: 0.73,
				high: 8.35
			},
			{
				ageFrom: 1,
				ageTo: 6,
				low: 0.7,
				high: 5.97
			},
			{
				ageFrom: 6,
				ageTo: 11,
				low: 0.6,
				high: 4.84
			},
			{
				ageFrom: 11,
				ageTo: 20,
				low: 0.51,
				high: 4.3
			},
			{
				ageFrom: 20,
				ageTo: 70,
				low: 0.27,
				high: 4.2
			},
			{
				ageFrom: 70,
				ageTo: 80,
				low: 0.27,
				high: 5.9
			},
			{
				ageFrom: 80,
				low: 0.27,
				high: 7.0
			}
		],
		note: 'Bands follow the Roche Elecsys insert (Roche is the most common platform in Czech and German labs) and match what Synlab CZ prints from birth to adulthood; the adult band is 0.27–4.2. Older adults have higher upper limits: 7.0 from 80 (European Thyroid Association) and 5.9 at 70–79 from US NHANES data; the 70–79 limit could not be checked against the primary source, and a UK study found a lower 5.34 above 60. Other platforms differ by about 10–20 % (Abbott adults about 0.35–4.9). TSH surges in the first 1–2 days of life; heel-prick screening uses other cut-offs. Pregnancy has its own, lower ranges. TSH is highest at night and rises during recovery from acute illness.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=T&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=26d02506d1e7e06edd653a4366b21c1d',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC9325840/',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC3923601/',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC13550734/',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC13823626/',
			'Roche Elecsys TSH package insert, paediatric intervals (0-6 d, 6 d-3 mo, 3-12 mo, 1-6, 6-11, 11-20 y; adult 0.27-4.2), as published by London Health Sciences Centre: https://www.lhsc.on.ca/media/10106/download',
			'ETA 2013 guideline on subclinical hypothyroidism, Pearce SHS et al., Eur Thyroid J 2013;2:215-228: TSH 4.0-7.0 in people >80 y is a physiological adaptation to ageing. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3923601/',
			'Surks MI, Hollowell JG. Age-specific distribution of serum TSH (NHANES III). J Clin Endocrinol Metab 2007;92:4575-4582: 97.5th percentile 5.9 at 70-79 y, 7.5 at 80+ y',
			'Synlab CZ laboratory handbook, TSH: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=T&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=26d02506d1e7e06edd653a4366b21c1d',
			'Roche method sheet adult TSH 0.27-4.2 (method-sheet row, n=801) in a real-world FT4 platform-change study: https://pmc.ncbi.nlm.nih.gov/articles/PMC9325840/',
			'UK Roche cobas reference cohort (n=1364), over-60 TSH 97.5th centile 5.34 mIU/L: https://pmc.ncbi.nlm.nih.gov/articles/PMC13550734/'
		]
	},
	ft4: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.016,
				low: 11.0,
				high: 32.0
			},
			{
				ageFrom: 0.016,
				ageTo: 0.25,
				low: 11.5,
				high: 28.3
			},
			{
				ageFrom: 0.25,
				ageTo: 1,
				low: 11.9,
				high: 25.6
			},
			{
				ageFrom: 1,
				ageTo: 6,
				low: 12.3,
				high: 22.8
			},
			{
				ageFrom: 6,
				ageTo: 11,
				low: 12.5,
				high: 21.5
			},
			{
				ageFrom: 11,
				ageTo: 20,
				low: 12.6,
				high: 21.0
			},
			{
				ageFrom: 20,
				low: 12.0,
				high: 22.0
			}
		],
		note: 'These are Roche (ECLIA) values. FT4 depends strongly on the method, so a reading should be judged against the range of the same platform: Abbott adults are about 9–19 pmol/L and Siemens about 10–23, and Synlab CZ uses an Abbott-style 9–19 from 1 year, so a Czech report may flag differently. The adult 12–22 is the Roche manufacturer interval and the infant upper limits match Synlab CZ; the infant lower limits and the 1–20 year bands could not be checked against a primary source. Late pregnancy lowers FT4. Biotin supplements interfere with Roche assays (falsely high FT4, falsely low TSH). ng/dL × 12.87 = pmol/L.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC9325840/',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7222281/',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC13823626/',
			'https://ltd.aruplab.com/Tests/Pub/0070138',
			'Roche Elecsys FT4 package insert paediatric intervals; rounded version published by London Health Sciences Centre (0-6 d 11-32, 6 d-3 mo 12-28, 3-12 mo 12-26, 1-6 y 12-23, 6-11 y 13-22, 11-20 y 13-21, >20 y 12-22 pmol/L): https://lhsc.on.ca/media/9946/download',
			'Synlab CZ laboratory handbook, FT4: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d',
			'Roche Elecsys FT4 manufacturer interval 12-22 pmol/L (also in the FDH interference study): https://pmc.ncbi.nlm.nih.gov/articles/PMC9325840/'
		]
	},
	ft3: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.016,
				low: 2.65,
				high: 9.68
			},
			{
				ageFrom: 0.016,
				ageTo: 0.25,
				low: 3.0,
				high: 9.28
			},
			{
				ageFrom: 0.25,
				ageTo: 1,
				low: 3.3,
				high: 8.95
			},
			{
				ageFrom: 1,
				ageTo: 6,
				low: 3.69,
				high: 8.46
			},
			{
				ageFrom: 6,
				ageTo: 11,
				low: 3.88,
				high: 8.02
			},
			{
				ageFrom: 11,
				ageTo: 20,
				low: 3.93,
				high: 7.7
			},
			{
				ageFrom: 20,
				low: 3.1,
				high: 6.8
			}
		],
		note: 'Children and teenagers have clearly higher FT3 than adults. The infant bands match what Synlab CZ prints and the adult 3.1–6.8 is the Roche Elecsys interval; the 1–20 year bands could not be checked against a primary source, though a Polish Roche study agrees with their upper limits. Like FT4, results depend on the method; one UK Roche lab uses 3.9–6.8 for adults. FT3 falls during acute illness and slightly in older people. pg/mL × 1.536 = pmol/L.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7222281/',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC13550734/',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC13823626/',
			'Roche Elecsys FT3 III package insert paediatric intervals; LHSC (Roche ECLIA) lists 0-6 d 2.7-9.7, 1-6 y 3.7-8.5, 11-20 y 3.9-7.7, adult 3.1-6.8 pmol/L: https://lhsc.on.ca/media/9945/download',
			'Synlab CZ laboratory handbook, FT3 (infant bands): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d',
			'Roche Elecsys E170 manufacturer ranges FT4 12.0-22.0 and FT3 3.1-6.8 pmol/L, in a study of familial dysalbuminaemic hyperthyroxinaemia assay interference: https://pmc.ncbi.nlm.nih.gov/articles/PMC7222281/'
		]
	},
	anti_tpo: {
		kind: 'population',
		ranges: [
			{
				high: 34
			}
		],
		note: "Upper limit only: 34 IU/mL is the Roche cut-off. The cut-off depends heavily on the manufacturer (Roche 34, Abbott 5.6, Siemens 60 IU/mL); Synlab CZ uses Abbott and prints 0–5.61. A value cannot be compared with another platform's cut-off, so the lab's own cut-off matters most. The same cut-off applies at all ages and to both sexes, although positive results become more common with age and in women. Raised levels in pregnancy carry a risk of thyroid inflammation after the birth.",
		sources: [
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC13550734/',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=A&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=f0574737a559d36e88c99b17cb1d12fc',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC2645400/',
			'Roche Elecsys Anti-TPO package insert: upper reference limit 34 IU/mL (adults; applied to all ages)',
			'Roche Elecsys Anti-TPO manufacturer cut-off >34 IU/mL, as applied in PMC13550734: https://pmc.ncbi.nlm.nih.gov/articles/PMC13550734/',
			'Synlab CZ laboratory handbook, Anti-TPO 0-5.61 IU/mL: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=A&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=f0574737a559d36e88c99b17cb1d12fc'
		]
	},
	iron: {
		kind: 'population',
		ranges: [
			{
				sex: 'female',
				ageTo: 0.083,
				low: 5.2,
				high: 22.7
			},
			{
				sex: 'male',
				ageTo: 0.083,
				low: 5.7,
				high: 20.0
			},
			{
				sex: 'female',
				ageFrom: 0.083,
				ageTo: 1,
				low: 4.5,
				high: 22.6
			},
			{
				sex: 'male',
				ageFrom: 0.083,
				ageTo: 1,
				low: 4.8,
				high: 19.5
			},
			{
				sex: 'female',
				ageFrom: 1,
				ageTo: 3,
				low: 4.5,
				high: 18.1
			},
			{
				sex: 'male',
				ageFrom: 1,
				ageTo: 3,
				low: 5.2,
				high: 16.3
			},
			{
				sex: 'female',
				ageFrom: 3,
				ageTo: 6,
				low: 5.0,
				high: 16.7
			},
			{
				sex: 'male',
				ageFrom: 3,
				ageTo: 6,
				low: 4.5,
				high: 20.6
			},
			{
				sex: 'female',
				ageFrom: 6,
				ageTo: 9,
				low: 5.4,
				high: 18.6
			},
			{
				sex: 'male',
				ageFrom: 6,
				ageTo: 9,
				low: 4.8,
				high: 17.2
			},
			{
				sex: 'female',
				ageFrom: 9,
				ageTo: 12,
				low: 5.7,
				high: 18.6
			},
			{
				sex: 'male',
				ageFrom: 9,
				ageTo: 12,
				low: 5.0,
				high: 20.0
			},
			{
				sex: 'female',
				ageFrom: 12,
				ageTo: 15,
				low: 5.4,
				high: 19.5
			},
			{
				sex: 'male',
				ageFrom: 12,
				ageTo: 15,
				low: 4.7,
				high: 19.7
			},
			{
				sex: 'female',
				ageFrom: 15,
				ageTo: 18,
				low: 5.9,
				high: 18.3
			},
			{
				sex: 'male',
				ageFrom: 15,
				ageTo: 18,
				low: 4.8,
				high: 24.7
			},
			{
				sex: 'female',
				ageFrom: 18,
				low: 9,
				high: 30
			},
			{
				sex: 'male',
				ageFrom: 18,
				low: 11,
				high: 30
			}
		],
		note: "Children's bands are the sex-split ranges Synlab CZ prints, from birth to 18 years; a US lab (ARUP) gives much higher child limits, especially for newborns. Adults use the European Roche ranges (women 9–30, men 11–30); Synlab CZ prints women 6.6–26.0, men 10.6–28.3. Serum iron swings a lot during the day (higher in the morning, lower after meals and during infection) and on its own is a poor guide to iron stores; ferritin and transferrin saturation say more. Oral iron in the previous 24 hours raises it falsely.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d',
			'https://ltd.aruplab.com/Tests/Pub/0020037',
			'https://ltd.aruplab.com/Tests/Pub/0020420',
			'ARUP Laboratories, Iron, Plasma or Serum (0020037), intervals effective 2022-02-22: 0-6 wk 100-250, 7 wk-11 mo 40-100, 1-10 y 50-120 µg/dL; 11 y+ male 45-182, female 28-170 µg/dL. https://ltd.aruplab.com/Tests/Pub/0020037',
			'Roche cobas Iron Gen.2 (FE2) package insert, adults: men 11.6-31.3, women 9.0-30.4 µmol/L (current catalogue values rounded)',
			'Synlab CZ laboratory handbook, Fe (serum iron), age- and sex-specific: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d',
			'ARUP Iron and Iron Binding Capacity (0020420): https://ltd.aruplab.com/Tests/Pub/0020420'
		]
	},
	ferritin: {
		kind: 'mixed',
		ranges: [
			{
				ageTo: 0.077,
				low: 150,
				high: 973
			},
			{
				ageFrom: 0.077,
				ageTo: 0.5,
				low: 9,
				high: 580
			},
			{
				sex: 'male',
				ageFrom: 0.5,
				ageTo: 1,
				low: 9,
				high: 115
			},
			{
				sex: 'male',
				ageFrom: 1,
				ageTo: 3,
				low: 6,
				high: 70
			},
			{
				sex: 'male',
				ageFrom: 3,
				ageTo: 6,
				low: 12,
				high: 71
			},
			{
				sex: 'male',
				ageFrom: 6,
				ageTo: 10,
				low: 15,
				high: 81
			},
			{
				sex: 'male',
				ageFrom: 10,
				ageTo: 15,
				low: 14,
				high: 101
			},
			{
				sex: 'male',
				ageFrom: 15,
				ageTo: 20,
				low: 21,
				high: 173
			},
			{
				sex: 'male',
				ageFrom: 20,
				ageTo: 60,
				low: 30,
				high: 400
			},
			{
				sex: 'male',
				ageFrom: 60,
				low: 31,
				high: 409
			},
			{
				sex: 'female',
				ageFrom: 0.5,
				ageTo: 1,
				low: 10,
				high: 194
			},
			{
				sex: 'female',
				ageFrom: 1,
				ageTo: 3,
				low: 7,
				high: 81
			},
			{
				sex: 'female',
				ageFrom: 3,
				ageTo: 6,
				low: 12,
				high: 74
			},
			{
				sex: 'female',
				ageFrom: 6,
				ageTo: 10,
				low: 13,
				high: 92
			},
			{
				sex: 'female',
				ageFrom: 10,
				ageTo: 15,
				low: 14,
				high: 101
			},
			{
				sex: 'female',
				ageFrom: 15,
				ageTo: 17,
				low: 4,
				high: 114
			},
			{
				sex: 'female',
				ageFrom: 17,
				ageTo: 60,
				low: 13,
				high: 150
			},
			{
				sex: 'female',
				ageFrom: 60,
				low: 11,
				high: 328
			}
		],
		note: 'The bands are population intervals, but their lower limits are poor at catching iron deficiency. From 6 months they follow the Roche-based ranges the US lab ARUP lists, with adult women 13–150 and men 30–400 and separate bands from 60. The two bands under 6 months come from Mayo Clinic and could not be checked against a primary source. WHO 2020 uses below 12 µg/L (under 5 years) or 15 (from 5 years) for iron deficiency, and below 30 or 70 with inflammation; many clinicians use below 30 in adults. Infection, inflammation, liver disease, alcohol and obesity raise ferritin, so a normal value can hide iron deficiency; it falls in pregnancy. Synlab CZ (Abbott) prints men 21.8–274.7, women 4.6–204.',
		sources: [
			'https://ltd.aruplab.com/Tests/Pub/0070065',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d',
			'https://iris.who.int/server/api/core/bitstreams/ccf25949-dfa7-4409-8b86-ade1a48dbd8f/content',
			'Mayo Clinic Laboratories FERR1 (Roche Elecsys; Snozek CMH et al., Updated ferritin reference intervals for the Roche Elecsys immunoassay, Clin Biochem 2021;87:100-103): 0-4 wk 150-973, 5 wk-5 mo 9-580, male 6 mo-9 y 6-111, 10-17 y 15-201, >=18 y 31-409; female 6 mo-17 y 8-115, 18-50 y 6-175, >=51 y 11-328 µg/L. https://www.mayocliniclabs.com/test-catalog/overview/619953',
			'Roche Elecsys Ferritin package insert, adults: men 30-400, women 13-150 µg/L (the range used by most Czech/German labs)',
			'WHO 2020 guideline on use of ferritin concentrations to assess iron status: iron deficiency if ferritin <12 µg/L (children <5 y) or <15 µg/L (>=5 y) in apparently healthy people; <30 and <70 µg/L respectively with infection/inflammation. https://www.who.int/publications/i/item/9789240000124',
			'ARUP Laboratories, Ferritin (0070065), intervals effective 2022-02-22: https://ltd.aruplab.com/Tests/Pub/0070065',
			'WHO guideline on use of ferritin concentrations (2020), Table 1, PDF: https://iris.who.int/server/api/core/bitstreams/ccf25949-dfa7-4409-8b86-ade1a48dbd8f/content'
		]
	},
	transferrin: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.172,
				low: 1.04,
				high: 2.24
			},
			{
				ageFrom: 0.172,
				ageTo: 1,
				low: 1.07,
				high: 3.24
			},
			{
				ageFrom: 1,
				ageTo: 19,
				low: 2.2,
				high: 3.37
			},
			{
				ageFrom: 19,
				low: 2.0,
				high: 3.6
			}
		],
		note: "Adults use the European Roche range 2.0–3.6 g/L, which Synlab CZ also prints; other labs use about 1.74–3.82. Children's bands are converted from a US children's hospital table (Children's Minnesota) that does not name its platform, and could not be checked against the primary source. Transferrin rises in iron deficiency, in pregnancy and with the pill or HRT, and falls in inflammation, liver disease and malnutrition.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=T&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=26d02506d1e7e06edd653a4366b21c1d',
			"Children's Minnesota laboratory manual, Transferrin (immunoturbidimetric): 0-<9 wk 104-224, 9 wk-<1 y 107-324, 1-<19 y 220-337 mg/dL. https://www.childrensmn.org/Manuals/Lab/chemistry/transferrin.pdf",
			'Roche Tina-quant Transferrin ver.2 package insert, adults 2.0-3.6 g/L (current catalogue value)',
			'Synlab CZ laboratory handbook, Transferin 2.0-3.6 g/L: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=T&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=26d02506d1e7e06edd653a4366b21c1d'
		]
	},
	tsat: {
		kind: 'population',
		ranges: [
			{
				ageTo: 1,
				low: 4.1,
				high: 59
			},
			{
				ageFrom: 1,
				ageTo: 14,
				low: 6.5,
				high: 39
			},
			{
				sex: 'female',
				ageFrom: 14,
				ageTo: 19,
				low: 5.2,
				high: 44
			},
			{
				sex: 'male',
				ageFrom: 14,
				ageTo: 19,
				low: 9.6,
				high: 58
			},
			{
				sex: 'female',
				ageFrom: 19,
				low: 20,
				high: 50
			},
			{
				sex: 'male',
				ageFrom: 19,
				low: 20,
				high: 50
			}
		],
		note: "Children's bands are CALIPER (Abbott Architect), with lower values in girls from 14; the adult band starts at 19 to join them. The adult 20–50 % for both sexes is what Synlab CZ and ARUP print. TSAT is calculated from serum iron and transferrin (or TIBC), so it swings with serum iron (time of day, meals). Common decision limits: below 16–20 % is commonly read as a sign of iron deficiency, and fasting values above 45 % (women) or 50 % (men) should prompt testing for haemochromatosis (EASL 2022).",
		sources: [
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC5387701/',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=S&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=a0d17951dff22807cda1d87075b97f2b',
			'https://ltd.aruplab.com/Tests/Pub/0020420',
			'Higgins V, Chan MK, Adeli K. Pediatric reference intervals for transferrin saturation in the CALIPER cohort of healthy children and adolescents. EJIFCC 2017;28(1):77-84 (3 age partitions plus a sex partition; numeric limits not obtained)',
			'Higgins V, Chan MK, Adeli K. EJIFCC 2017;28:77-84 (CALIPER TSAT), full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC5387701/',
			'Synlab CZ laboratory handbook, Saturace transferinu 20-50%: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=S&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=a0d17951dff22807cda1d87075b97f2b',
			'ARUP Iron and Iron Binding Capacity (0020420), transferrin saturation 20-50%: https://ltd.aruplab.com/Tests/Pub/0020420'
		]
	},
	vitamin_d: {
		kind: 'decision',
		ranges: [
			{
				low: 50,
				high: 250
			}
		],
		note: 'This is a decision limit, not a population interval. The lower limit 50 nmol/L is the European (EFSA) and IOM threshold, at which practically everyone has enough; below 30 is deficiency by all sources. Czech labs still print 75 as the lower limit (Synlab CZ 75–250), from an older Endocrine Society guideline whose 2024 update dropped it, so a value of 50–75 may be flagged on the report but not here. The upper limit 250 is a common lab toxicity warning; IOM notes possible harm above 125. Levels are lowest in late winter in Central Europe, and immunoassays differ by up to about 20 % from LC-MS/MS. ng/mL × 2.496 = nmol/L.',
		sources: [
			'https://www.ncbi.nlm.nih.gov/books/NBK56050/',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=V&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=a2492ff16b52477d86d4ee9d2088edb6',
			'https://ltd.aruplab.com/Tests/Pub/0080379',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC12103718/',
			'Institute of Medicine (US) 2011, Dietary Reference Intakes for Calcium and Vitamin D: >=50 nmol/L covers needs of 97.5% of the population; <30 nmol/L risk of deficiency; >125 nmol/L possible adverse effects',
			'EFSA NDA Panel 2016, Dietary reference values for vitamin D, EFSA J 14(10):4547: 50 nmol/L as target for setting intakes. https://doi.org/10.2903/j.efsa.2016.4547',
			'Holick MF et al. Endocrine Society guideline 2011, J Clin Endocrinol Metab 96:1911-1930: deficiency <50, insufficiency 52.5-72.5, sufficiency >=75 nmol/L; safe up to 250 nmol/L',
			'Demay MB et al. Endocrine Society guideline 2024, J Clin Endocrinol Metab 109:1907-1947: no longer endorses the 75 nmol/L target or the deficiency/insufficiency/sufficiency categories, and replaces the 2011 guideline. https://www.endocrine.org/clinical-practice-guidelines/vitamin-d-for-prevention-of-disease',
			'IOM 2011 DRI report, Summary, NCBI Bookshelf: https://www.ncbi.nlm.nih.gov/books/NBK56050/',
			'Synlab CZ laboratory handbook, Vitamin D total 75-250 nmol/L: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=V&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=a2492ff16b52477d86d4ee9d2088edb6'
		]
	},
	vitamin_b12: {
		kind: 'population',
		ranges: [
			{
				ageTo: 1,
				low: 124,
				high: 1236
			},
			{
				ageFrom: 1,
				ageTo: 12,
				low: 261,
				high: 1180
			},
			{
				ageFrom: 12,
				ageTo: 19,
				low: 199,
				high: 835
			},
			{
				ageFrom: 19,
				low: 145,
				high: 569
			}
		],
		note: "Children have much higher B12 than adults, so children's bands use CALIPER values as a UK NHS trust prints them; they could not be checked against the primary source. The adult 145–569 is the Roche manufacturer interval; Synlab CZ (Abbott) prints 138–652. NICE (2024) treats adult values of 133–258 as indeterminate and below 133 as confirmed deficiency, so a value just above the lower limit does not exclude deficiency. Values fall in pregnancy and with metformin or PPIs; recent supplements or injections push them above the upper limit. People of Black ethnicity may have higher B12. pg/mL × 0.738 = pmol/L.",
		sources: [
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC11838714/',
			'https://www.nice.org.uk/guidance/ng239/chapter/Recommendations',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=V&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=a2492ff16b52477d86d4ee9d2088edb6',
			'https://ltd.aruplab.com/Tests/Pub/0070160',
			'CALIPER paediatric database, vitamin B12 (<1 y 124-1236, 1-<12 y 261-1180, 12-<19 y 199-835 pmol/L), as adopted by Maidstone & Tunbridge Wells NHS Trust, Biochemistry Paediatric Reference Ranges (certified 2024-08-20): https://www.mtw.nhs.uk/wp-content/uploads/2026/04/Biochemistry-Paediatric-Reference-Ranges.docx',
			'Roche Elecsys Vitamin B12 II package insert, adults 145-569 pmol/L (197-771 pg/mL) (current catalogue value)',
			'NICE NG239 (2024) Vitamin B12 deficiency in over 16s: total B12 <133 pmol/L (180 ng/L) confirmed deficiency, 133-258 pmol/L indeterminate, >258 pmol/L deficiency unlikely; active B12 (holoTC) <25 / 25-70 / >70 pmol/L. https://www.nice.org.uk/guidance/ng239',
			'Devalia V et al. BSH guideline on cobalamin and folate disorders. Br J Haematol 2014;166:496-513 (cut-off <148 pmol/L / 200 ng/L)',
			'Roche manufacturer interval 145-569 pmol/L quoted in a Spanish Roche cobas big-data reference-interval study: https://pmc.ncbi.nlm.nih.gov/articles/PMC11838714/'
		]
	},
	folate: {
		kind: 'population',
		ranges: [
			{
				low: 8.8
			}
		],
		note: 'Lower limit only: 8.8 nmol/L is the re-standardised Roche limit used by German labs, which give no upper limit because high folate from supplements or fortified food is not toxic. This limit could not be checked against the primary source. Older reports often use 10, and Synlab CZ (Abbott) prints 7.0–46.4. WHO treats below 10 as possible and below 6.8 as definite deficiency. Children have higher folate that falls with age, so the adult limit is conservative for them. Serum folate reflects recent intake, so a sample taken after a folate-rich meal or supplement reads high.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC11838714/',
			'https://ltd.aruplab.com/Tests/Pub/0070070',
			'Roche Elecsys Folate III (re-standardised 2016) package insert: European lower reference limit 8.83 nmol/L (3.89 µg/L), previously 10.4 nmol/L (4.6 µg/L); cited in CCLM 2025, https://www.degruyterbrill.com/document/doi/10.1515/cclm-2025-0723/html',
			'Universitätsklinikum Ulm, Folsäure (Roche cobas): >8.8 nmol/L, no upper reference limit needed. https://www.uniklinik-ulm.de/fileadmin/default/09_Sonstige/Klinische-Chemie/Seiteninhalte/Seiteninhalte_F/Folsaeure_FB-PAE_6_FOLS_OE.pdf',
			'WHO eCatalogue of micronutrient indicators: serum folate <10 nmol/L (4 ng/mL) possible deficiency (homocysteine-based), <6.8 nmol/L (3 ng/mL) deficiency (macrocytic anaemia), all ages. https://extranet.who.int/indcat/TemplateView.aspx?id=32',
			'Ridefelt P et al. Pediatric reference intervals for serum folate and cobalamin based on a European population (LIFE Child, Roche cobas). Scand J Clin Lab Invest 2024;84(2):104-108 (numbers not obtained)',
			'Synlab CZ laboratory handbook, Foláty 7.0-46.4 nmol/L (Abbott): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d',
			'Spanish Roche Elecsys Folate III indirect reference interval 4.5-38.4 nmol/L: https://pmc.ncbi.nlm.nih.gov/articles/PMC11838714/'
		]
	},
	crp: {
		kind: 'population',
		ranges: [
			{
				high: 5
			}
		],
		note: 'Upper limit only: below 5 mg/L, the limit Roche, Synlab CZ and ARUP use, for children as well as adults. Some labs, especially with older methods, use 10. High-sensitivity CRP categories for heart risk (below 1, 1–3, above 3) use the same test but apply only when someone is not acutely ill. Healthy newborns have a natural CRP rise in the first 2–3 days, so a mild rise then is expected. CRP also rises slightly with age, obesity, smoking, the pill and pregnancy.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=C&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=bcb2002bba8150c9a0391c3be49bc43f',
			'https://ltd.aruplab.com/Tests/Pub/0050180',
			'Roche cobas CRP4 (Tina-quant C-Reactive Protein IV) package insert: adults <5 mg/L; the common Czech/German lab limit',
			'Pearson TA et al. AHA/CDC scientific statement on markers of inflammation and cardiovascular disease. Circulation 2003;107:499-511 (hs-CRP <1 low, 1-3 average, >3 mg/L high cardiovascular risk)',
			'Synlab CZ laboratory handbook, CRP <5.0 mg/L: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=C&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=bcb2002bba8150c9a0391c3be49bc43f',
			'ARUP C-Reactive Protein (0050180), <0.5 mg/dL: https://ltd.aruplab.com/Tests/Pub/0050180'
		]
	},
	esr: {
		kind: 'population',
		ranges: [
			{
				ageFrom: 0.077,
				ageTo: 18,
				high: 10
			},
			{
				sex: 'female',
				ageFrom: 18,
				ageTo: 50,
				high: 20
			},
			{
				sex: 'male',
				ageFrom: 18,
				ageTo: 50,
				high: 15
			},
			{
				sex: 'female',
				ageFrom: 50,
				ageTo: 70,
				high: 30
			},
			{
				sex: 'male',
				ageFrom: 50,
				ageTo: 70,
				high: 20
			},
			{
				sex: 'female',
				ageFrom: 70,
				high: 40
			},
			{
				sex: 'male',
				ageFrom: 70,
				high: 35
			}
		],
		note: 'Upper limit only, for the Westergren method and automated methods calibrated to it. The adult bands up to 70 match what Synlab CZ prints. The 70+ band uses the UK Miller age formula at 70 (men 35, women 40); the formula keeps rising with age, while a Norwegian population study gives much lower limits, so treat 70+ as generous. The child limit of 10 is common practice (some labs use 13); it and the 70+ band could not be checked against a primary source. No band is given for the first 4 weeks. Some automated methods use quite different limits. Anaemia, pregnancy and menstruation raise ESR.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=S&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=a0d17951dff22807cda1d87075b97f2b',
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC1546487/',
			'ICSH review of the measurement of the ESR, Jou JM et al., Int J Lab Hematol 2011;33:125-132 (Westergren reference method; upper limits <50 y men 15 / women 20, >50 y men 20 / women 30 mm/h); same table in Brigden ML, Am Fam Physician 1999;60:1443. https://www.aafp.org/afp/1999/1001/p1443',
			'Miller A, Green M, Robinson D. Simple rule for calculating normal erythrocyte sedimentation rate. BMJ 1983;286:266: upper limit about age/2 (men), (age+10)/2 (women)',
			'Wetteland P et al. Population-based erythrocyte sedimentation rates in 3910 subjectively healthy Norwegian adults. J Intern Med 1996;240:125-131 (upper limits men 12/14/19, women 18/21/23 mm/h at 20/55/90 y)',
			'Harriet Lane Handbook / common paediatric practice: children <=10 mm/h; newborn 0-2 mm/h',
			'Synlab CZ laboratory handbook, Sedimentace erytrocytů (ESRi, ESR): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=S&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=a0d17951dff22807cda1d87075b97f2b'
		]
	},
	inr: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.083,
				low: 0.8,
				high: 1.5
			},
			{
				ageFrom: 0.083,
				ageTo: 0.5,
				low: 0.8,
				high: 1.4
			},
			{
				ageFrom: 0.5,
				low: 0.8,
				high: 1.2
			}
		],
		note: "All bands are the Czech Haematology Society (ČHS ČLS JEP) intervals as Synlab CZ prints them: newborns and young infants run slightly higher, and from 6 months the adult 0.8–1.2 applies. People taking warfarin or another vitamin K antagonist have a target of 2.0–3.0 (2.5–3.5 for some mechanical valves), so their results will show as out of range. INR depends on the reagent, so the lab's printed range comes first.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=P&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=4ba26c85d92118bbb7b94b0acac9f832',
			'North Bristol NHS Trust (Severn Pathology), Reference Ranges for Coagulation Tests: INR 0.8-1.2 for all ages, paediatric bands adapted from Toulon et al. 2016 Thromb Haemost (European multicentre): https://www.nbt.nhs.uk/sites/default/files/document/Reference%20Ranges%20for%20Coagulation%20Tests.pdf',
			'Monagle P et al. Developmental haemostasis. Thromb Haemost 2006;95:362-72 (neonatal INR day 1-3 about 1.05-1.35, 1 month-1 year up to about 1.22): https://doi.org/10.1160/TH05-01-0047',
			'Capillary point-of-care INR in 488 healthy term neonates, 95% interval 0.90-1.30 (BMC Pediatr 2014;14:179): https://link.springer.com/doi/10.1186/1471-2431-14-179',
			'Czech Society of Haematology (ČHS ČLS JEP) recommendation, as published in the Synlab CZ handbook (Protrombinový test): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=P&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=4ba26c85d92118bbb7b94b0acac9f832'
		]
	},
	aptt: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.077,
				low: 28,
				high: 55
			},
			{
				ageFrom: 0.077,
				ageTo: 1,
				low: 25,
				high: 41
			},
			{
				ageFrom: 1,
				ageTo: 6,
				low: 24,
				high: 39
			},
			{
				ageFrom: 6,
				ageTo: 11,
				low: 27,
				high: 39
			},
			{
				ageFrom: 11,
				low: 25,
				high: 37
			}
		],
		note: "Results depend heavily on the reagent and analyser, so seconds from one lab do not carry over to another and the lab's printed range comes first. The bands follow a UK table (North Bristol NHS, based on Toulon), adults 25–37 s, with the newborn upper limit raised to 55 s because aPTT is longest in the first week (Andrew; Williams); they could not be checked against the primary sources. Children often run a few seconds longer than adults. Czech labs report aPTT as a ratio instead of seconds; a ratio cannot be converted to seconds, so those readings are kept as the separate aPTT ratio test. Heparin prolongs aPTT on purpose.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=A&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=f0574737a559d36e88c99b17cb1d12fc',
			'North Bristol NHS Trust (Severn Pathology), Reference Ranges for Coagulation Tests (0-28 d 28-46 s, 1-11 mo 25-41 s, 1-5 y 24-39 s, 6-10 y 27-39 s, adult 25-37 s): https://www.nbt.nhs.uk/sites/default/files/document/Reference%20Ranges%20for%20Coagulation%20Tests.pdf',
			'Toulon P et al. Age dependency for coagulation parameters in paediatric populations. Thromb Haemost 2016;116:9-16',
			'Andrew M et al. Development of the human coagulation system in the full-term infant. Blood 1987;70:165-72 (aPTT day 1 mean 42.9 s, adult values reached by about 6 months): https://ashpublications.org/blood/article/70/1/165/165732',
			'Peterborough Pathology coagulation screen (citing Williams et al.): full term birth-5 days 33-55 s: http://www.pch-pathlab.com/cms/?q=node%2F449',
			'Monagle P et al. Thromb Haemost 2006;95:362-72: https://doi.org/10.1160/TH05-01-0047',
			'Czech Society of Haematology (ČHS ČLS JEP) aPTT ratio intervals, Synlab CZ handbook: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=A&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=f0574737a559d36e88c99b17cb1d12fc'
		]
	},
	aptt_ratio: {
		kind: 'population',
		ranges: [
			{
				ageTo: 0.077,
				low: 0.8,
				high: 1.5
			},
			{
				ageFrom: 0.077,
				ageTo: 1,
				low: 0.8,
				high: 1.3
			},
			{
				ageFrom: 1,
				ageTo: 11,
				low: 0.8,
				high: 1.2
			},
			{
				ageFrom: 11,
				ageTo: 16,
				low: 0.8,
				high: 1.3
			},
			{
				ageFrom: 16,
				low: 0.8,
				high: 1.2
			}
		],
		note: "The patient's clotting time divided by that of the lab's normal plasma, so it carries over between labs better than seconds do. Bands are the Czech Haematology Society's, as Synlab CZ prints them: 0.8–1.5 in the first 4 weeks, 0.8–1.3 to age 1 and again from 11 to 16, and 0.8–1.2 otherwise. Heparin and direct thrombin inhibitors lengthen it on purpose, as do missing clotting factors, liver disease and vitamin K deficiency; the contraceptive pill and oestrogen can shorten it. It is not used to monitor low-molecular-weight heparin.",
		sources: [
			'Synlab CZ laboratory handbook, Aktivovaný parciální tromboplastinový test APTT, reference limits per the current Czech Society of Haematology (ČHS ČLS JEP) recommendation: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody'
		]
	},
	fibrinogen: {
		kind: 'population',
		ranges: [
			{
				ageTo: 1,
				low: 1.5,
				high: 3.4
			},
			{
				ageFrom: 1,
				ageTo: 6,
				low: 1.7,
				high: 4.0
			},
			{
				ageFrom: 6,
				ageTo: 11,
				low: 1.55,
				high: 4.0
			},
			{
				ageFrom: 11,
				ageTo: 16,
				low: 1.55,
				high: 4.5
			},
			{
				ageFrom: 16,
				ageTo: 18,
				low: 1.6,
				high: 4.2
			},
			{
				ageFrom: 18,
				low: 1.8,
				high: 4.2
			}
		],
		note: 'Clauss method. All bands are the Czech Haematology Society (ČHS ČLS JEP) intervals as Synlab CZ prints them; the adult 1.8–4.2 g/L is wider than some UK labs (2.0–4.0) and narrower than others (1.7–4.5). In the first week newborns can reach about 4.6 g/L, above the Czech infant band (Andrew). Fibrinogen is an acute-phase protein, so infection or inflammation raises it. It also rises by about 0.1 g/L per decade in older adults and in pregnancy, up to 4–6 g/L in the third trimester; smoking and oral oestrogen raise it too.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d',
			'Andrew M et al. Blood 1987;70:165-72 (term infants: day 1 2.83 g/L, range 1.67-3.99; day 5 1.62-4.62; day 30 1.62-3.78; day 90 1.50-3.79; day 180 1.50-3.87): https://ashpublications.org/blood/article/70/1/165/165732',
			'Andrew M et al. Maturation of the hemostatic system during childhood. Blood 1992;80:1998-2005 (1-5 y 1.70-4.05; 6-10 y 1.57-4.00; 11-16 y 1.54-4.48): https://doi.org/10.1182/blood.V80.8.1998.1998',
			'Monagle P et al. Thromb Haemost 2006;95:362-72 (1-5 y 1.62-4.01; 6-10 y 1.99-4.09; 11-16 y 2.12-4.33; adult 1.9-4.3): https://doi.org/10.1160/TH05-01-0047',
			'North Bristol NHS Trust Clauss fibrinogen adult 2.0-4.0 g/L: https://www.nbt.nhs.uk/severn-pathology/requesting/test-information/clauss-fibrinogen',
			'Czech Society of Haematology (ČHS ČLS JEP) recommendation, Synlab CZ handbook (Fibrinogen): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=F&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=38e197e486ec84755ad4f57ba0f8ba8d'
		]
	},
	d_dimer: {
		kind: 'mixed',
		ranges: [
			{
				ageTo: 0.083,
				high: 2.5
			},
			{
				ageFrom: 0.083,
				ageTo: 60,
				high: 0.5
			},
			{
				ageFrom: 60,
				ageTo: 70,
				high: 0.6
			},
			{
				ageFrom: 70,
				ageTo: 80,
				high: 0.7
			},
			{
				ageFrom: 80,
				high: 0.8
			}
		],
		note: 'Assumes mg/L FEU; DDU results are about half the FEU value, and ng/mL or µg/L must be divided by 1000. The bands follow the Czech Haematology Society (ČHS ČLS JEP) scheme as Synlab CZ prints it: up to 2.5 in the first month, then 0.5, and after 50 an age-adjusted cut-off of age × 0.01, stepped here by decade (so slightly stricter within each decade) and stopping at 0.8 from 80. For adults this is a decision cut-off used to help exclude a blood clot when clinical probability is not high, not a population interval. D-dimer rises in pregnancy (often above 1 by the third trimester), after surgery, and with infection, cancer and age. Results are assay-specific.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=D&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=5fa3754624019214421ad4cee0383885',
			'Righini M et al. Age-adjusted D-dimer cutoff levels to rule out pulmonary embolism: the ADJUST-PE study. JAMA 2014;311:1117-24: https://cris.maastrichtuniversity.nl/en/publications/age-adjusted-d-dimer-cutoff-levels-to-rule-out-pulmonary-embolism/',
			'Douma RA et al. BMJ 2010;340:c1475 (derivation of age x 10 ug/L): https://www.bmj.com/content/340/bmj.c1475.abstract',
			'Konstantinides SV et al. 2019 ESC Guidelines on acute pulmonary embolism, Eur Heart J 2020;41:543-603 (age-adjusted cut-off, class IIa)',
			'North West London Pathology D-dimer paediatric ranges in ng/mL FEU, from Monagle et al. 2006 (day 0-1 410-2470; day 2-3 580-2740; to 1 y 110-420; 1-5 y 90-530; 6-10 y 100-560; 11-16 y 160-390): https://www.nwlpathology.nhs.uk/tests-database/d-dimer/',
			'D-dimer reference intervals in healthy term newborns, days 1-28: 0.25-2.81 mg/L (Placenta 2022): https://pubmed.ncbi.nlm.nih.gov/35810118',
			'Czech Society of Haematology (ČHS ČLS JEP) recommendation, Synlab CZ handbook (D-dimery): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=D&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=5fa3754624019214421ad4cee0383885'
		]
	},
	testosterone: {
		kind: 'population',
		ranges: [
			{
				sex: 'male',
				ageTo: 0.083,
				low: 2.6,
				high: 13.9
			},
			{
				sex: 'male',
				ageFrom: 0.083,
				ageTo: 0.5,
				low: 0.49,
				high: 12.6
			},
			{
				sex: 'male',
				ageFrom: 0.5,
				ageTo: 2,
				high: 1.28
			},
			{
				sex: 'male',
				ageFrom: 2,
				ageTo: 4,
				high: 0.52
			},
			{
				sex: 'male',
				ageFrom: 4,
				ageTo: 6,
				high: 0.66
			},
			{
				sex: 'male',
				ageFrom: 6,
				ageTo: 8,
				high: 0.45
			},
			{
				sex: 'male',
				ageFrom: 8,
				ageTo: 10,
				low: 0.07,
				high: 0.28
			},
			{
				sex: 'male',
				ageFrom: 10,
				ageTo: 12,
				low: 0.07,
				high: 5.73
			},
			{
				sex: 'male',
				ageFrom: 12,
				ageTo: 14,
				low: 0.1,
				high: 21.5
			},
			{
				sex: 'male',
				ageFrom: 14,
				ageTo: 16,
				low: 1.08,
				high: 25.4
			},
			{
				sex: 'male',
				ageFrom: 16,
				ageTo: 18,
				low: 5.48,
				high: 28.7
			},
			{
				sex: 'male',
				ageFrom: 18,
				ageTo: 51,
				low: 8.64,
				high: 29.0
			},
			{
				sex: 'male',
				ageFrom: 51,
				low: 6.68,
				high: 25.7
			},
			{
				sex: 'female',
				ageTo: 0.083,
				low: 0.69,
				high: 2.22
			},
			{
				sex: 'female',
				ageFrom: 0.083,
				ageTo: 0.5,
				high: 0.69
			},
			{
				sex: 'female',
				ageFrom: 0.5,
				ageTo: 2,
				high: 0.31
			},
			{
				sex: 'female',
				ageFrom: 2,
				ageTo: 4,
				high: 0.69
			},
			{
				sex: 'female',
				ageFrom: 4,
				ageTo: 6,
				high: 1.04
			},
			{
				sex: 'female',
				ageFrom: 6,
				ageTo: 8,
				high: 0.24
			},
			{
				sex: 'female',
				ageFrom: 8,
				ageTo: 10,
				low: 0.03,
				high: 0.38
			},
			{
				sex: 'female',
				ageFrom: 10,
				ageTo: 12,
				low: 0.1,
				high: 1.11
			},
			{
				sex: 'female',
				ageFrom: 12,
				ageTo: 14,
				low: 0.21,
				high: 1.74
			},
			{
				sex: 'female',
				ageFrom: 14,
				ageTo: 16,
				low: 0.21,
				high: 1.8
			},
			{
				sex: 'female',
				ageFrom: 16,
				ageTo: 18,
				low: 0.31,
				high: 2.01
			},
			{
				sex: 'female',
				ageFrom: 18,
				ageTo: 21,
				low: 0.22,
				high: 2.9
			},
			{
				sex: 'female',
				ageFrom: 21,
				ageTo: 51,
				low: 0.29,
				high: 1.67
			},
			{
				sex: 'female',
				ageFrom: 51,
				low: 0.1,
				high: 1.42
			}
		],
		note: "Children's bands are US ARUP LC-MS/MS age bands, converted from ng/dL (× 0.0347). They are age bands, not puberty stages, and puberty timing varies widely, so a 12–14-year-old can sit anywhere from child to adult values; boys also have a short peak at 1–3 months. Adult bands are the Roche Elecsys immunoassay ranges Synlab CZ prints. In men, below about 8–9 nmol/L is low and 8–12 is borderline (EAU and Endocrine Society decision levels, read alongside symptoms). Sample in the morning (7–11 am), fasting: levels can be 20–30 % lower later in the day. Immunoassays are inaccurate at the low levels in women and children. Oral contraceptives lower women's levels and PCOS raises them.",
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=T&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=26d02506d1e7e06edd653a4366b21c1d',
			'https://ltd.aruplab.com/Tests/Pub/0081058',
			'Roche Elecsys Testosterone II package insert, quoted by York and Scarborough Teaching Hospitals NHS (men 20-49 y 8.64-29.0, men >=50 y 6.68-25.7, women 20-49 y up to 1.67, women >=50 y up to 1.42 nmol/L): https://www.yorkhospitals.nhs.uk/our-services/organdonation/a-z-of-services/laboratory-medicine/test-directory/clinical-biochemistry/testosterone/',
			'Konforte D et al. Complex biological pattern of fertility hormones in children and adolescents (CALIPER). Clin Chem 2013;59:1215-27: https://doi.org/10.1373/clinchem.2013.204123',
			'Bhasin S et al. Testosterone therapy in men with hypogonadism: Endocrine Society guideline. J Clin Endocrinol Metab 2018;103:1715-44 (harmonised adult male range 264-916 ng/dL = 9.2-31.8 nmol/L, Travison 2017)',
			'Synlab CZ laboratory handbook, Testosteron (Roche-type adult intervals): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=T&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=26d02506d1e7e06edd653a4366b21c1d',
			'ARUP Testosterone (Adult Females, Children...) LC-MS/MS (0081058), paediatric age and Tanner intervals: https://ltd.aruplab.com/Tests/Pub/0081058'
		]
	},
	cortisol: {
		kind: 'population',
		ranges: [
			{
				ageFrom: 0.083,
				ageTo: 1,
				low: 127,
				high: 635
			},
			{
				ageFrom: 1,
				ageTo: 13,
				low: 60,
				high: 353
			},
			{
				ageFrom: 13,
				ageTo: 16,
				low: 84,
				high: 472
			},
			{
				ageFrom: 16,
				ageTo: 18,
				low: 104,
				high: 535
			},
			{
				ageFrom: 18,
				low: 133,
				high: 537
			}
		],
		note: "Cortisol depends strongly on time of day. The adult 133–537 is the Roche Cortisol II range for a morning sample (6–10 am, central 95 %); an afternoon or evening sample is normally much lower (4–8 pm about 68–327), so comparing it with this range is misleading. Children's bands are CALIPER (not strictly morning samples), and 1–12 months uses a US (ARUP) LC-MS/MS morning range. There is no band for the first month: newborns have low cortisol and no day-night rhythm yet. Other assays differ (Synlab CZ, on Abbott, prints 102–536). Pregnancy and oral oestrogen (the pill, HRT) can raise total cortisol 2–3 times; prednisolone interferes with immunoassays and dexamethasone suppresses cortisol.",
		sources: [
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC7271758/',
			'https://ltd.aruplab.com/Tests/Pub/0070030',
			'https://ltd.aruplab.com/Tests/Pub/2003250',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=K&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=df50e5bddd843267af20b7f60e9b7dff',
			'Roche Elecsys Cortisol II, FDA 510(k) K152227 decision summary and package insert: morning 6-10 am 133-537 nmol/L (2.5th-97.5th percentile, n=296), afternoon 4-8 pm 68.2-327 nmol/L; 5th-95th percentile 166-507 / 73.8-291: https://www.accessdata.fda.gov/cdrh_docs/reviews/K152227.pdf',
			'Vogeser M et al. Multicenter performance evaluation of a second generation cortisol assay. Clin Chem Lab Med 2017;55:826-35: https://dx.doi.org/10.1515/cclm-2016-0400',
			'CALIPER cortisol intervals (1-<13 y 60.4-353.0; 13-<16 y 83.6-472.0; 16-<18 y 104.0-535.0 nmol/L) as tabulated and verified in Croatian children: Zrinski Topic R, Lenicek Krleza J. Biochem Med 2020;30:020710: https://www.biochemia-medica.com/en/journal/30/2/10.11613/BM.2020.020710',
			'CALIPER cortisol intervals, Croatian verification (Biochem Med 2020), full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC7271758/',
			'ARUP Cortisol by LC-MS/MS (2003250), paediatric AM intervals: https://ltd.aruplab.com/Tests/Pub/2003250',
			'ARUP Cortisol, Serum (0070030) immunoassay AM/PM intervals: https://ltd.aruplab.com/Tests/Pub/0070030'
		]
	},
	psa: {
		kind: 'population',
		ranges: [
			{
				sex: 'male',
				ageFrom: 18,
				ageTo: 50,
				high: 2.5
			},
			{
				sex: 'male',
				ageFrom: 50,
				ageTo: 60,
				high: 3.5
			},
			{
				sex: 'male',
				ageFrom: 60,
				ageTo: 70,
				high: 4.5
			},
			{
				sex: 'male',
				ageFrom: 70,
				high: 6.5
			}
		],
		note: 'Men only; PSA is near zero in women and children. The bands are age-specific upper limits from Oesterling (healthy US men), the values Synlab CZ prints. European guidance for early detection is stricter: the EAU treats a PSA of 3 or more from age 50 as worth a urology assessment. A value inside these bands does not prove there is no cancer; the trend over time and free/total PSA say more. Ejaculation, cycling, prostate or urinary infection and catheterisation raise PSA for days to weeks. Finasteride and dutasteride roughly halve it, so double the value before comparing. 1 ng/mL = 1 µg/L.',
		sources: [
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=P&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=4ba26c85d92118bbb7b94b0acac9f832',
			'https://ltd.aruplab.com/Tests/Pub/0070121',
			'Oesterling JE et al. Serum prostate-specific antigen in a community-based population of healthy men: establishment of age-specific reference ranges. JAMA 1993;270:860-4 (40-49: 0-2.5; 50-59: 0-3.5; 60-69: 0-4.5; 70-79: 0-6.5 ng/mL)',
			'Mayo Clinic Laboratories PSAFT (age-specific upper limits incl. <40 y <=2.0 and >=80 y <=7.2 ng/mL): https://www.mayocliniclabs.com/test-catalog/overview/81944/prostate-specific-antigen-psa-total-and-free-serum',
			'Tyrol Prostate Cancer Early Detection Program (Austria): used the Oesterling cut-offs, later halved; updated age-adjusted cut-offs: https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0134134',
			'EAU-EANM-ESTRO-ESUR-ISUP-SIOG Guidelines on Prostate Cancer 2024 (PSA >=3 ng/mL as the usual trigger for risk assessment and MRI in early detection)',
			'Synlab CZ laboratory handbook, PSA celkové (age-specific): https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=P&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=4ba26c85d92118bbb7b94b0acac9f832'
		]
	},
	nt_probnp: {
		kind: 'mixed',
		ranges: [
			{
				ageTo: 0.083,
				high: 6500
			},
			{
				ageFrom: 0.083,
				ageTo: 0.25,
				high: 1000
			},
			{
				ageFrom: 0.25,
				ageTo: 1,
				high: 459
			},
			{
				ageFrom: 1,
				ageTo: 2,
				high: 380
			},
			{
				ageFrom: 2,
				ageTo: 3,
				high: 322
			},
			{
				ageFrom: 3,
				ageTo: 6,
				high: 296
			},
			{
				ageFrom: 6,
				ageTo: 10,
				high: 274
			},
			{
				ageFrom: 10,
				ageTo: 12,
				high: 218
			},
			{
				ageFrom: 12,
				ageTo: 14,
				high: 200
			},
			{
				ageFrom: 14,
				ageTo: 16,
				high: 152
			},
			{
				ageFrom: 16,
				ageTo: 18,
				high: 138
			},
			{
				ageFrom: 18,
				ageTo: 75,
				high: 125
			},
			{
				ageFrom: 75,
				high: 450
			}
		],
		note: 'Children: population upper limits (97.5th percentiles) on the Roche assay, from the LIFE Child study (Leipzig) from 3 months and from Nir under 3 months; values are very high in the first days of life and fall steeply over the first year. The bands under 3 months could not be checked against a primary source. Adults: decision limits, the manufacturer limits Synlab CZ prints. Below 125 makes heart failure unlikely outside an emergency (ESC 2021); from 75 years 450 is used so that healthy older people are not routinely flagged. Values are higher in women, with age, kidney disease and atrial fibrillation, and lower in obesity. BNP is a different test with different numbers. 1 pg/mL = 1 ng/L.',
		sources: [
			'https://pmc.ncbi.nlm.nih.gov/articles/PMC8916935/',
			'https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=N&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=c3fc94bda36649f45e8b0d7804213170',
			'https://www.escardio.org/Guidelines/Clinical-Practice-Guidelines/Acute-and-Chronic-Heart-Failure',
			'McDonagh TA et al. 2021 ESC Guidelines for the diagnosis and treatment of acute and chronic heart failure. Eur Heart J 2021;42:3599-726 (non-acute rule-out <125 pg/mL; acute rule-out <300 pg/mL)',
			'Bayes-Genis A et al. Practical algorithms for early diagnosis of heart failure and heart stress using NT-proBNP: HFA/ESC clinical consensus statement. Eur J Heart Fail 2023;25:1891-8 (non-acute rule-in <50 y 125, 50-75 y 250, >75 y 500 pg/mL; acute rule-in 450/900/1800): https://onlinelibrary.wiley.com/doi/10.1002/ejhf.3036',
			'Nir A et al. NT-pro-B-type natriuretic peptide in infants and children: reference values based on combined data from four studies. Pediatr Cardiol 2009;30:3-8 (Roche Elecsys; 97.5th percentiles as tabulated by University of Iowa: 0-30 d 263-6500, 1-11 mo 37-1000, 12-35 mo 39-675, 3-6 y 23-327, 7-14 y 10-242, 15-18 y 6-207 pg/mL): https://healthcare.uiowa.edu/Path_Handbook/Appendix/Heme/ex_peds_normals.html',
			'Roche Elecsys proBNP II package insert: upper reference limit 125 pg/mL under 75 y, 450 pg/mL at 75 y and over (as in current catalogue)',
			'LIFE Child study (Leipzig), age-dependent NT-proBNP percentiles in healthy children, full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC8916935/',
			'Synlab CZ laboratory handbook, NT-proBNP <125 / <450 ng/L at 75 y: https://www.synlab.cz/pro-lekare/humanni-medicina/laboratorni-metody?tx_ajlvz_parameter%5Babc%5D=N&tx_ajlvz_parameter%5Baction%5D=list&tx_ajlvz_parameter%5Bcontroller%5D=Parameter&cHash=c3fc94bda36649f45e8b0d7804213170',
			'2026 ESC Guidelines for the management of heart failure (published 2026-08-28): https://www.escardio.org/Guidelines/Clinical-Practice-Guidelines/Acute-and-Chronic-Heart-Failure'
		]
	}
};
