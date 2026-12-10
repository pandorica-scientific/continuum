// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { evaluate, namesIn, parse, type Value } from '#lib/health/expr.ts';

const run = (source: string, values: Record<string, Value> = {}) =>
	evaluate(parse(source), (name) => (name in values ? values[name] : null));

describe('health expressions', () => {
	it('does arithmetic with the usual precedence', () => {
		expect(run('1 + 2 * 3')).toBe(7);
		expect(run('(1 + 2) * 3')).toBe(9);
		expect(run('-2 * -3')).toBe(6);
		expect(run('10 / 4')).toBe(2.5);
		expect(run('2.5e-1 * 4')).toBe(1);
	});

	it('reads test keys and their range bounds', () => {
		const values = { tsh: 6.2, 'tsh.high': 4.2, ft4: 10, 'ft4.low': 12 };
		expect(run('tsh > tsh.high AND ft4 < ft4.low', values)).toBe(true);
		expect(run('tsh > tsh.high AND ft4 >= ft4.low', values)).toBe(false);
	});

	it('computes a corrected calcium', () => {
		expect(run('calcium + 0.02 * (40 - albumin)', { calcium: 2.1, albumin: 30 })).toBeCloseTo(2.3);
	});

	it('treats a missing value as unknown, the way SQL does', () => {
		expect(run('tsh > 4 AND ft4 < 12', { tsh: 6 })).toBeNull();
		expect(run('tsh > 4 AND ft4 < 12', { tsh: 3 })).toBe(false);
		expect(run('tsh > 4 OR ft4 < 12', { tsh: 6 })).toBe(true);
		expect(run('NOT (ft4 < 12)', {})).toBeNull();
		expect(run('ft4 + 1', {})).toBeNull();
	});

	it('calls functions and refuses what has no answer', () => {
		expect(run('min(3, 1, 2)')).toBe(1);
		expect(run('pow(2, 10)')).toBe(1024);
		expect(run('ln(0)')).toBeNull();
		expect(run('1 / 0')).toBeNull();
	});

	it('uses booleans as numbers for sex terms', () => {
		expect(run('100 * (1 + 0.012 * female)', { female: true })).toBeCloseTo(101.2);
		expect(run('100 * (1 + 0.012 * female)', { female: false })).toBe(100);
	});

	it('lists the names an expression reads', () => {
		expect(namesIn(parse('tsh > tsh.high AND pow(ft4, 2) < 3')).sort()).toEqual([
			'ft4',
			'tsh',
			'tsh.high'
		]);
	});

	it('refuses what it cannot read', () => {
		expect(() => parse('tsh >')).toThrow(SyntaxError);
		expect(() => parse('tsh ? 3')).toThrow(SyntaxError);
		expect(() => parse('foo(1)')).toThrow(/Unknown function/);
		expect(() => parse('(1 + 2')).toThrow(SyntaxError);
	});
});
