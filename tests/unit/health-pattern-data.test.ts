// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '#lib/health/catalogue.ts';
import { PATTERN_DATA } from '#lib/health/pattern-data.ts';
import { compile, matchMedicine } from '#lib/health/patterns.ts';
import { typicalRange } from '#lib/health/ranges.ts';

const known = new Set(CATALOGUE.map((analyte) => analyte.key));
const derivedKeys = new Set(PATTERN_DATA.derived.map((d) => d.key));
const classes = new Set(PATTERN_DATA.medications.flatMap((m) => [m.generic, ...m.classes]));

describe('the pattern data', () => {
	it('parses every formula and rule, reading only tests and derived values that exist', () => {
		expect(() => compile(PATTERN_DATA, known)).not.toThrow();
	});

	it('matches a single drug to itself, not to a combination containing it', () => {
		const generics = (name: string) =>
			matchMedicine(name, PATTERN_DATA.medications).map((m) => m.generic);
		expect(generics('Valsartan 80 mg')).toEqual(['valsartan']);
		expect(generics('Entresto 49/51 mg')).toEqual(['sacubitril/valsartan']);
	});

	it('names each thing once', () => {
		const ids = [
			...PATTERN_DATA.derived.map((d) => d.key),
			...PATTERN_DATA.rules.map((r) => r.id),
			...PATTERN_DATA.trends.map((t) => t.id)
		];
		expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
		for (const key of derivedKeys) expect(known.has(key), key).toBe(false);
	});

	it('only requires or excuses medicine classes some medicine belongs to', () => {
		const used = [...PATTERN_DATA.rules, ...PATTERN_DATA.trends].flatMap((r) => [
			...(r.medication?.allOf ?? []),
			...(r.medication?.anyOf ?? []),
			...(r.unlessMedication ?? [])
		]);
		expect(used.filter((cls) => !classes.has(cls))).toEqual([]);
	});

	it('points every trend and medicine effect at a test or derived value', () => {
		const exists = (key: string) => known.has(key) || derivedKeys.has(key);
		expect(PATTERN_DATA.trends.map((t) => t.analyte).filter((k) => !exists(k))).toEqual([]);
		expect(
			PATTERN_DATA.medications
				.flatMap((m) => m.affects.map((a) => a.analyte))
				.filter((k) => !exists(k))
		).toEqual([]);
	});

	it('gives every persistent trend a limit to stay past', () => {
		const limitless = PATTERN_DATA.trends.filter(
			(t) =>
				t.shape === 'persistent' &&
				[t.above, t.atLeast, t.below, t.atMost, t.outside].every((v) => v === undefined)
		);
		expect(limitless.map((t) => t.id)).toEqual([]);
	});

	it('gives every item a source', () => {
		const unsourced = [
			...PATTERN_DATA.derived.filter((d) => d.sources.length === 0).map((d) => d.key),
			...PATTERN_DATA.rules.filter((r) => r.sources.length === 0).map((r) => r.id),
			...PATTERN_DATA.trends.filter((t) => t.sources.length === 0).map((t) => t.id),
			...PATTERN_DATA.medications.filter((m) => m.sources.length === 0).map((m) => m.generic)
		];
		expect(unsourced).toEqual([]);
	});

	it('explains below and above range only for tests that exist, with sources', () => {
		const outside = PATTERN_DATA.outside ?? [];
		expect(outside.map((d) => d.key).filter((k) => !known.has(k))).toEqual([]);
		const sides = outside.flatMap((d) => [d.low, d.high]).filter((t) => t !== null);
		expect(sides.filter((t) => t.sources.length === 0).map((t) => t.title)).toEqual([]);
	});

	it('puts critical spans past the typical adult range, on the right side, nearest first', () => {
		const wrong = (PATTERN_DATA.outside ?? []).flatMap((d) => {
			const analyte = CATALOGUE.find((a) => a.key === d.key)!;
			const adult = typicalRange(analyte.ranges, { sex: 'male', age: 40 });
			const bad: string[] = [];
			const below = d.low?.critical;
			const above = d.high?.critical;
			if (below && adult?.low != null && below.from >= adult.low) bad.push(`${d.key} low`);
			if (above && adult?.high != null && above.from <= adult.high) bad.push(`${d.key} high`);
			if (below && below.to > below.from) bad.push(`${d.key} low order`);
			if (above && above.to < above.from) bad.push(`${d.key} high order`);
			return bad;
		});
		expect(wrong).toEqual([]);
	});

	it('cites a critical-value list once, and only beside a span it gave', () => {
		const lists = [
			/Šonjić|Croatian Chamber/,
			/Campbell CA, Horvath/,
			/Shah A, Dohner/,
			/Yang D et al|ICSH/
		];
		const wrong = (PATTERN_DATA.outside ?? []).flatMap((d) =>
			(['low', 'high'] as const).flatMap((side) => {
				const t = d[side];
				if (!t) return [];
				return lists.flatMap((list) => {
					const n = t.sources.filter((s) => list.test(s)).length;
					if (n > 1) return [`${d.key}.${side} cites ${list.source} ${n} times`];
					if (n === 1 && !t.critical) return [`${d.key}.${side} cites ${list.source} with no span`];
					return [];
				});
			})
		);
		expect(wrong).toEqual([]);
		const stale = (PATTERN_DATA.outside ?? []).flatMap((d) =>
			[d.low, d.high].flatMap((t) => t?.sources.filter((s) => /telephone limits/i.test(s)) ?? [])
		);
		expect(stale).toEqual([]);
	});

	it('pairs two different tests once each, with a source and something to say', () => {
		const pairs = PATTERN_DATA.pairs ?? [];
		const seen = pairs.map((p) => [p.a, p.b].sort().join('+'));
		expect(seen.filter((k, i) => seen.indexOf(k) !== i)).toEqual([]);
		expect(pairs.filter((p) => p.a === p.b).map((p) => p.id)).toEqual([]);
		expect(pairs.filter((p) => p.sources.length === 0).map((p) => p.id)).toEqual([]);
		expect(
			pairs.filter((p) => !p.together && !p.aAlone && !p.bAlone && !p.opposite).map((p) => p.id)
		).toEqual([]);
	});

	it('has a reference change value only for tests that exist', () => {
		const keys = Object.keys(PATTERN_DATA.variation ?? {});
		expect(keys.filter((k) => !known.has(k))).toEqual([]);
		for (const v of Object.values(PATTERN_DATA.variation ?? {})) {
			expect(v.rcvUp).toBeGreaterThan(0);
			expect(v.rcvDown).toBeGreaterThan(0);
		}
	});

	it('describes rather than tells the reader what to do', () => {
		const directive =
			/\b(worth (asking|raising|discussing|booking|contacting|mentioning)|ask your|contact (your|a) |book(ing)? a|see (your|a) (doctor|gp)|should|must|don't|today|as soon as)\b/i;
		const texts = [
			...PATTERN_DATA.rules.map((r) => [r.id, r.says] as const),
			...PATTERN_DATA.trends.map((t) => [t.id, t.says] as const),
			...(PATTERN_DATA.outside ?? []).flatMap((d) =>
				[d.low, d.high].filter((t) => t !== null).map((t) => [d.key, t.says] as const)
			),
			...(PATTERN_DATA.pairs ?? []).flatMap((p) =>
				[p.together, p.aAlone, p.bAlone, p.opposite]
					.filter((t) => t != null)
					.map((t) => [p.id, t.says] as const)
			),
			...PATTERN_DATA.medications.flatMap((m) =>
				m.affects.map((a) => [`${m.generic} → ${a.analyte}`, a.how] as const)
			)
		];
		expect(texts.filter(([, says]) => directive.test(says)).map(([id]) => id)).toEqual([]);
	});

	it('never words a finding as a diagnosis', () => {
		const diagnostic =
			/\byou have (diabetes|anaemia|anemia|hypo|hyper|kidney disease|liver disease|cancer|gout)|\byou are (diabetic|anaemic|hypothyroid)\b|\bdiagnos(is|ed) (of|with)\b/i;
		expect(PATTERN_DATA.rules.filter((r) => diagnostic.test(r.says)).map((r) => r.id)).toEqual([]);
		expect(PATTERN_DATA.trends.filter((t) => diagnostic.test(t.says)).map((t) => t.id)).toEqual([]);
		const texts = [
			...(PATTERN_DATA.outside ?? []).flatMap((d) => [d.low, d.high]),
			...(PATTERN_DATA.pairs ?? []).flatMap((p) => [p.together, p.aAlone, p.bAlone, p.opposite])
		].filter((t) => t != null);
		expect(texts.filter((t) => diagnostic.test(t.says)).map((t) => t.title)).toEqual([]);
	});
});
