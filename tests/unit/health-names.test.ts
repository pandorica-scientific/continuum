// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '#lib/health/catalogue.ts';
import {
	buildIndex,
	editDistance,
	learnedKey,
	matchName,
	normalizeName,
	searchAnalytes
} from '#lib/health/names.ts';

const index = buildIndex(CATALOGUE);
const key = (raw: string, unit?: string) => matchName(raw, index, { unit })?.key ?? null;

describe('normalizeName', () => {
	it('drops case, diacritics, punctuation and the specimen code', () => {
		expect(normalizeName('S-Glukóza').text).toBe('glukoza');
		expect(normalizeName('fS Glukosa').text).toBe('glukosa');
		expect(normalizeName('B-Leukocyty').text).toBe('leukocyty');
		expect(normalizeName('Glukóza (S)').text).toBe('glukoza');
		expect(normalizeName('Żelazo').text).toBe('zelazo');
		expect(normalizeName('Harnsäure').text).toBe('harnsaure');
		expect(normalizeName('γ-GT').text).toBe('gamma gt');
	});

	it('never drops the whole name — P alone is phosphorus', () => {
		expect(normalizeName('P').text).toBe('p');
		expect(normalizeName('S-P').text).toBe('p');
	});

	it('marks urine so it is matched to a urine test, never a blood test', () => {
		expect(normalizeName('U-Glukóza').urine).toBe(true);
		expect(key('U-Glukóza')).toBe('urine_glucose');
		expect(key('U-Kreatinin')).toBeNull();
		expect(learnedKey('U-Glukóza')).toBe('urine:glukoza');
		// A urine test chosen for a name printed without its U is learned as urine.
		expect(learnedKey('Glukóza', true)).toBe('urine:glukoza');
	});

	it('turns %, #, rel. and abs. into tokens', () => {
		expect(normalizeName('Neutrofily %').tokens).toContain('pct');
		expect(normalizeName('NEU#').tokens).toContain('abs');
		expect(normalizeName('Lymfocyty rel.').tokens).toContain('pct');
		expect(normalizeName('Lymfocyty absol.').tokens).toContain('abs');
	});
});

