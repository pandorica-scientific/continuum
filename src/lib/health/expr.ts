// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The small language the health patterns and derived values are written in.
 *
 *     tsh > tsh.high AND ft4 < ft4.low
 *     calcium + 0.02 * (40 - albumin)
 *     142 * pow(min(creatinine / 61.9, 1), -0.241) * ...
 *
 * Numbers, names (a test key, `key.low` / `key.high` for the range that
 * applies to the person, a derived value's key, `age`, `female`, `male`),
 * `+ - * /`, comparisons, `AND` / `OR` / `NOT`, parentheses, and the functions
 * `min`, `max`, `pow`, `abs`, `ln`, `exp`, `sqrt`.
 *
 * A name with no value is unknown, not zero, and unknown spreads the way it
 * does in SQL: `x > 3` is unknown, `unknown AND false` is false, `unknown OR
 * true` is true. A rule fires only when its condition comes out true, so a
 * rule about TSH and FT4 says nothing about a report with only TSH on it
 * rather than guessing at the other half.
 *
 * Parsed once into a tree and evaluated as often as needed; a rule that does
 * not parse is a programming error and throws when the module loads, which
 * the unit tests turn into a failing build.
 */

export type Value = number | boolean | null;

export type Node =
	| { kind: 'num'; value: number }
	| { kind: 'name'; name: string }
	| { kind: 'unary'; op: '-' | 'NOT'; arg: Node }
	| { kind: 'binary'; op: BinaryOp; left: Node; right: Node }
	| { kind: 'call'; fn: FnName; args: Node[] };

type BinaryOp = '+' | '-' | '*' | '/' | '<' | '<=' | '>' | '>=' | '==' | '!=' | 'AND' | 'OR';

const FUNCTIONS = {
	min: (args: number[]) => Math.min(...args),
	max: (args: number[]) => Math.max(...args),
	pow: ([base, exponent]: number[]) => Math.pow(base, exponent),
	abs: ([x]: number[]) => Math.abs(x),
	ln: ([x]: number[]) => (x > 0 ? Math.log(x) : NaN),
	exp: ([x]: number[]) => Math.exp(x),
	sqrt: ([x]: number[]) => (x >= 0 ? Math.sqrt(x) : NaN)
} as const;

type FnName = keyof typeof FUNCTIONS;

type Token =
	{ t: 'num'; v: number } | { t: 'name'; v: string } | { t: 'op'; v: string } | { t: 'end' };

function tokenize(source: string): Token[] {
	const tokens: Token[] = [];
	const re =
		/\s*(?:(\d+(?:\.\d+)?(?:e-?\d+)?)|([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)?)|(<=|>=|==|!=|[-+*/()<>,]))/gy;
	let index = 0;
	while (index < source.length) {
		if (/^\s*$/.test(source.slice(index))) break;
		re.lastIndex = index;
		const match = re.exec(source);
		if (!match) throw new SyntaxError(`Cannot read "${source.slice(index)}" in: ${source}`);
		index = re.lastIndex;
		if (match[1] !== undefined) tokens.push({ t: 'num', v: Number(match[1]) });
		else if (match[2] !== undefined) {
			const word = match[2];
			const upper = word.toUpperCase();
			if (upper === 'AND' || upper === 'OR' || upper === 'NOT') tokens.push({ t: 'op', v: upper });
			else tokens.push({ t: 'name', v: word });
		} else tokens.push({ t: 'op', v: match[3] });
	}
	tokens.push({ t: 'end' });
	return tokens;
}

/** Parse an expression. Throws a SyntaxError naming the expression when it is not one. */
export function parse(source: string): Node {
	const tokens = tokenize(source);
	let at = 0;
	const peek = () => tokens[at];
	const isOp = (v: string) => {
		const token = peek();
		return token.t === 'op' && token.v === v;
	};
	const expect = (v: string) => {
		if (!isOp(v)) throw new SyntaxError(`Expected "${v}" in: ${source}`);
		at++;
	};

	// Precedence, loosest first: OR, AND, NOT, comparison, + -, * /, unary -.
	function or(): Node {
		let left = and();
		while (isOp('OR')) {
			at++;
			left = { kind: 'binary', op: 'OR', left, right: and() };
		}
		return left;
	}
	function and(): Node {
		let left = not();
		while (isOp('AND')) {
			at++;
			left = { kind: 'binary', op: 'AND', left, right: not() };
		}
		return left;
	}
	function not(): Node {
		if (isOp('NOT')) {
			at++;
			return { kind: 'unary', op: 'NOT', arg: not() };
		}
		return comparison();
	}
	function comparison(): Node {
		const left = sum();
		for (const op of ['<=', '>=', '==', '!=', '<', '>'] as const) {
			if (isOp(op)) {
				at++;
				return { kind: 'binary', op, left, right: sum() };
			}
		}
		return left;
	}
	function sum(): Node {
		let left = product();
		while (isOp('+') || isOp('-')) {
			const op = (tokens[at++] as { v: '+' | '-' }).v;
			left = { kind: 'binary', op, left, right: product() };
		}
		return left;
	}
	function product(): Node {
		let left = unary();
		while (isOp('*') || isOp('/')) {
			const op = (tokens[at++] as { v: '*' | '/' }).v;
			left = { kind: 'binary', op, left, right: unary() };
		}
		return left;
	}
	function unary(): Node {
		if (isOp('-')) {
			at++;
			return { kind: 'unary', op: '-', arg: unary() };
		}
		return atom();
	}
	function atom(): Node {
		const token = peek();
		if (token.t === 'num') {
			at++;
			return { kind: 'num', value: token.v };
		}
		if (token.t === 'name') {
			at++;
			if (isOp('(')) {
				if (!(token.v in FUNCTIONS))
					throw new SyntaxError(`Unknown function ${token.v} in: ${source}`);
				at++;
				const args: Node[] = [or()];
				while (isOp(',')) {
					at++;
					args.push(or());
				}
				expect(')');
				return { kind: 'call', fn: token.v as FnName, args };
			}
			return { kind: 'name', name: token.v };
		}
		if (isOp('(')) {
			at++;
			const inner = or();
			expect(')');
			return inner;
		}
		throw new SyntaxError(`Unexpected ${token.t === 'end' ? 'end' : `"${token.v}"`} in: ${source}`);
	}

	const tree = or();
	if (peek().t !== 'end')
		throw new SyntaxError(`Unexpected "${(peek() as { v: string }).v}" in: ${source}`);
	return tree;
}

/** Every name an expression reads, so a rule can say which tests it needs. */
export function namesIn(node: Node): string[] {
	const out = new Set<string>();
	const walk = (n: Node) => {
		if (n.kind === 'name') out.add(n.name);
		else if (n.kind === 'unary') walk(n.arg);
		else if (n.kind === 'binary') {
			walk(n.left);
			walk(n.right);
		} else if (n.kind === 'call') n.args.forEach(walk);
	};
	walk(node);
	return [...out];
}

const asNumber = (v: Value): number | null =>
	typeof v === 'number'
		? Number.isFinite(v)
			? v
			: null
		: typeof v === 'boolean'
			? v
				? 1
				: 0
			: null;
const asBool = (v: Value): boolean | null =>
	v === null ? null : typeof v === 'boolean' ? v : v !== 0;

/** Evaluate a tree. `lookup` answers a name, or null when it has no value. */
export function evaluate(node: Node, lookup: (name: string) => Value): Value {
	switch (node.kind) {
		case 'num':
			return node.value;
		case 'name':
			return lookup(node.name);
		case 'unary': {
			const arg = evaluate(node.arg, lookup);
			if (node.op === 'NOT') {
				const b = asBool(arg);
				return b === null ? null : !b;
			}
			const n = asNumber(arg);
			return n === null ? null : -n;
		}
		case 'call': {
			const args = node.args.map((a) => asNumber(evaluate(a, lookup)));
			if (args.some((a) => a === null)) return null;
			const result = FUNCTIONS[node.fn](args as number[]);
			return Number.isFinite(result) ? result : null;
		}
		case 'binary': {
			if (node.op === 'AND' || node.op === 'OR') {
				const left = asBool(evaluate(node.left, lookup));
				const right = asBool(evaluate(node.right, lookup));
				if (node.op === 'AND') {
					if (left === false || right === false) return false;
					return left === null || right === null ? null : true;
				}
				if (left === true || right === true) return true;
				return left === null || right === null ? null : false;
			}
			const left = asNumber(evaluate(node.left, lookup));
			const right = asNumber(evaluate(node.right, lookup));
			if (left === null || right === null) return null;
			switch (node.op) {
				case '+':
					return left + right;
				case '-':
					return left - right;
				case '*':
					return left * right;
				case '/':
					return right === 0 ? null : left / right;
				case '<':
					return left < right;
				case '<=':
					return left <= right;
				case '>':
					return left > right;
				case '>=':
					return left >= right;
				case '==':
					return left === right;
				case '!=':
					return left !== right;
			}
		}
	}
}
