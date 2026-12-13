// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The catalogue and the household's own tests, as one set of analytes.
 *
 * Client-safe: the review form searches and converts in the browser with the
 * same registry the server files with, so what it previews is what is saved.
 */
import { ANALYTE_CATEGORIES, CATALOGUE, type Analyte, type AnalyteCategory } from './catalogue';

/** A household's own test, as the server hands it over. */
export interface CustomAnalyte {
	key: string;
	name: string;
	category: string;
	canonicalUnit: string;
	decimals: number;
	aliases: string[];
}

export interface HealthAnalyte extends Omit<Analyte, 'plausible'> {
	plausible?: Analyte['plausible'];
	custom: boolean;
}

function categoryOf(raw: string): AnalyteCategory {
	return raw in ANALYTE_CATEGORIES ? (raw as AnalyteCategory) : 'other';
}

export function fromCustom(custom: CustomAnalyte): HealthAnalyte {
	return {
		key: custom.key,
		category: categoryOf(custom.category),
		names: { en: custom.name },
		aliases: custom.aliases,
		canonicalUnit: custom.canonicalUnit,
		decimals: custom.decimals,
		ranges: [],
		// A household's own urine test is matched as urine, like the catalogue's.
		...(custom.category === 'urine' ? { specimen: 'urine' as const } : {}),
		custom: true
	};
}

export function analyteRegistry(customs: readonly CustomAnalyte[]): Map<string, HealthAnalyte> {
	const registry = new Map<string, HealthAnalyte>();
	for (const analyte of CATALOGUE) registry.set(analyte.key, { ...analyte, custom: false });
	for (const custom of customs) registry.set(custom.key, fromCustom(custom));
	return registry;
}

/**
 * The key a new household test is stored under: `custom_` and the name's
 * letters. The prefix is what keeps it from ever colliding with a key the
 * catalogue adds later, and the database refuses any other shape.
 */
export function customKey(name: string): string {
	const folded = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
	const slug = folded
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '')
		.slice(0, 40);
	// Letters the slug cannot spell (Cyrillic, Greek, …) would otherwise make
	// every such name the same key; a short hash of the name keeps them apart,
	// and the same name still gives the same key.
	const unspelled = /[^\p{ASCII}]/u.test(folded.replace(/[^\p{L}\p{N}]/gu, ''));
	const tail = unspelled ? nameHash(name.trim().toLowerCase()) : '';
	return `custom_${[slug, tail].filter(Boolean).join('_') || 'test'}`;
}

/** FNV-1a, 32 bits, as eight hex digits: short, stable, and only ever a tiebreak. */
function nameHash(text: string): string {
	let hash = 0x811c9dc5;
	for (const char of text) {
		hash ^= char.codePointAt(0)!;
		hash = Math.imul(hash, 0x01000193) >>> 0;
	}
	return hash.toString(16).padStart(8, '0');
}

/** The name a screen shows: the English one, which every analyte has. */
export function analyteLabel(analyte: Pick<Analyte, 'names'>): string {
	return analyte.names.en;
}

/** Categories in the order the catalogue declares them, with labels. */
export const CATEGORY_ORDER = Object.keys(ANALYTE_CATEGORIES) as AnalyteCategory[];