describe('matchName', () => {
	it('reads an unprefixed urine section by its words and its results', () => {
		const word = (raw: string) => matchName(raw, index, { unit: null, word: true })?.key ?? null;
		// Names only a urine test has.
		expect(key('pH')).toBe('urine_ph');
		expect(key('Specif.hustota', 'g/l')).toBe('urine_sg');
		expect(key('Urobilinogen', 'µmol/l')).toBe('urine_urobilinogen');
		expect(word('Ketolátky')).toBe('urine_ketones');
		expect(key('Hlen', 'arb.j.')).toBe('urine_mucus');
		expect(key('Bakterie', '10^6/l')).toBe('urine_bacteria');
		// Names blood tests have too: a word result is urine, a figure is blood.
		expect(word('Glukóza')).toBe('urine_glucose');
		expect(key('Glukóza', 'mmol/l')).toBe('glucose');
		expect(word('Bilirubin')).toBe('urine_bilirubin');
		expect(key('Bilirubin', 'µmol/l')).toBe('bilirubin');
		expect(word('Bílkovina')).toBe('urine_protein');
		expect(word('Krev')).toBe('urine_blood');
		expect(word('Leukocyty')).toBe('urine_leukocytes');
		expect(key('Leukocyty', '10^9/l')).toBe('wbc');
	});

	it('matches names in all five languages', () => {
		expect(key('Glukóza')).toBe('glucose');
		expect(key('Glucose')).toBe('glucose');
		expect(key('Glukoza')).toBe('glucose');
		expect(key('Glukose')).toBe('glucose');
		expect(key('Glucosa')).toBe('glucose');
		expect(key('Hämoglobin')).toBe('hgb');
		expect(key('Hemoglobina')).toBe('hgb');
		expect(key('Kreatynina')).toBe('creatinine');
		expect(key('Ácido úrico')).toBe('uric_acid');
		expect(key('Cholesterol celkový')).toBe('cholesterol');
		expect(key('Triglicéridos')).toBe('triglycerides');
	});

	it('matches the acronyms labs print', () => {
		expect(key('ALT')).toBe('alt');
		expect(key('ALAT')).toBe('alt');
		expect(key('GPT')).toBe('alt');
		expect(key('GMT')).toBe('ggt');
		expect(key('γ-GT')).toBe('ggt');
		expect(key('fT4')).toBe('ft4');
		expect(key('HbA1c')).toBe('hba1c');
		expect(key('25(OH)D')).toBe('vitamin_d');
		expect(key('Na')).toBe('sodium');
		expect(key('K')).toBe('potassium');
	});

	it('matches shortened names whose words start the real ones', () => {
		expect(key('Chol. celk.')).toBe('cholesterol');
		expect(key('Bilir. celk.')).toBe('bilirubin');
		expect(key('Kys. močová')).toBe('uric_acid');
		expect(key('Krea')).toBe('creatinine');
		expect(key('Trigl.')).toBe('triglycerides');
		expect(match('Chol. celk.')?.by).toBe('abbreviation');
	});

	it('forgives one slip in a long name, as OCR makes', () => {
		expect(key('Kreatinim')).toBe('creatinine');
		expect(key('Cholesterol celkovy')).toBe('cholesterol');
		expect(key('Trombocyfy')).toBe('plt');
	});

	it('does not stretch a short name into another test', () => {
		// TSH and FSH are one letter apart; FSH is not in the catalogue.
		expect(key('FSH')).toBeNull();
		expect(key('Ch')).toBeNull();
	});

	it('lets the unit choose between a share and a count', () => {
		expect(key('Neutrofily', '%')).toBe('neut_pct');
		expect(key('Neutrofily', '10^9/l')).toBe('neut_abs');
		expect(key('Lymphozyten', 'G/l')).toBe('lymph_abs');
		expect(key('Neutrofily %')).toBe('neut_pct');
		expect(key('NEU#')).toBe('neut_abs');
		expect(match('Neutrofily')?.ambiguous).toBe(true);
	});

	it('tells aPTT in seconds from aPTT as a ratio by the unit, or the lack of one', () => {
		expect(key('APTT', 's')).toBe('aptt');
		expect(key('aPTT', 'sec')).toBe('aptt');
		expect(key('APTT', 'R')).toBe('aptt_ratio');
		expect(key('APTT', 'ratio')).toBe('aptt_ratio');
		expect(key('APTT', '1')).toBe('aptt_ratio');
		// Read off a report with nothing printed beside the figure.
		expect(matchName('APTT', index, { unit: null })?.key).toBe('aptt_ratio');
		expect(matchName('APTT', index, { unit: '' })?.ambiguous).toBe(false);
		expect(key('APTT-R')).toBe('aptt_ratio');
		// No unit known at all, as when searching: still undecided.
		expect(match('APTT')?.ambiguous).toBe(true);
		// A blood count with its unit missing is not pushed either way.
		expect(matchName('Neutrofily', index, { unit: null })?.ambiguous).toBe(true);
	});

	it('prefers what the household confirmed last time', () => {
		const learned = new Map([[learnedKey('Spec. glyk. index'), 'hba1c']]);
		expect(matchName('Spec. glyk. index', index, { learned })).toEqual({
			key: 'hba1c',
			by: 'learned',
			ambiguous: false
		});
	});

	it('ignores a method note in parentheses', () => {
		expect(key('Glukóza (enzymaticky)')).toBe('glucose');
		expect(key('eGFR (CKD-EPI 2021)')).toBe('egfr');
	});
});

function match(raw: string) {
	return matchName(raw, index);
}

describe('searchAnalytes', () => {
	it('finds a test by any name, in any language, or by its start', () => {
		expect(searchAnalytes('glyk', index)).toContain('hba1c');
		expect(searchAnalytes('a1c', index)[0]).toBe('hba1c');
		expect(searchAnalytes('zelazo', index)[0]).toBe('iron');
		expect(searchAnalytes('vit d', index)[0]).toBe('vitamin_d');
	});
});

describe('editDistance', () => {
	it('counts a transposition as one edit', () => {
		expect(editDistance('kreatinin', 'kraetinin')).toBe(1);
		expect(editDistance('abc', 'abc')).toBe(0);
		expect(editDistance('abc', 'xyz', 1)).toBe(2);
	});
});

describe('customKey', () => {
	it('spells a Latin name and keeps names it cannot spell apart', async () => {
		const { customKey } = await import('#lib/health/analytes.ts');
		expect(customKey('Cystatin C')).toBe('custom_cystatin_c');
		expect(customKey('Kyselina močová')).toBe('custom_kyselina_mocova');
		const ferritin = customKey('Ферритин');
		const glucose = customKey('Глюкоза');
		expect(ferritin).toMatch(/^custom_[a-z0-9_]+$/);
		expect(ferritin).not.toBe(glucose);
		expect(customKey('Ферритин')).toBe(ferritin);
		expect(customKey('Ферритин 2')).not.toBe(customKey('Глюкоза 2'));
	});
});
