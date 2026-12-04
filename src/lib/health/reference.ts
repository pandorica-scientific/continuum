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
		note: 'Children: ČHS bands, which follow Nathan & Oski. Adults: UK Pathology Harmony 4.0–11.0 is used because it is the wider European interval. The Czech ČHS adult interval, which Czech labs print, is 4.0–10.0. The first-day upper limit (38) reflects the post-birth surge. Infection, stress, exercise, smoking, steroids and pregnancy raise WBC. Some healthy people of African ancestry run lower (benign ethnic neutropenia). Verification 2026-12: All child bands from 2 days on match the ČHS table as printed by synlab CZ. The first two bands (0-1 d 9-38, 1-2 d 9.4-34) were merged into 0-2 d 9.0-34, the widest combination of the two synlab ČHS tables; the 12-hour peak of 38 (Nathan & Oski) is not in ČHS. The adult band 4.0-11.0 is UK Pathology Harmony, which could not be opened (ČHS adult 4.0-10.0 confirmed; CALIPER 5-21 y 4.2-10.2).',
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
		note: "The lowest values are at 2–3 months, the physiological nadir. The sex split starts at 12 y. The ČHS adult band starts at 15 y. I could not confirm the male 12–15 y row (4.5–5.3) directly; it is taken from Nathan & Oski, whose female row matches ČHS. The previous catalogue's 12–18 values (F 3.8–5.1, M 4.1–5.5) were not from ČHS. Pregnancy lowers RBC by haemodilution. Verification 2026-12: All bands checked against the ČHS table printed by synlab CZ, including the male 12-15 y row (4.5-5.3), which is now confirmed. Corrected 1-2 months upper limit 5.4 -> 5.0.",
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
		note: 'Newborns start high, then Hb falls to a physiological nadir at 2–3 months (lower in preterm babies). Capillary heel-prick samples read higher than venous ones. Adults: UK Pathology Harmony intervals (F 115–165, M 130–180) are used because they are the wider European ones. Czech ČHS, which Czech labs print, uses F 120–160 and M 135–175. The WHO anaemia cut-offs are 120 (women) and 130 (men); 110 in pregnancy. CALIPER (Canada) puts lower limits in toddlers lower (about 99 g/L at 1–4 y) than ČHS (115 at 2–6 y). Older men run about 5 g/L lower (Beutler & Waalen 2006). Neither ČHS nor Harmony has an older-adult band, so none was added. Altitude and smoking raise Hb. Verification 2026-12: Child bands match ČHS (synlab CZ). Adult bands changed from UK Harmony (F 115-165, M 130-180, which could not be opened) to: low = WHO 2024 anaemia cut-offs (women 120, men 130), high = ČHS (F 160, M 175). ČHS itself uses M 135-175, so Czech reports flag men at 130-134 that WHO does not call anaemic. WHO 2024 child cut-offs: 6-23 months <105, 24-59 months <110, 5-11 y <115, 12-14 y <120; pregnancy <110 (2nd trimester <105).',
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
		note: 'Czech labs report haematocrit as a fraction (L/L, e.g. 0.45). Values here are ×100 for the % unit, so the importer must convert L/L to %. The age pattern follows Hb. UK labs vary (men up to 0.52–0.54); there is no harmonised UK value, so ČHS is kept for adults. Verification 2026-12: Every band matches the ČHS table printed by synlab CZ (PJ v10 2026 and Plzeň 2024).',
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
		note: 'Newborn red cells are large (MCV up to about 120 fL). MCV falls through infancy to a low of about 70 fL between 6 months and 2 y, then rises slowly to adult values. An adult cut-off applied to a toddler would wrongly flag microcytosis. Adults: ČHS 82–98. Many UK and international labs use 80–100. CALIPER infant (0–1 y) values are about 72–99 fL. Verification 2026-12: Every band matches the ČHS table printed by synlab CZ (PJ v10 2026 and Plzeň 2024).',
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
		note: 'Follows MCV: high at birth, lowest at 6 months–2 y. Paediatric rows are from ČHS / Nathan & Oski; the 0–3 d and 3 d–2 wk rows were confirmed directly in ČHS. Adults: ČHS 28–34. UK labs commonly use 27–32 or 27–33. Verification 2026-12: Every band matches the ČHS table printed by synlab CZ (PJ v10 2026 and Plzeň 2024).',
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
		note: 'Czech labs report MCHC in kg/L (0.320–0.360). Values here are ×1000 for g/L, and older reports in g/dL need ×10. MCHC varies little with age; it is the only red-cell index CALIPER did not need to split by age. Paediatric rows after 2 weeks are Nathan & Oski values ×10, the convention ČHS uses for its first two rows. A high MCHC is often a sample artefact (lipaemia, cold agglutinins). Verification 2026-12: Every band matches the ČHS table printed by synlab CZ (PJ v10 2026 and Plzeň 2024).',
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
		note: 'This is RDW-CV. RDW-SD (in fL) is a different measure; do not map it to this key. The value depends on the analyser. Neonates and young infants run higher than 14.5 because fetal and adult red cells mix; ČHS gives a single child band, so no neonatal band was added. A high RDW with low MCV suggests iron deficiency rather than thalassaemia trait. Verification 2026-12: Every band matches the ČHS table printed by synlab CZ (PJ v10 2026 and Plzeň 2024).',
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
		note: 'ČHS and UK Harmony agree on adults (150–400). Infants often run above 450 in the first months, so mild thrombocytosis in a baby is usually normal (CALIPER infant upper limits are higher). Term newborns can be slightly below 150 (the 5th percentile is about 120–125). Platelets fall gradually after about 60 y and are slightly higher in women; ČHS does not split by age or sex. A clumped EDTA sample can give a falsely low count. Verification 2026-12: Every band matches the ČHS table printed by synlab CZ (PJ v10 2026 and Plzeň 2024).',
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
		note: 'MPV depends strongly on the analyser: Sysmex reads higher than Beckman or Siemens, and MPV rises the longer the EDTA sample stands. ČHS gives 7.8–11.0 (Sysmex basis). The wider Czech hospital range, 7.8–12.8 (ÚVN Praha), is used so that healthy Sysmex results of 11–12.5 are not flagged. There is no reliable age or sex split. Treat this as indicative only. Verification 2026-12: Every band matches the ČHS table printed by synlab CZ (PJ v10 2026 and Plzeň 2024). synlab CZ prints 7.8-12.8 for all ages.',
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
		note: "Neutrophils dominate at birth, drop below lymphocytes from about 1 week until about 4–6 y (the 'physiological crossover'), then become dominant again. Rows confirmed in ČHS sources: 1–6 mo, 1–2, 2–4, 6–8, 10–15 y and adult. The other rows are rebuilt from the same ČHS rule (Nathan & Oski mean ±10 points) and cross-checked against the ČHS absolute counts. The first-day upper limit is 71 on one ČHS page and 78 on another; 78 is used. The % alone is less useful than the absolute count. Verification 2026-12: All bands now match ČHS as printed by synlab CZ; every row is confirmed, none rebuilt. Corrected 0-2 d upper 78 -> 75 and 2-7 d upper 55 -> 59 (wider of the two synlab ČHS tables). Microscopic segment counts use 47-70 in adults.",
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
		note: 'Czech labs place the first neonatal band at 0–1 d (4.8–24, LKBH Frýdlant) or 0–2 d (4.6–21, FN Plzeň); the wider combination is used. ČHS paediatric absolute limits are WBC limits multiplied by % limits, so they are wide. Adults: ČHS 2.0–7.0; UK labs commonly 2.0–7.5. Values of 1.0–1.5 can be normal in people of African or Middle-Eastern ancestry (Duffy-null). Below 0.5 is clinically urgent. Verification 2026-12: Upper limits for 2 days-15 y were from an older ČHS version and were 0.5-1.0 too low; all were raised to the current ČHS values printed by synlab CZ (2024/2026). 0-2 d 4.6-24 is the widest of PJ (0-2 d 4.6-22.2) and Plzeň (0-1 d 4.8-24).',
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
		note: 'Lymphocytes make up most white cells between about 1 week and 4–6 y; this is normal and not a sign of infection. The 7–14 d and 14 d–1 mo rows were back-calculated from ČHS absolute limits; all other rows were confirmed in ČHS-based lab tables. Verification 2026-12: Every band matches ČHS as printed by synlab CZ, including the 7-14 d and 14 d-1 month rows that were back-calculated before.',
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
		note: 'Infant lymphocyte counts are much higher than adult counts (2–14 in the first year). An adult cut-off (above 4.0) would wrongly flag almost every healthy baby. ČHS limits are WBC limits multiplied by % limits, so the upper limits are wide. Nathan & Oski give narrower values (e.g. 6 mo 4.0–13.5, 1 y 4.0–10.5, 16 y 1.2–5.2), and CALIPER (Mindray) gives 3.6–8.1 for 30 d–1 y. An infant count below about 2.5–3.0 deserves attention even though the ČHS lower limit is 2.3. Lymphocytes fall slightly in older adults. Recent viral illness and stress change the count. Verification 2026-12: All bands match ČHS (synlab CZ); first band widened to 1.9-13.9 (combination of the two synlab tables). CALIPER (Beckman, opened): 0-1 y 3.3-8.8, 1-5 y 1.8-7.1, 5-15 y 1.4-4.1, 15-21 y 1.1-3.6.',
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
		note: 'Only the current all-ages entry is confirmed: the ČHS adult analyser range is 2–12%; by microscopy it is 2–10%. I could not retrieve the ČHS paediatric % table (web search budget ran out). Nathan & Oski mean values are 5–9% in the first month and about 5% thereafter, so 2–12 is a reasonable fallback for children, but it is unverified. Verification 2026-12: The single all-ages 2-12 band was replaced by the ČHS age bands (synlab CZ): 0-2 d 2-10, 2 d-2 wk 3-15, 2 wk-6 mo 1-13, 6 mo-6 y 1-9, 6-8 y 0-9, 8-10 y 0-8, 10-15 y 0-9, adults 2-12 (microscopy 2-10). Lower limit 0 is left out. CALIPER (Beckman) gives 4.6-12.1 for 0-15 y.',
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
		note: "The 1 d–1 mo band merges the ČHS sub-bands (0.2–3.2 / 0.2–3.0) with FN Plzeň's 0.2–3.0. One ČHS-based table prints lower limits of 0.6 (2–4 y) and 0.5 (4–6 y). These do not fit the neighbouring bands (0.1 and 0) and look like a transcription artefact, so the lower limit is left out for 2–15 y (ČHS gives 0 for 6–15 y anyway). Adults: ČHS 0.08–1.2; UK labs commonly 0.2–0.8/1.0. Verification 2026-12: First-day lower limit corrected 0.1 -> 0.2. Both synlab ČHS tables print lower limits 0.5 (2 wk-1 mo), 0.6 (2-4 y) and 0.5 (4-6 y); ČHS derives absolute limits as WBC limit x % limit (e.g. 5.5 x 1 % = 0.055), so these are decimal slips for 0.05-0.06 and are still left out. Upper limits all match.",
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
		note: 'Upper limit only; the lower limit is 0, so it is left out. The 0–5% adult value is kept from the current entry. I could not verify the ČHS paediatric % table (search budget ran out). Neonates and young infants can reach about 5–7% normally. Allergy, asthma, eczema and parasites raise eosinophils; morning cortisol lowers them, so they are lowest around 8–10 am. Verification 2026-12: Replaced the single 0-5 band with the ČHS age bands (synlab CZ): 0-2 d 0-4, 2 d-1 wk 0-8, 1 wk-8 y 0-7, 8-10 y 0-4, 10-15 y 0-7, adults 0-5. CALIPER (Beckman) 0-1 y 0.7-9.1, 1-5 y 0.2-8.5, 5-21 y 0.4-8.2.',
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
		note: 'Upper limit only; ČHS prints a lower limit of 0. ČHS upper limits are WBC limit multiplied by % limit, which is why they are uneven: 0.5 at 2–4 y and 8–10 y, but 1.0–1.1 in the neighbouring bands. They are reproduced as published. The first-day value is 1.5 (LabMet) or 1.2 (LKBH Frýdlant); the wider one is used. In adults, above 0.5 is eosinophilia and above 1.5 is marked. Verification 2026-12: First band corrected 1.5 -> 1.4 (the wider of the two synlab ČHS tables); all other bands match, including the uneven 0.5 at 2-4 y and 8-10 y.',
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
		note: 'Upper limit only. The current 0–1.5% entry is kept, but I could not confirm it against the ČHS table (search budget ran out). Many labs use 0–1% or 0–2%. Basophil % from analysers is imprecise at these low levels. Verification 2026-12: Upper limit corrected 1.5 -> 2 (ČHS analyser value, all ages, synlab CZ). Microscopic differential uses 0-1 %. CALIPER (Beckman) 0-21 y 0.4-1.3.',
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
		note: 'Upper limit only. The 0–2 d upper limit is 0.8 (LabMet, 0–1 d) or 0.6 (LKBH Frýdlant, 0–2 d); the wider value is used. Adults: 0–0.2 (ČHS); UK labs commonly 0–0.1. Verification 2026-12: First band corrected 0.8 -> 0.7. Synlab Plzeň prints 1.2 for 6 mo-2 y, which is a slip (PJ prints 0.3, and 17.5 x 2 % = 0.35); 0.3 kept.',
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
		note: 'Applies to FASTING venous plasma. A non-fasting reading above 5.6 is not abnormal by itself; the app cannot tell, so warn rather than alarm. Adult band is the Czech (ČSKB/ČDS, = ADA) decision limit: 5.6-6.9 impaired fasting glucose, >= 7.0 diabetes range (needs repeat). WHO/IDF and UK use 6.0/6.1 as the upper normal. Neonatal bands (0-48 h, 48 h-1 month) are transitional and only roughly population-based; PES treats < 2.8 (first 48 h) and < 3.3 (after 48 h) as low in at-risk babies, BAPM acts at ~2.0. Do not widen the adult range in the elderly (Tietz shows higher population values > 60 y, but diagnostic cut-offs are age-independent). Capillary/meter readings run differently from lab plasma. Pregnancy uses lower cut-offs (gestational diabetes fasting >= 5.1). Verification 2026-12: Adult band confirmed: ČSKB/ČDS 2020 (normal fasting < 5.6, IFG 5.6-6.9, diabetes >= 7.0, hypoglycaemia <= 3.0 with 3.1-3.9 a warning zone); WHO/IDF 2006 keeps 6.1 as the upper normal and 7.0 for diabetes; NICE PH38 calls 5.5-6.9 high risk. synlab CZ prints 3.50-5.59 for all ages. Neonatal and child bands (PES/BAPM/Tietz) could not be opened.',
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
		note: "Upper 42 is both the top of the healthy population range and the start of the UK/European 'high risk' zone; ADA flags from 39. >= 48 is the diabetes threshold (needs confirmation). For people already treated for diabetes the personal target (often < 53) replaces this range. Not valid before ~6 months of age (fetal haemoglobin), so no band is given for 0-0.5 y. Falsely low/high with anaemia, recent blood loss or transfusion, haemoglobin variants, CKD and in pregnancy. Values drift up ~1 mmol/mol per decade in healthy older adults, but cut-offs are not age-adjusted. Canonical unit is IFCC mmol/mol: mmol/mol = (DCCT % - 2.15) x 10.929. Verification 2026-12: Confirmed: synlab CZ and ČSKB/ČDS 2020 reference interval 20-42 mmol/mol (adults, not pregnant); WHO 2011 diagnostic cut-point 6.5 % (48); NICE PH38 42-47 high risk. Czech labs mark 38-48 as borderline (not 39 as ADA). ČSKB lists < 59 as compensated diabetes in children (ISPAD 2022 target < 53 was not opened).",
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
		note: "Current entry confirmed only; paediatric and age-split intervals could not be verified this session (web search budget used up, primary sites unreachable). Fasting sample only: non-fasting insulin can be several times higher. Strongly assay-dependent (Roche/Abbott/Siemens differ by up to ~30 %), so the lab's own range matters more than for most tests. Prepubertal children run lower and puberty raises insulin (physiological insulin resistance); pregnancy raises it too. 1 mIU/L = 1 µIU/mL = 6.0 pmol/L (convert pmol/L / 6). Verification 2026-12: Roche insert not reachable (eLabDoc blocks automated clients). synlab CZ (CLIA) prints 2.5-24.0 mIU/L over 15 y and 3.8-13.6 under 15 y; the current 2.6-24.9 agrees closely for adults. The synlab child band was not added because it comes from one lab and one assay.",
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
		note: "Paediatric bands are CALIPER enzymatic (IDMS-traceable) values converted from mg/dL x 88.4; bands follow CALIPER (0-14 days, 15 days-2 y, 2-5, 5-12, 12-15, 15-19 split by sex). Newborn values in the first days mirror the mother's creatinine and fall over 2-3 weeks. Adult band is NORIP (Nordic harmonised), the widest European choice; German/Czech enzymatic labs print M 64-104, F 49-90 (the previous catalogue values), Roche insert M 59-104, F 45-84. Jaffe methods read higher, especially in infants (up to ~20-30 µmol/L at low concentrations), so old Jaffe results can look 'high' against these ranges. Creatinine follows muscle mass: low in frail elderly, high in muscular people or after a large meat meal/creatine supplements. Some Czech labs raise the upper limit after 60 (M ~115-120, F ~100-110); not adopted because healthy-elderly data are inconsistent - interpret with eGFR instead. Lower in pregnancy. Verification 2026-12: CALIPER and NORIP tables could not be opened (PMC blocked automated access; NORIP host not allowed). ČSKB/ČNS 2021 CKD recommendation gives adult 18-64 y M 64-104, F 49-90 µmol/L (IDMS-traceable meta-analysis), close to NORIP. synlab CZ prints < 6 wk 12-48, 6 wk-1 y 21-55, 1-15 y 27-88, 15+ F 45-104, M 44-110.",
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
		note: 'Children 0-19 from CALIPER (bands as published); adults 19-60 Pathology Harmony 2.5-7.8 (Czech labs often print 2.8-8.0). The over-60 band reflects the age-related rise; European labs disagree (DASTA 2.9-7.5, synlab CZ men up to 9.2), Tietz 2.9-8.2 chosen as the middle/wider option. Urea depends heavily on protein intake and hydration: high after a high-protein diet, dehydration, GI bleeding or steroids; low in pregnancy, low-protein diets and liver disease. A high urea alone does not mean kidney disease - read with creatinine/eGFR. If a report gives BUN (mg/dL), mmol/L urea = BUN x 0.357; urea in mg/dL x 0.1665. Verification 2026-12: No band matched an opened source: CALIPER and Pathology Harmony could not be opened. synlab CZ prints < 3 y 1.8-6.0, 3-13 y 2.5-6.0, 13-19 y 2.9-7.5, 19-50 y F 2.6-6.7 / M 3.2-7.3, > 50 y F 3.5-7.2 / M 3.0-9.2.',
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
		note: "Lower limit only. Under 2 years the bands are measured-GFR means minus 2 SD (population; GFR roughly doubles in the first week and reaches adult levels by ~2 years) - labs rarely report eGFR at this age and creatinine equations are not validated for it. From 2 to 40 the low is the KDIGO G1 threshold (90); 60-89 is 'mildly decreased' (G2) and is CKD only with other kidney damage (e.g. albuminuria). From 40 the low is the KDIGO CKD threshold 60 because a slow age-related decline (~1 mL/min/yr) makes 60-89 normal for age; Delanaye proposes 45 after 65, KDIGO 2024 keeps 60. Values > 90 are not reported precisely by most labs ('> 90'). Equation matters: Czech labs use CKD-EPI 2009 (some EKFC or CKD-EPI 2021 without race), children bedside Schwartz or EKFC; results differ by up to ~10 mL/min. Unreliable in pregnancy, extremes of muscle mass, amputations and acute kidney injury. Verification 2026-12: Adult thresholds confirmed in ČSKB/ČNS 2021 (KDIGO categories in mL/s: G1 >= 1.5 = 90, G2 1.0-1.49 = 60-89, CKD below 1.0 = 60; GFR falls about 0.17 mL/s per decade after 40) and in the Delanaye 2019 abstract (mortality rises below 75 in the young, below 45 in the elderly). ČSKB says children under 2 must be compared with age norms. The under-2 bands (Hogg/Schwartz means minus 2 SD) and the KDIGO 2024 text (kdigo.org refused the request) were not opened.",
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
		note: "Children 1 month-15 y: widest Czech range (CALIPER is narrower, ~100-280 below 12 y). Sex split from 15 per Czech labs (CALIPER splits from 12, where boys rise towards adult values). Adult values are the Roche-method limits used by Czech labs (unchanged from the previous catalogue, now starting at 15). No neonatal band: values in the first weeks are high and variable and no reliable interval was confirmed. Women's levels rise after menopause towards male values. Raised by alcohol, purine-rich food, fasting, diuretics, dehydration; for people with gout the target is < 360 regardless of the range. Conversion mg/dL x 59.48 = µmol/L. Verification 2026-12: Replaced with synlab CZ bands, which cover the first weeks: < 6 wk 143-340, 6 wk-1 y 120-340, 1-15 y 140-340, F 15+ 140-340, M 15+ 220-420. The previous adult values (FN Hradec Králové, F 143-339, M 202-417) could not be opened; they differ by 3 µmol/L at most except the male lower limit.",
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
		note: 'Sodium is tightly regulated and barely changes with age or sex, so one range covers everyone. Pathology Harmony 133-146 is the widest European interval; most Czech/German labs print 136-145 and some give narrower child ranges (138-145, 139-146 in infancy). Values < 130 or > 150 matter at any age. Falsely low with very high lipids or protein on indirect ISE analysers, and in a sample drawn from a drip arm. Verification 2026-12: synlab CZ confirmed: 0-1 month 133-146, 1 month-1 y 139-146, 1-17 y 138-145, 17-90 y 136-145, > 90 y 132-146. The single 133-146 (Pathology Harmony, not opened) covers all of these except the over-90 lower limit (132).',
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
		note: 'Infant bands from synlab CZ; adults use the wider Pathology Harmony upper limit 5.3 (Czech labs print 5.1). Newborn values are higher, but heel-prick and difficult draws cause haemolysis and falsely high potassium - a high infant result is often an artefact. Serum reads ~0.1-0.4 higher than plasma (platelet release); delayed or refrigerated samples, fist clenching and high platelet/white counts also raise it falsely. Values < 3.0 or > 6.0 in adults are urgent. Verification 2026-12: All child bands match synlab CZ. The adult upper limit 5.3 is Pathology Harmony, which could not be opened; synlab CZ prints 3.5-5.1.',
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
		note: 'Newborn band from synlab CZ; from 1 month the wider Pathology Harmony range is used (Czech labs often print 98-107). Chloride tracks sodium and acid-base status; on its own it rarely matters to a household user. Falsely high with bromide-containing medicines on some analysers. Verification 2026-12: Newborn band 98-113 matches the synlab CZ web page. The synlab Praha PDF uses different bands (0-6 wk 96-116, 6 wk-1 y 95-115, 1-15 y 95-110, 15+ 97-108). The 95-108 from 1 month is Pathology Harmony (not opened).',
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
		note: "Total calcium. Newborns have a physiological dip in the first days (hence the low 1.90 for 0-10 days); infants and growing children run higher than adults because of bone growth. Adult 2.15-2.55 is what Czech labs print; Pathology Harmony uses 2.2-2.6 for albumin-adjusted calcium. Total calcium falls with low albumin (illness, liver disease, pregnancy) - labs may report an 'adjusted' or ionised calcium (ionised ~1.15-1.30) which this key should not be mixed with. Tourniquet stasis raises it slightly. Verification 2026-12: Every band matches synlab CZ (0-10 d 1.90-2.60, 10 d-2 y 2.25-2.75, 2-12 y 2.20-2.70, 12-18 y 2.10-2.55, > 18 y 2.15-2.55). The synlab Praha PDF uses a different, wider table (2+ y 2.00-2.75).",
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
		note: 'Bands as used by synlab CZ (from Tietz); the Croatian newborn study (0.65-0.92) supports the infant band. Adult range kept at 0.66-1.07 (wider than Pathology Harmony 0.7-1.0). Serum magnesium is a poor marker of body stores: a normal value does not rule out deficiency. Haemolysis raises it; proton-pump inhibitors, diuretics and alcohol lower it. Verification 2026-12: Every band matches synlab CZ (the web page writes "> 5m" for the first band, the PDF has 0-5 months).',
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
		note: 'Phosphate is much higher in infants and children (bone growth) and falls to adult levels by the end of puberty; bands follow synlab CZ (matches FN Plzeň). Adult range is the wider synlab 0.74-1.52 (Pathology Harmony 0.8-1.5; previous catalogue 0.81-1.45). Neonatal values are disputed: CALIPER (Abbott) reports up to ~3.4 in the first 2 weeks and UK labs use 1.30-2.60, so a newborn reading just above 2.5 is not necessarily abnormal. Strong diurnal and meal effect (lower in the morning fasting, higher after carbohydrate/phosphate-rich meals and in the evening); haemolysis and delayed separation raise it falsely. Conversion mg/dL x 0.323 = mmol/L. Verification 2026-12: Every band matches synlab CZ (web page and Praha PDF). CALIPER and UK neonatal values were not re-opened.',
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
		note: "Lower limits left out: a low ALT means nothing clinically. Adults use NORIP (F <=45, M <=70), the wider European interval. Many German and Czech labs print F <=35, M <=50 (0.58 / 0.83 µkat/L); these are not the IFCC 2003 values (see below). Children's limits are much lower than adults', so the jump at 18 is real. Assays without P5P read lower than assays with it. Recent exercise, alcohol, fatty liver and many drugs raise ALT. Verification 2026-12: IFCC 2003 preliminary upper limits (Schumann & Klauke abstract, opened): ALT F 34 / M 45, AST F 31 / M 35, GGT F 38 / M 55, CK F 145 / M 171, LDH 247 / 248 U/L. synlab CZ prints 0-6 wk <=44, 6 wk-1 y <=51 (matches the 0-1 y band), 1-15 y <=36, > 15 y 6-47 U/L (µkat/L x 60). CALIPER and NORIP could not be opened.",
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
		note: 'Lower limits left out. Paediatric bands follow CALIPER. The 7-12 y value (36) was confirmed in a search; the others were read from CALIPER without the table itself (fetch blocked) and agree within about 10% with labs that use CALIPER (OHSU, Iowa, North Bristol). The 12-18 sex split is the least certain. Adults use F <=35, M <=50, the limits many German/Czech labs print (source not opened; they are not the IFCC 2003 values); NORIP is a little narrower for men (15-45). Haemolysis, exercise and muscle injury raise AST. P5P assays read 20-30% higher. Verification 2026-12: IFCC 2003 preliminary upper limits (Schumann & Klauke abstract, opened): ALT F 34 / M 45, AST F 31 / M 35, GGT F 38 / M 55, CK F 145 / M 171, LDH 247 / 248 U/L. synlab CZ prints 0-6 wk 23-73, 6 wk-1 y 16-58, 1-15 y 6-38, > 15 y 3-43 U/L. No band matched an opened source; the adult values were wrongly credited to IFCC (corrected in the note).',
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
		note: "Lower limits left out. Newborns have GGT 5-7 times the adult level, falling to adult levels by about 6 months. Children over 1 year have very low GGT, below 13-17 U/L. Adults use NORIP, which splits by sex and age 40 and is the widest European interval. Most Czech and German labs print narrower limits (IFCC 2003: M <=55, F <=38; Roche: M 10-71, F 6-42, not opened), and UK labs print M <55, F <38. NORIP's healthy group included moderate drinkers, so GGT is a sensitive alcohol marker even inside this range. Enzyme-inducing drugs also raise GGT. UK paediatric labs differ widely (Alder Hey prints <=271 for 0-1 month and <=50 for 4 months-15 years). Verification 2026-12: IFCC 2003 preliminary upper limits (Schumann & Klauke abstract, opened): ALT F 34 / M 45, AST F 31 / M 35, GGT F 38 / M 55, CK F 145 / M 171, LDH 247 / 248 U/L. synlab CZ prints 0-1 y <=203, 1-3 y <=87, 3-6 y <=26, 6-12 y <=31, 12-17 y <=29, F 17+ <=36, M 17+ <=64 U/L. NORIP and CALIPER not opened.",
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
		note: "Most of a child's ALP comes from growing bone, so values 2-4 times the adult range are normal. ALP peaks in the pubertal growth spurt: girls around 10-13, boys around 12-15. Girls fall to adult levels by about 16, boys stay higher until about 18-20. The paediatric numbers are CALIPER on Abbott, confirmed against a UK lab table. Roche-based labs print about 10% lower (Mayo: 1-<10 y 142-335, M 13-<15 116-468). Adults use Pathology Harmony 30-130. NORIP prints 35-105 and Roche M 40-129 / F 35-104. ALP rises a little after the menopause, in late pregnancy (from the placenta) and after fractures. A low ALP can matter too (hypophosphatasia, zinc deficiency, malnutrition). Verification 2026-12: CALIPER, Pathology Harmony and NORIP could not be opened. synlab CZ (U/L = µkat/L x 60): 0-2 y 95-460, 2-5 y 115-391, 5-7 y 115-460, 7-9 y 115-345, girls 9-12 115-437, 12-14 92-336, 14-16 78-212, women 16+ 30-126; boys 9-12 115-336, 12-14 127-403, 14-16 79-446, men 16+ 30-137. The adult 30-130 sits between synlab F and M; the child bands use a different source and were not changed.",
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
		note: "No range for the first 3 weeks on purpose. Newborn bilirubin is judged against hour-by-hour treatment charts (NICE CG98, AAP 2022) by gestation and risk, which this app is not meant to reproduce. If a value for a baby under 3 weeks is shown, show it without a range. From 3 weeks on, labs print adult-type limits; NORIP's 25 is the widest European one. UK Harmony prints <21 and many Czech labs <17-21. Gilbert's syndrome affects 5-10% of people and is harmless: it causes mild rises of 20-50 µmol/L, worse when fasting or ill. To convert: mg/dL x 17.1 = µmol/L. The lower limit is left out. Verification 2026-12: NORIP (< 25) could not be opened; synlab CZ prints 0.5-21.0 µmol/L after 8 days and day-by-day neonatal limits up to 229 (days 4-5).",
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
		note: "Only the current entry is confirmed (no new primary source could be reached). It now starts at 3 weeks. 'Direct' and 'conjugated' bilirubin are different methods. Labs print anything from <3.4 to <8.6 µmol/L, so the lab's own range matters most here. For babies, a direct or conjugated bilirubin above 17 µmol/L (1 mg/dL) is abnormal at any age and needs prompt medical review for cholestasis. That limit comes from the NASPGHAN/ESPGHAN guideline, and the developer may want to highlight it for infants. Neonatal charts are out of scope. Verification 2026-12: Upper limit changed 5 -> 8.6 µmol/L (synlab CZ, conjugated bilirubin); the old 5 had no source. Different direct-bilirubin methods still disagree.",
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
		note: 'Adults use 35-52 g/L, the BCG method used by most German and Czech labs; UK Harmony prints 35-50 and Czech labs often 35-53. Bromocresol purple (BCP) methods read 2-5 g/L lower than BCG, especially when albumin is low. Albumin falls slowly with age (NORIP 70+: 34-45) and in pregnancy, and is a few g/L lower when the sample is taken lying down. Paediatric values were confirmed from the Oslo handbook; other labs differ by 1-3 g/L (one Norwegian hospital prints 35-46 for 1-7 y). Verification 2026-12: Adult 35-52 matches synlab CZ. Child bands (Oslo) not opened; synlab CZ prints < 4 y 28-44, 4-14 y 38-54, 14-18 y 32-45.',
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
		note: "The paediatric bands were read from CALIPER without the table itself (fetch blocked) and are not re-verified; a UK NHS table agrees for infants (low 44). Protein is lowest at about 1-6 months, when the mother's antibodies have faded and the baby's own are still low. Adults use the harmonised UK 60-80 (NORIP 62-78). Czech labs usually print 65-85 and Roche 64-83. Values are 4-8 g/L higher when the sample is taken standing or with a long tourniquet, and lower in pregnancy. Verification 2026-12: Not confirmed except the infant low of 44. synlab CZ prints < 7 months 44-76, 7 months-1 y 51-73, 1-2 y 56-75, 2-15 y 60-80, > 15 y 64-83. CALIPER and Harmony not opened.",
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
		note: 'Covers the paediatric gap. All values are for the IFCC lactate-to-pyruvate method at 37 °C. Old reports using the DGKC pyruvate-to-lactate method or 25-30 °C give very different numbers (e.g. up to 480 U/L) and are not comparable. Adults 18-70 use the Roche/IFCC range most German and Czech labs print; NORIP is 105-205. The 70+ band (NORIP) reflects a real rise with age. A haemolysed or delayed sample raises LDH a lot, and so does hard exercise. Pregnancy raises it slightly. Verification 2026-12: synlab CZ upper limits (U/L): < 1 y 451 (matches 15 d-1 y 452), 1-3 y 344, 3-6 y 314, 6-12 y 332, 12-17 y 279, > 17 y 223 (matches 225). IFCC 2003 preliminary upper limits (Schumann & Klauke abstract, opened): ALT F 34 / M 45, AST F 31 / M 35, GGT F 38 / M 55, CK F 145 / M 171, LDH 247 / 248 U/L. Other CALIPER and NORIP values not opened.',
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
		note: "Covers children. Lower limits left out. CK reflects muscle mass and activity: hard exercise in the previous 2-3 days, falls, injections, statins and hypothyroidism raise it, and people of African ancestry run up to about 1.5-2 times higher. Adults use NORIP, the widest European interval (Danish handbooks print it too). It replaces the narrower German limits (M <190, F <170, the current catalogue). Roche prints M 39-308 / F 26-192, and a 2025 worldwide review found male upper limits of 227-440 U/L. Newborn CK is high after birth (birth trauma) and falls over the first weeks. The neonatal and infant bands come from a manufacturer's compilation, not a study, so they are the weakest values here. Puberty raises CK sharply in boys: the 2024 LIFE Child study (Leipzig) reports far higher upper limits for 18-year-old boys (about 870 U/L) than for girls (about 345 U/L), so a moderately raised CK in an active teenage boy is common. Oral contraceptives lower CK. µkat/L x 60 = U/L. Verification 2026-12: IFCC 2003 preliminary upper limits (Schumann & Klauke abstract, opened): ALT F 34 / M 45, AST F 31 / M 35, GGT F 38 / M 55, CK F 145 / M 171, LDH 247 / 248 U/L. synlab CZ prints F 29-169, M 30-200 U/L for all ages. NORIP, Oslo, DiaSys and LIFE Child values could not be opened.",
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
		note: 'Total amylase. Infants make very little pancreatic and salivary amylase, so values below 10-50 U/L in the first year are normal and not low. Adults now use synlab CZ 25-125 (18-70 y) and 20-160 (70+); Roche-type labs print 28-100. Many Czech labs report PANCREATIC amylase (P-AMS) instead, which runs at roughly half (about 13-53 U/L, or 0.22-0.88 µkat/L). The two must not share a range, so the importer should tell them apart. Macroamylasaemia is harmless and causes a lasting high amylase with normal lipase. For acute pancreatitis, more than 3 times the upper limit is what matters. Verification 2026-12: Adult band 28-100 was credited to Schumann & Klauke, whose paper does not cover amylase; replaced by synlab CZ 18-70 y 25-125, 70+ y 20-160 U/L. The 1-18 y band (25-101) matches synlab 4 wk-18 y (25-100). Infant CALIPER bands not opened; synlab prints 48-65 for < 4 weeks, which is not consistent with CALIPER and was not used. Pancreatic amylase (synlab 0.13-0.85 µkat/L = 8-51 U/L) must not share this key.',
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
		note: "Only the current entry is confirmed; no paediatric lipase interval could be verified in this pass. Lipase depends heavily on the method: Roche colorimetric is 13-60, while older turbidimetric and other-vendor assays have upper limits from about 40 to over 200 U/L, so always prefer the lab's own range. Children's values are similar to or a bit lower than adults'; newborns and young infants are lower. Only values above 3 times the upper limit are clinically decisive. CALIPER does publish paediatric lipase intervals (Architect); worth adding later. Verification 2026-12: Replaced the single 13-60 (Roche, not reachable) with synlab CZ bands converted from µkat/L x 60: < 1 y <= 8, 1-9 y 5-31, 9-18 y 7-39, adults <= 67 U/L. Lower limits of 0 are left out. Infants really do run very low.",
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
		note: "These are clinical decision limits, not population intervals. Children: acceptable below 4.4 (170 mg/dL), borderline 4.4-5.1, high at 5.2 or above. Adults: below 5.0 is the conventional European desirable level (EAS/EFLM flag at 5.0 or above). ESC/EAS 2019 sets targets for LDL, not total cholesterol. No range under 2 years: NHLBI does not recommend lipid screening then, and infant lipids depend on feeding. Children 2-18 use the NHLBI 'acceptable' cut-offs (converted from mg/dL: cholesterol / 38.67, triglycerides / 88.57); EAS publishes no general paediatric population cut-offs. Fasting is not needed. Cholesterol rises in pregnancy and after the menopause, and falls during acute illness. Verification 2026-12: Adult < 5.0 confirmed (Czech joint statement on the EAS/EFLM 2016 consensus, fasting and non-fasting flag; synlab CZ 2.9-5.0). Paediatric NHLBI cut-offs not opened (PMC blocked automated access); synlab CZ prints < 4.6-4.8 for children.",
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
		note: "Decision limits with a lower bound only. Children: acceptable above 1.2 (45 mg/dL; exactly 1.16), borderline 1.0-1.2, low below 1.0. Adults: ESC/EAS treat HDL below 1.0 (men) or 1.2 (women) as a marker of higher risk. Very high HDL (above about 2.3) is not extra-protective, but the app need not flag it. No range under 2 years: NHLBI does not recommend lipid screening then, and infant lipids depend on feeding. Children 2-18 use the NHLBI 'acceptable' cut-offs (converted from mg/dL: cholesterol / 38.67, triglycerides / 88.57); EAS publishes no general paediatric population cut-offs. Verification 2026-12: Adult M > 1.0, F > 1.2 confirmed (Czech 2010 recommendation in the ČSKB statement; synlab CZ M 1.0-2.1, F 1.2-2.7). EAS/EFLM itself flags < 1.0 for both sexes. Paediatric NHLBI cut-off not opened.",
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
		note: "These are decision limits. The adult value of 3.0 is the ESC/EAS 2019 goal for LOW-risk people and is the only general cut-off the app can show. The real target depends on cardiovascular risk (SCORE2, diabetes, kidney disease, known disease): moderate risk <2.6, high risk <1.8 plus at least a 50% cut, very high risk <1.4 plus at least a 50% cut, recurrent events within 2 years <1.0. The app should say that a doctor may set a lower personal target. Children: acceptable below 2.8 (110 mg/dL), borderline 2.8-3.3, high at 3.4 or above. In a child, LDL of 4.0 or more with a family history, or 5.0 or more without one, suggests familial hypercholesterolaemia (EAS 2015). Calculated (Friedewald) LDL is unreliable when triglycerides are above 4.5 or LDL is very low. No range under 2 years: NHLBI does not recommend lipid screening then, and infant lipids depend on feeding. Children 2-18 use the NHLBI 'acceptable' cut-offs (converted from mg/dL: cholesterol / 38.67, triglycerides / 88.57); EAS publishes no general paediatric population cut-offs. Verification 2026-12: Confirmed from the ČSAT statement on ESC/EAS 2019 (Table 2): low risk < 3.0, moderate < 2.6, high < 1.8 and >= 50 % cut, very high < 1.4 and >= 50 % cut; FH suspected at LDL > 5 in adults, > 4 in children; children with FH over 10 y target < 3.5. EAS/EFLM flag < 3.0 (ČSKB statement). A 2025 ESC/EAS focused update exists and was not opened. Paediatric NHLBI 2.8 not opened.",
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
		note: "These are decision limits. Adults: 3.8 is the low-risk LDL goal plus 0.8, the ESC convention (EAS/EFLM flag 3.9 or above). ESC/EAS 2019 risk-based goals are <3.4 for moderate, <2.6 for high and <2.2 for very high risk, so the same caveat applies as for LDL. Children: acceptable below 3.1 (120 mg/dL), borderline 3.1-3.7, high at 3.8 or above. Non-HDL is total minus HDL, valid without fasting. No range under 2 years: NHLBI does not recommend lipid screening then, and infant lipids depend on feeding. Children 2-18 use the NHLBI 'acceptable' cut-offs (converted from mg/dL: cholesterol / 38.67, triglycerides / 88.57); EAS publishes no general paediatric population cut-offs. Verification 2026-12: Confirmed: ESC/EAS 2019 non-HDL goals < 3.8 / 3.4 / 2.6 / 2.2 (ČSAT statement, Table 2) and EAS/EFLM flags < 3.8 fasting, < 3.9 non-fasting (ČSKB statement). Paediatric NHLBI 3.1 not opened.",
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
		note: "These are decision limits for a FASTING sample. Adults: below 1.7 means lower risk (ESC/EAS 2019); for a non-fasting sample EAS/EFLM flag 2.0 or above, and the app cannot tell which kind it has. Above 10 risks pancreatitis. Children: NHLBI splits at 10 years. Age 0-9 is acceptable below 0.85 (75 mg/dL) and high at 1.1 or above; age 10-19 is acceptable below 1.0 (90 mg/dL) and high at 1.5 or above. Alcohol, a recent meal, pregnancy and poorly controlled diabetes raise triglycerides. No range under 2 years: NHLBI does not recommend lipid screening then, and infant lipids depend on feeding. Children 2-18 use the NHLBI 'acceptable' cut-offs (converted from mg/dL: cholesterol / 38.67, triglycerides / 88.57); EAS publishes no general paediatric population cut-offs. Verification 2026-12: Adult fasting < 1.7 and non-fasting < 2.0 confirmed (ČSKB statement on EAS/EFLM; synlab CZ 0.45-1.70); > 10 = pancreatitis risk confirmed there. Paediatric NHLBI cut-offs not opened.",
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
		note: "Bands follow the Roche source (it uses 11-20 y, not 12-18). Roche is the most common platform in Czech/German labs. Other platforms differ by about 10-20% (Abbott adult about 0.35-4.9). Newborn TSH surges in the first 24-48 h, and labs disagree on that band (BC Children's 0-7 d 0.3-20; Alberta 0-8 d 1.23-25). Heel-prick screening uses whole-blood cut-offs, not these. Elderly bands: 80+ uses the ETA limit (7.0). 70-79 has no European figure, so it uses US NHANES (5.9); NHANES gives 7.5 for 80+. Pregnancy has trimester-specific ranges (ETA 2014: lower upper limit, about 2.5-3.0 in the first trimester); not modelled. TSH also varies with time of day (highest at night) and rises in acute illness recovery. Verified 2026-12-04: all Roche bands from birth to adult match the TSH intervals Synlab CZ publishes (Synlab labels the first two bands <1 month and 1-3 months instead of 0-6 days and 6 days-3 months; kept as is). Adult 0.27-4.2 matches the Roche method sheet (PMC9325840), and the Roche 11-20 y lower limit 0.51 is quoted in PMC13823626. ETA 2013 >80 y upper limit 7.0 confirmed. The 70-79 limit (5.9, NHANES) could not be reopened (OUP and PubMed blocked); a UK Roche cohort found 5.34 as the upper limit above 60 y (PMC13550734), which supports a raised limit but is lower.",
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
		note: 'Strongly method-dependent. These are Roche (ECLIA) values. Abbott Architect/Alinity adults are about 9-19 pmol/L and Siemens about 10-23 pmol/L, so a reading must be judged against the range of the same platform. Conversion: ng/dL x 12.87 = pmol/L. No sex split. Pregnancy lowers immunoassay FT4 in late pregnancy; not modelled. Biotin supplements interfere with Roche assays (falsely high FT4, falsely low TSH). Verified 2026-12-04: adult 12-22 confirmed as the Roche manufacturer interval (PMC9325840, PMC7222281). The neonatal and infant upper limits (32.0, 28.3, 25.6) match Synlab CZ, which pairs them with a lower limit of 9.0 and an Abbott-style 9-19 from 1 y. The infant lower limits and the 1-20 y bands were not found in an opened source; a Polish Roche indirect study (PMC13823626) gives about 13.6-21.0 (1 m-1 y), 13.1-21.0 (1-10 y) and 11.9-20.5 pmol/L (10-18 y), consistent with them.',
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
		note: 'Children and adolescents have clearly higher FT3 than adults, so the old single adult range flagged many healthy children as high. LHSC confirms the 0-6 d, 1-6 y, 11-20 y and adult bands. The 6 d-3 mo, 3-12 mo and 6-11 y bands are taken from the Roche insert as recalled and were not independently confirmed in this research. Method-dependent like FT4. Conversion: pg/mL x 1.536 = pmol/L. FT3 falls during acute illness (low-T3 syndrome) and slightly in the elderly; neither is modelled. Verified 2026-12-04: the three infant bands (2.65-9.68, 3.00-9.28, 3.30-8.95) match Synlab CZ exactly (Synlab labels them <1 m, 1-3 m, 3 m-1 y). Adult 3.1-6.8 confirmed as the Roche Elecsys interval (PMC7222281); one UK Roche lab quotes 3.9-6.8 and found 3.9-6.3 in healthy adults (PMC13550734). The 1-6, 6-11 and 11-20 y bands are still not confirmed by an opened source; a Polish Roche indirect study (PMC13823626) found 5.0-8.2 pmol/L at 1 m-10 y and, above 10 y, 4.5-7.6 (boys) and 3.9-7.1 (girls), which agrees with their upper limits.',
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
		note: "Kept the current entry; dropped the explicit low=0 because this is an upper-limit-only test. The cut-off depends heavily on the manufacturer: Roche <34, Abbott <5.6, Siemens <60 IU/mL. A value from one platform cannot be compared with another platform's cut-off, so the lab's own cut-off matters more here than for most tests. No validated age or sex partitions. Positivity becomes more common with age and in women, but the cut-off is the same. Raised titres in pregnancy matter clinically (risk of postpartum thyroiditis); not modelled. Verified 2026-12-04: Roche manufacturer cut-off >34 IU/mL confirmed (PMC13550734). Synlab CZ prints 0-5.61 IU/mL (Abbott platform), confirming the method dependence. Removed the Kapelari 2008 source: it covers TSH/FT4/FT3 on Siemens ADVIA Centaur and has no anti-TPO data.",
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
		note: "Paediatric bands converted from µg/dL (x 0.179 = µmol/L). From age 11 the European (Roche) adult ranges are kept in place of ARUP's wider US ones (male 8.1-32.6, female 5.0-30.4 µmol/L). Serum iron swings a lot within a day (higher in the morning, falls after meals and during infection) and is a poor marker of iron stores on its own. Ferritin and transferrin saturation matter more. Oral iron in the previous 24 h falsely raises it. Verified 2026-12-04: the ARUP paediatric values were confirmed, but the European Synlab CZ table disagrees: it has much lower limits in children (about 4.5-5.9) and a far lower newborn range (5.2-22.7 against ARUP 17.9-44.8). Following the brief (prefer the European source when the two disagree), ages 0-18 now use Synlab CZ sex-split bands (<1 m, 1 m-1 y, 1-3, 3-6, 6-9, 9-12, 12-15, 15-18 y). Adults stay on the Roche ranges from 18 y (before: from 11 y). The Roche insert could not be opened (eLabDoc returns 403). Synlab adults are 6.6-26.0 (women) and 10.6-28.3 (men).",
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
		note: "Mixed: the bands are population intervals, but the lower limits are poor at catching iron deficiency. WHO 2020 decision limits for iron deficiency: <12 µg/L under 5 y, <15 µg/L from 5 y; with inflammation <30 and <70. Many clinicians and NICE CKS use <30 µg/L in adults, and newer studies propose about 20-25. Adult bands use the European Roche insert. Mayo's US figures are wider for women (6-175) and slightly higher for men (31-409). The Roche insert covers women only up to 60 y, so women 51+ use Mayo's band. Ferritin is an acute-phase protein: infection, inflammation, liver disease, alcohol and obesity raise it, so a normal value can hide iron deficiency. Ferritin falls in pregnancy; not modelled. Verified 2026-12-04: ARUP (Feb 2022) lists the Roche adult ranges and the age split: women 17-59 y 13-150, men 20-59 y 30-400, and from 60 y men 31-409 and women 11-328. Women 51-59 therefore move from 11-328 to 13-150, and older men get their own band. From 6 months to adult the bands now follow ARUP (10-364 d, 1-2, 3-5, 6-9, 10-14, 15-16/15-19 y), replacing the Mayo figures, which could not be opened. The two infant bands under 6 months (Mayo) remain unconfirmed; ARUP gives no interval for 0-9 days and notes ferritin peaks around 350 at 1 month, so the ARUP 10-364 d band would be too low for young infants. WHO 2020 thresholds confirmed (<12 under 5 y, <15 from 5 y; <30/<70 with inflammation); WHO also names >150 (women) and >200 (men) as risk of iron overload in healthy people. Synlab CZ (Abbott) uses 21.8-274.7 (men) and 4.6-204 (women) from 6 y.",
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
		note: "Paediatric bands converted from mg/dL (/100 = g/L). Their age cut-points (9 wk, 1 y, 19 y) look CALIPER-style, but the source does not name the platform. Adults kept at the European Roche range; other labs use about 1.74-3.82. Transferrin rises in iron deficiency, pregnancy and with oral contraceptives/HRT, and falls in inflammation, liver disease and malnutrition; none of this is modelled. Verified 2026-12-04: adult 2.0-3.6 g/L confirmed (Synlab CZ). The paediatric bands (Children's Minnesota) could not be reopened because the host is blocked.",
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
		note: 'Adult ranges confirmed; now limited to 18+ because children have lower TSAT, and the adult lower limit would flag many healthy children. CALIPER (EJIFCC 2017) has paediatric intervals with three age bands and lower values in girls, but this research could not obtain the numbers, so ages <18 are left uncovered. TSAT is calculated as iron / (transferrin x 25.1) x 100 (or from TIBC) and swings with serum iron (time of day, meals). Common decision limits: <16-20% supports iron deficiency; fasting >45% (women) / >50% (men) should prompt a haemochromatosis work-up (EASL 2022). Verified 2026-12-04: paediatric gap filled from CALIPER (Higgins 2017, Abbott Architect; 0-<1 y 4.1-59, 1-<14 y 6.5-39, 14-<19 y males 9.6-58, females 5.2-44%). The adult band now starts at 19 y to join CALIPER. The adult female lower limit changed from 15 to 20%: both opened lab sources (Synlab CZ, ARUP) use 20-50% with no sex split; the 15% figure for women (Tietz) could not be confirmed.',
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
		note: "This is a decision limit, not a population interval. Low limit lowered from 75 to 50 nmol/L, which is the European (EFSA) and IOM threshold. The 75 nmol/L sufficiency cut-off came from the Endocrine Society 2011 guideline, and that society's 2024 guideline dropped it. Below 30 nmol/L is deficiency by all sources. The upper limit stays at 250 (Endocrine Society 2011, common lab toxicity warning). IOM flags >125 nmol/L as 'no added benefit, potential harm', so the developer may want a softer warning between 125 and 250. Conversion: ng/mL x 2.496 = nmol/L. Strong seasonal variation (lowest in late winter in Central Europe). Immunoassays differ by up to about 20% from LC-MS/MS. Verified 2026-12-04: IOM 2011 thresholds confirmed (risk of deficiency <30, practically all sufficient at >=50, possible concern >125 nmol/L). The upper limit 250 matches the Czech lab practice (Synlab CZ prints 75-250 nmol/L). Note that Czech labs still print 75 as their lower limit, so a value of 50-75 will be flagged on the report but not by the app. The Endocrine Society 2024 text could not be opened (OUP blocked); a commentary (PMC12103718) confirms that the 2024 guideline advises against routine supplementation and sets no 25(OH)D target. ARUP (US) uses 20 ng/mL (50 nmol/L) as its deficiency cut-off.",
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
		note: "Children have much higher B12 than adults, so the adult lower limit is replaced for ages under 19. Grey zone in adults: about 133-258 pmol/L (NICE 2024) is indeterminate, and symptomatic people need methylmalonic acid or holotranscobalamin testing. Values just above the lab's lower limit do not rule out deficiency. Conversion: pg/mL (= ng/L) x 0.738 = pmol/L. Values fall in pregnancy and with metformin or PPIs. A falsely normal or high result can come from intrinsic-factor antibody interference, and recent B12 supplements or injections push values above the upper limit; neither is modelled. NICE notes that people of Black ethnicity may have higher B12. Verified 2026-12-04: adult 145-569 pmol/L confirmed as the Roche manufacturer interval (Spanish Roche study, PMC11838714, whose own indirect interval was 140-659). NICE NG239 thresholds confirmed (<133 confirmed deficiency, 133-258 indeterminate, >258 unlikely; active B12 <25 / 25-70 / >70). Synlab CZ (Abbott) uses 138-652. The CALIPER paediatric bands (via a UK NHS document) could not be reopened.",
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
		note: 'Changed from 10-42 to a lower limit only (8.8 nmol/L, the re-standardised Roche value). Roche and German labs give no upper limit because high folate (supplements, fortified food) is not toxic, and the assay tops out at 45.4 nmol/L. A lower limit of 10 nmol/L is still common on older reports. WHO decision limits: <10 possible deficiency, <6.8 deficiency. Children have higher folate that declines with age, so the adult lower limit is conservative for them; a German unfortified paediatric study (Ridefelt 2024) has age-specific limits, but this research could not obtain them. Serum folate reflects recent intake; a non-fasting sample after a folate-rich meal or supplement reads high. Verified 2026-12-04: the 8.8 nmol/L Roche re-standardised limit could not be confirmed in an opened source (eLabDoc 403, De Gruyter redirects to a blocked host). The opened sources are lower or US-specific: Synlab CZ (Abbott) 7.0-46.4 nmol/L; a Spanish Roche re-standardised indirect study 4.5-38.4 nmol/L, noting that the manufacturer limit flags many healthy people (PMC11838714); ARUP (US, fortified diet) >=5.9 ng/mL (13.4 nmol/L) normal. Value kept. Paediatric folate is still open.',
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
		note: 'Kept the current entry; dropped low=0 because this is an upper-limit-only test. Same upper limit for children. Some labs, especially with older methods, use <10 mg/L. hs-CRP cardiovascular-risk categories (<1, 1-3, >3 mg/L) are decision limits on the same analyte, for use only when the person is not acutely ill. Healthy newborns have a physiological CRP rise in the first 2-3 days of life, so mild neonatal elevations should not be flagged strongly; no well-agreed neonatal interval was found. CRP rises slightly with age, obesity, smoking, oral contraceptives and pregnancy; not modelled. Verified 2026-12-04: upper limit 5 mg/L confirmed by Synlab CZ (<5.0 mg/L) and ARUP (<0.5 mg/dL = 5 mg/L).',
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
		note: "Westergren method (and automated methods calibrated to it). The new 70+ band uses the Miller (UK) age formula evaluated at 70 (men 35, women 40). The formula keeps rising after that (at 80: 40/45). The Norwegian population study gives much lower limits for the elderly, so treat 70+ as permissive. Neonates (0-4 weeks) are left uncovered: ESR is about 0-2 mm/h at birth but rises over the first two weeks, and no agreed interval was found. The paediatric limit of 10 is kept from the current catalogue; some labs use up to 13. Low=0 dropped because this is an upper-limit-only test. ESR rises with anaemia, pregnancy and menstruation; not modelled. Verified 2026-12-04: the 18-70 y bands (under 50: women 20, men 15; over 50: women 30, men 20) match Synlab CZ (Westergren-equivalent ESRi, citing Rodak). The 70+ band (Miller formula) is unconfirmed: the BMJ 1983 scan on PMC could not be downloaded, so its text could not be read. The paediatric limit also remains unconfirmed. Synlab's Alifax-type method (Piva 2001) uses wider limits (0-14 y 2-34; 70+ 3-46 mm/h), which shows how method-dependent automated ESR is.",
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
		note: "Adult range kept at 0.8-1.2 and applied from 1 month up; a European lab (NBT) uses the same range at every age. Newborns run slightly higher in the first days. The neonatal band joins the low end of the point-of-care study with the high end of Monagle's day 1-3 data. Monagle's figures (STA reagents) put adolescents up to about 1.3. People on warfarin or other vitamin K antagonists have a target of 2.0-3.0 (2.5-3.5 for some mechanical valves); the app cannot tell, so an 'out of range' flag is expected for them. Depends on reagent ISI, so the lab's printed range wins. Verified 2026-12-04: replaced with the Czech Society of Haematology (ČHS ČLS JEP) intervals as published by Synlab CZ: 0-1 month 0.8-1.5, 1-6 months 0.8-1.4, 6 months to adult 0.8-1.2. Before: 0-4 weeks 0.9-1.35, then 0.8-1.2.",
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
		note: "aPTT depends heavily on the reagent and analyser; seconds from one lab do not transfer to another, so the lab's printed range should always win. Bands follow a UK (NBT/Toulon) table that has the same adult 25-37 s as the current catalogue. The neonatal upper limit is raised to 55 s because aPTT is longest in the first week (Andrew; Williams); the NBT band itself was 28-46 s and excludes days 0-14. The Monagle (STA PTT-A) data have children 1-16 years running 4-6 s above adults, so a mildly long aPTT in a child is common. Heparin therapy prolongs aPTT on purpose. Verified 2026-12-04: the seconds bands could not be reopened (NBT, Thieme and ASH hosts blocked). Important for the developer: Czech labs report aPTT as a ratio, not seconds (ČHS ČLS JEP, Synlab CZ: 0-28 d 0.8-1.5, 1 m-1 y 0.8-1.3, 1-11 y 0.8-1.2, 11-16 y 0.8-1.3, 16 y+ 0.8-1.2). A ratio reading cannot be converted to seconds and must not be compared with these bands.",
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
		note: "Clauss method. The adult 1.8-4.2 g/L is kept from the current catalogue; it is wider than NBT's 2.0-4.0, and some UK labs use 1.7-4.5. Child bands are the wider of Andrew and Monagle, rounded. Monagle's 1 month-1 year band reaches as low as 0.82 g/L (STA reagent); here Andrew's 1.5 is used. Fibrinogen is an acute-phase protein, so infection or inflammation raises it. It also rises by about 0.1 g/L per decade in older adults, and in pregnancy, up to 4-6 g/L in the third trimester. Smoking and oral oestrogen raise it too. Verified 2026-12-04: replaced with the Czech Society of Haematology (ČHS ČLS JEP) intervals published by Synlab CZ: 0-1 y 1.50-3.40, 1-6 y 1.70-4.00, 6-11 y 1.55-4.00, 11-16 y 1.55-4.50, 16-18 y 1.60-4.20, adult 1.80-4.20 g/L. The adult range was already the same. The Czech infant band is narrower than Andrew's neonatal data (up to 4.6 g/L in week 1); Andrew could not be reopened.",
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
		note: "Assumes mg/L FEU, the usual European unit. DDU results are about half the FEU value, and ng/mL or ug/L must be divided by 1000. Children 0-17: population intervals (Monagle; for the newborn band, a 2022 term-newborn study whose interval also covers Monagle's day 0-3 values). Adults: decision cut-off, not a population interval. Below 0.5, or below age x 0.01 mg/L after 50, venous thromboembolism (VTE) can be ruled out only when clinical probability is not high. The age bands use the lower age of each decade, so the cut-off stays slightly conservative; the developer can compute age x 0.01 exactly instead. The adult cut-off is not validated in children. D-dimer rises in pregnancy (often >1 mg/L by the third trimester), after surgery, and with infection, cancer and older age. Assay-specific. Verified 2026-12-04: replaced with the Czech Society of Haematology (ČHS ČLS JEP) scheme published by Synlab CZ (mg/L FEU): 0-1 month up to 2.50, 1 month-50 y up to 0.50, then +0.01 per year of age up to 80 y. The Monagle-based paediatric population bands (lower limits 0.09-0.25, upper 0.39-0.56) are dropped; the neonatal upper limit goes from 2.81 to 2.5. The 90+ band (0.9) is dropped because the Czech scheme stops rising at 80, so 80+ stays at 0.8. The ADJUST-PE and ESC texts could not be reopened (OUP and JAMA blocked).",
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
		note: "Paediatric bands are Mayo's LC-MS/MS age bands, converted from ng/dL with x 0.0347. They are age bands, not Tanner stages, and puberty timing varies widely, so a 12-14-year-old can sit anywhere from prepubertal to adult values. Boys have a 'mini-puberty' peak at 1-3 months, then prepubertal values from about 6 months. The CALIPER (Architect immunoassay) tables could not be retrieved, so their bands are not used. Adults use the Roche Elecsys immunoassay ranges common in Central European labs (same as the current catalogue, plus an over-50 band). The Endocrine Society harmonised range for young men is 9.2-31.8 nmol/L. In men, below about 8-9 nmol/L is low and 8-12 nmol/L is borderline (EAU and Endocrine Society decision levels, alongside symptoms). Measure in the morning (7-11 am), fasting: levels can be 20-30% lower later in the day. Immunoassays are inaccurate at the low levels found in women and children, where LC-MS/MS is preferred; Mayo's LC-MS/MS adult female range is 0.28-2.1 nmol/L. Women's levels vary a little across the menstrual cycle; oral contraceptives lower them and polycystic ovary syndrome (PCOS) raises them. The female lower limit after 50 (0.10) comes from the Roche insert as remembered; the York page lists only upper limits. Verified 2026-12-04: adult ranges confirmed by Synlab CZ, which prints the Roche Elecsys values: men 18-51 y 8.64-29.0, from 51 y 6.68-25.7; women 21-51 y 0.29-1.67, from 51 y 0.10-1.42 (the female lower limit after menopause, flagged as remembered, is confirmed); women under 21 0.22-2.90. Band edges moved from 50 to 51 to match it, and women 18-21 now use 0.22-2.90. Ages 0-18 are replaced with ARUP LC-MS/MS age bands (newborn, 1-5 m, 6-24 m, 2-3, 4-5, 6-7, 8-9, 10-11, 12-13, 14-15, 16-17 y; converted with x 0.0347), because the Mayo paediatric catalogue could not be opened. ARUP LC-MS/MS adult women 18-59 y 9-55 ng/dL (0.31-1.91) and 60+ 5-32 ng/dL (0.17-1.11); Synlab immunoassay children are coarser (boys 1-7 y 0.10-1.12, girls <21 y 0.22-2.90).",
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
		note: "Strongly time-of-day dependent. The adult range is for a morning sample (Roche gives 6-10 am; 7-9 am is the usual target) and is the central 95% (133-537). The current catalogue's 166-507 is Roche's narrower 5th-95th percentile. An afternoon or evening sample is normally much lower (4-8 pm: 68-327), so comparing it with the morning range is misleading; the app should warn when sample time is unknown or not morning. CALIPER child bands are not strictly morning samples. No reliable infant band was found: newborns have low cortisol with no day-night rhythm until about 2-3 months, so ages 0-1 are left uncovered. Assay-dependent: Roche Cortisol II and LC-MS/MS read about 10-20% lower than older immunoassays. Pregnancy and oral oestrogen (the pill, HRT) raise total cortisol, up to 2-3 times, through binding protein; prednisolone cross-reacts in immunoassays, and dexamethasone suppresses cortisol. Verified 2026-12-04: CALIPER child bands confirmed (PMC7271758). Gap filled for 1-12 months with the ARUP LC-MS/MS morning range of 4.6-23.0 µg/dL = 127-635 nmol/L (x 27.6); 0-1 month is still uncovered. The adult 133-537 (Roche 2.5th-97.5th) could not be reopened (FDA and De Gruyter blocked). ARUP's Roche-based immunoassay confirms the narrower figures: 6-10 am 6.0-18.4 µg/dL (166-508 nmol/L) and 4-8 pm 2.7-10.5 µg/dL (75-290). Synlab CZ (Abbott) uses 102-536 nmol/L.",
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
		note: "1 ng/mL = 1 µg/L. Men only; women and children are not covered because PSA is near zero for them. Upper limits are age-specific 95th percentiles in men without prostate cancer (Oesterling, US), the same cut-offs Austria's Tyrol screening programme first used. European guidance is stricter for early detection: the EAU treats PSA of 3 or more at any age 50+ as worth a urology risk assessment or MRI, and Tyrol later halved its cut-offs. A value inside these bands is not proof that there is no cancer; the trend over time and free/total PSA matter more. Ejaculation, cycling, prostatitis, urinary infection and catheterisation raise PSA for days to weeks. Finasteride and dutasteride (5-alpha-reductase inhibitors) roughly halve it, so double the value before comparing. Differences between assays are about 10-20% (WHO vs Hybritech calibration). Verified 2026-12-04: changed to the age bands Synlab CZ prints: under 50 y 2.5, 50-60 y 3.5, 60-70 y 4.5, 70+ 6.5 µg/L (Oesterling values). The Mayo bands (<40 y 2.0, 80+ 7.2) were dropped because Mayo cannot be opened; Mayo's 7.2 for 80+ is the main difference. ARUP (US) uses a single 0-4.0 ng/mL.",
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
		note: "1 pg/mL = 1 ng/L. Children 0-17 (Nir, Roche assay): population 97.5th percentiles. Values are very high in the first days of life (up to about 12,000 in days 0-2) and fall steeply over the first year; adult cut-offs do not apply. Adults: decision limits. ESC 2021 has no age-specific rule-out: below 125 makes heart failure unlikely in a non-acute setting at any adult age, and below 300 in an acute one. Age stratification exists only for rule-in (HFA 2023: 125 / 250 / 500 non-acute; 450 / 900 / 1800 acute for <50 / 50-75 / >75 years). For 75 and over, the manufacturer's 450 is kept so that healthy older people are not routinely flagged; it lies between the ESC rule-out (125) and the HFA rule-in (500). Values are higher in women and in kidney disease, atrial fibrillation and older age, and lower in obesity. Sacubitril/valsartan does not affect NT-proBNP (it does raise BNP). Do not mix with BNP, which has different numbers. Verified 2026-12-04: from 3 months to 18 y the bands now use LIFE Child (Leipzig, Roche Elecsys, healthy children; PMC8916935) instead of Nir 2009: the 97.5th percentile at the start of each band, taking the higher of the two sexes (the table and the abstract disagree on which sex is higher in adolescence). LIFE Child is much lower than Nir at 1-3 y (380 against 675). Under 3 months still uses Nir (6500 under 1 month, 1000 to 3 months), unconfirmed. Adult manufacturer limits (<125 under 75 y, <450 from 75 y) match Synlab CZ. ESC published new heart failure guidelines on 2026-08-28 (EHJ). The full text is on OUP, which is blocked, so whether the 125/300 rule-out values changed is open.",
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
