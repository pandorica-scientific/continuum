// SPDX-License-Identifier: AGPL-3.0-or-later
// The icon set, drawn as inline SVG primitives.
//
// No library and no CDN: this ships as a self-hosted package, so the icons are
// data in the bundle rather than a font or a fetch. Every icon is authored on a
// 24 viewBox with no fill, `currentColor` stroke, 1.7 width and round caps —
// change those in Icon.svelte, not here.
//
// Primitives rather than raw markup so nothing needs `{@html}` and a typo in a
// path cannot inject anything.

export type IconPrimitive =
	| { path: string }
	| { circle: [cx: number, cy: number, r: number] }
	| { rect: [x: number, y: number, w: number, h: number, r: number] }
	| { line: [x1: number, y1: number, x2: number, y2: number] };

export const ICONS = {
	// Areas and screens
	compass: [{ circle: [12, 12, 9] }, { path: 'M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1z' }],
	flow: [{ path: 'M3 12h5l4-7h9' }, { path: 'M8 12l4 7h9' }, { path: 'M18 2.5 21 5l-3 2.5' }],
	bank: [
		{ path: 'M3 10 12 4.5 21 10' },
		{ line: [5.5, 10.5, 5.5, 18] },
		{ line: [12, 10.5, 12, 18] },
		{ line: [18.5, 10.5, 18.5, 18] },
		{ line: [3, 20.5, 21, 20.5] }
	],
	ledger: [
		{ path: 'M5 4.8A1.8 1.8 0 0 1 6.8 3H19v18H6.8A1.8 1.8 0 0 1 5 19.2z' },
		{ line: [9, 3, 9, 21] }
	],
	receipt: [
		{ path: 'M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z' },
		{ line: [9, 8, 15, 8] },
		{ line: [9, 12, 15, 12] }
	],
	inbox: [
		{ line: [12, 3, 12, 13] },
		{ path: 'M8 9.5l4 4 4-4' },
		{ path: 'M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3' }
	],
	sliders: [
		{ line: [3.5, 8, 20.5, 8] },
		{ circle: [9, 8, 2.2] },
		{ line: [3.5, 16, 20.5, 16] },
		{ circle: [15, 16, 2.2] }
	],
	tag: [
		{ path: 'M3 12.6V4.4A1.4 1.4 0 0 1 4.4 3h8.2L21 11.4 12.6 21z' },
		{ circle: [7.6, 7.6, 1.5] }
	],
	buildings: [
		{ path: 'M4 21V8.5L11 5v16' },
		{ path: 'M11 21V11l8-2.5V21' },
		{ line: [3, 21, 21, 21] },
		{ line: [7, 10.5, 7.8, 10.5] },
		{ line: [14.5, 14, 15.3, 14] }
	],
	chart: [{ path: 'M4 16l4.5-4.5 3 3L18 8' }, { path: 'M14.5 8H18v3.5' }, { path: 'M3 3v17h18' }],
	card: [
		{ rect: [2.5, 5, 19, 14, 2.5] },
		{ line: [2.5, 10, 21.5, 10] },
		{ line: [6, 14.5, 10, 14.5] }
	],
	// A wallet, for Salary. Distinct from `card` (Loans) and `bank` (Accounts):
	// the flap and the stud read as something money arrives INTO, which is what
	// separates it from the two icons it sits nearest in the sidebar.
	wallet: [
		{ rect: [2.5, 6, 19, 13, 2.5] },
		{ path: 'M2.5 9.5h12A1.5 1.5 0 0 1 16 11v3a1.5 1.5 0 0 1-1.5 1.5h-12' },
		{ circle: [17.5, 12.5, 1.1] }
	],
	target: [{ circle: [12, 12, 9] }, { circle: [12, 12, 5] }, { circle: [12, 12, 1.4] }],
	house: [{ path: 'M3 10.6 12 3.5l9 7.1' }, { path: 'M5.6 9.6V20.5h12.8V9.6' }],
	calendar: [
		{ rect: [3, 5, 18, 16, 2.5] },
		{ line: [3, 10, 21, 10] },
		{ line: [8, 3, 8, 7] },
		{ line: [16, 3, 16, 7] }
	],
	folders: [
		{
			path: 'M3 7.6A1.6 1.6 0 0 1 4.6 6H9l2.2 2.6h8.2A1.6 1.6 0 0 1 21 10.2v8.2A1.6 1.6 0 0 1 19.4 20H4.6A1.6 1.6 0 0 1 3 18.4z'
		}
	],
	// A ring with a stem and a dot, rather than a glyph "i": drawn as strokes it
	// stays legible at 14px and matches the weight of every other icon here.
	info: [{ circle: [12, 12, 9] }, { line: [12, 11, 12, 16.5] }, { line: [12, 7.8, 12, 8.2] }],
	// Two figures rather than one: a single head-and-shoulders reads as "my
	// profile", and this list is other people, not the person looking at it.
	// The second figure is drawn as two open arcs so it stays legible at 18px
	// without becoming a smudge behind the first.
	people: [
		{ circle: [9.2, 8.4, 3.1] },
		{ path: 'M3.6 19.4a5.6 5.6 0 0 1 11.2 0' },
		{ path: 'M15.6 5.7a3.1 3.1 0 0 1 0 5.4' },
		{ path: 'M17.2 13.6a5.6 5.6 0 0 1 3.2 5.8' }
	],
	// Life, and its four screens.
	//
	// The area mark is a framed picture — a landscape under a sun — because the
	// area is the household's own record of itself, and every other candidate
	// (a heart, a star, a smile) reads as a rating rather than as a subject.
	life: [
		{ rect: [3, 4.5, 18, 15, 2.5] },
		{ path: 'M3.6 16.8 8.6 11.8l3.3 3.3 3.1-2.9 4.4 4.4' },
		{ circle: [8.4, 9.2, 1.35] }
	],
	// One clasp, not two: at 19px a second clasp closes up into the handle.
	suitcase: [
		{ rect: [3, 7.5, 18, 12.5, 2.5] },
		{ path: 'M9 7.5V5.6A1.6 1.6 0 0 1 10.6 4h2.8A1.6 1.6 0 0 1 15 5.6v1.9' },
		{ line: [12, 11, 12, 16.5] }
	],
	// A meridian and a parallel, and only one of each. Three lines make a
	// wireframe ball; two make a globe.
	globe: [
		{ circle: [12, 12, 9] },
		{ path: 'M12 3a13.5 13.5 0 0 1 0 18a13.5 13.5 0 0 1 0-18' },
		{ line: [3.2, 10.4, 20.8, 10.4] }
	],
	// The crown is three arcs over a band. Drawn as one path so the arcs meet
	// cleanly instead of showing three round caps along the top.
	chefhat: [
		{ path: 'M6.5 13.2a3.6 3.6 0 1 1 1.6-6.8a4.2 4.2 0 0 1 7.8 0a3.6 3.6 0 1 1 1.6 6.8z' },
		{ path: 'M6.5 13.2V18a1.6 1.6 0 0 0 1.6 1.6h7.8A1.6 1.6 0 0 0 17.5 18v-4.8' },
		{ line: [6.9, 16.2, 17.1, 16.2] }
	],
	// Shoulders, not a cylinder: the taper is the whole reason this reads as a
	// bottle at 19px rather than as a battery.
	bottle: [
		{
			path: 'M9.9 3h4.2v4.4l2.6 3.4a3.4 3.4 0 0 1 .7 2.1v6.1a2.2 2.2 0 0 1-2.2 2.2H8.8a2.2 2.2 0 0 1-2.2-2.2v-6.1a3.4 3.4 0 0 1 .7-2.1l2.6-3.4z'
		},
		{ line: [6.9, 15.2, 17.1, 15.2] }
	],
	// What a trip is made of. Four marks rather than borrowing `flow` and
	// `card`, which already mean cash flow and Loans: a timeline that draws a
	// flight with the Money area's icon is one glyph meaning two things.
	plane: [{ path: 'M2.6 13.4 21 5l-3.4 8.6-3.6 1.1-2.2 5.2-1.9-4.2-4.4-1.6z' }],
	train: [
		{ rect: [5, 3.5, 14, 13, 3] },
		{ line: [5, 10.5, 19, 10.5] },
		{ circle: [9, 13.6, 1] },
		{ circle: [15, 13.6, 1] },
		{ path: 'M8.5 16.5 6 20.5' },
		{ path: 'M15.5 16.5 18 20.5' }
	],
	// A hire car: a bonnet line and two wheels, which is what separates it from
	// a bus at 16px.
	car: [
		{ path: 'M3.2 14.5 5 9.4A2 2 0 0 1 6.9 8h10.2a2 2 0 0 1 1.9 1.4l1.8 5.1' },
		{
			path: 'M3.2 14.5h17.6v3.1a1 1 0 0 1-1 1h-1.4a1 1 0 0 1-1-1v-.8H6.6v.8a1 1 0 0 1-1 1H4.2a1 1 0 0 1-1-1z'
		},
		{ circle: [7.2, 14.5, 1.1] },
		{ circle: [16.8, 14.5, 1.1] }
	],
	// Somewhere to sleep. A bed seen from the side, not a building: `house`
	// already means the Home area.
	bed: [
		{ path: 'M3 19V6' },
		{ path: 'M3 11h13.5a4.5 4.5 0 0 1 4.5 4.5V19' },
		{ line: [3, 15.5, 21, 15.5] },
		{ circle: [7.4, 8.6, 1.9] }
	],
	// Review's mark: a four-point star with a small second one, so it reads as
	// a recap rather than as "new".
	sparkle: [
		{ path: 'M10 3.5c0 3.6 1.4 5 5 5c-3.6 0-5 1.4-5 5c0-3.6-1.4-5-5-5c3.6 0 5-1.4 5-5z' },
		{ path: 'M17 13c0 2 .8 2.8 2.8 2.8c-2 0-2.8.8-2.8 2.8c0-2-.8-2.8-2.8-2.8c2 0 2.8-.8 2.8-2.8z' }
	],
	gear: [
		{ circle: [12, 12, 2.4] },
		{ circle: [12, 12, 5.6] },
		{ line: [17.6, 12.0, 20.4, 12.0] },
		{ line: [15.96, 15.96, 17.94, 17.94] },
		{ line: [12.0, 17.6, 12.0, 20.4] },
		{ line: [8.04, 15.96, 6.06, 17.94] },
		{ line: [6.4, 12.0, 3.6, 12.0] },
		{ line: [8.04, 8.04, 6.06, 6.06] },
		{ line: [12.0, 6.4, 12.0, 3.6] },
		{ line: [15.96, 8.04, 17.94, 6.06] }
	],

	// Actions
	plus: [{ line: [12, 5.5, 12, 18.5] }, { line: [5.5, 12, 18.5, 12] }],
	minus: [{ line: [5.5, 12, 18.5, 12] }],
	// Close and remove: the stroke set's own cross, so a dialog's close, a chip's
	// way off and a row's remove are one glyph at one weight rather than a
	// typed ✕ whose size and weight follow whatever font the button inherits.
	close: [{ line: [6.5, 6.5, 17.5, 17.5] }, { line: [17.5, 6.5, 6.5, 17.5] }],
	// The theme switch. Drawn rather than emoji: emoji are kept for the rows a
	// household names, and the platform's moon and sun differ on every device.
	sun: [
		{ circle: [12, 12, 4] },
		{ line: [12, 2.8, 12, 4.6] },
		{ line: [12, 19.4, 12, 21.2] },
		{ line: [2.8, 12, 4.6, 12] },
		{ line: [19.4, 12, 21.2, 12] },
		{ line: [5.5, 5.5, 6.8, 6.8] },
		{ line: [17.2, 17.2, 18.5, 18.5] },
		{ line: [5.5, 18.5, 6.8, 17.2] },
		{ line: [17.2, 6.8, 18.5, 5.5] }
	],
	moon: [{ path: 'M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z' }],
	clock: [{ circle: [12, 12, 8.5] }, { path: 'M12 7.2V12l3.2 2' }],

	// Scan flow
	camera: [
		{
			path: 'M3 8.5A1.5 1.5 0 0 1 4.5 7h2.2l1.3-2h8l1.3 2h2.2A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5z'
		},
		{ circle: [12, 13, 3.4] }
	],
	bolt: [{ path: 'M13 2.5 5.5 13.5H11l-1 8 8.5-11H13z' }],
	// Corner brackets around a page: the shape every scanner app uses, and
	// readable at 18px in a way a camera-with-a-document is not.
	scan: [
		{ path: 'M3 8V5.5A1.5 1.5 0 0 1 4.5 4H7' },
		{ path: 'M17 4h2.5A1.5 1.5 0 0 1 21 5.5V8' },
		{ path: 'M21 16v2.5a1.5 1.5 0 0 1-1.5 1.5H17' },
		{ path: 'M7 20H4.5A1.5 1.5 0 0 1 3 18.5V16' },
		{ line: [3, 12, 21, 12] }
	],
	rotate: [{ path: 'M20 12a8 8 0 1 1-2.6-5.9' }, { path: 'M20 3.5V8h-4.5' }],
	// Six dots, not three lines: a grip that reads as a drag handle rather than
	// as a menu, which three stacked lines always will.
	grip: [
		{ circle: [9, 6, 1.1] },
		{ circle: [15, 6, 1.1] },
		{ circle: [9, 12, 1.1] },
		{ circle: [15, 12, 1.1] },
		{ circle: [9, 18, 1.1] },
		{ circle: [15, 18, 1.1] }
	],
	check: [{ path: 'M4.5 12.5 9.5 17.5 19.5 6.5' }],

	// Documents
	//
	// A closed padlock, and it stays closed: an open one reads as "unlocked",
	// which is the opposite of what a restricted document is. Shown quietly, to
	// an admin only — restricted is an access state, never a warning.
	lock: [{ rect: [5, 10.5, 14, 10, 2] }, { path: 'M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3' }],
	// Edit mode on the shelf rail: reorder, rename, remove.
	pencil: [{ path: 'M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z' }, { path: 'M13.5 6.5l3 3' }],
	// A magnifier whose handle leaves the circle at 45°, so it reads at 16px.
	search: [{ circle: [11, 11, 6.5] }, { line: [15.8, 15.8, 20, 20] }],
	arrowUp: [{ line: [12, 20, 12, 4] }, { path: 'M6 10l6-6 6 6' }],
	arrowDown: [{ line: [12, 4, 12, 20] }, { path: 'M18 14l-6 6-6-6' }],
	// The horizontal pair, mirrored from the vertical ones so a derivation drawn
	// sideways ("income produces the return") matches one drawn downwards.
	arrowRight: [{ line: [4, 12, 20, 12] }, { path: 'M14 6l6 6-6 6' }],
	// Chevrons rather than arrows: these step through a sequence — a year at a
	// time on the statement ribbon — where an arrow reads as "go somewhere".
	chevronLeft: [{ path: 'M15 5l-7 7 7 7' }],
	chevronRight: [{ path: 'M9 5l7 7-7 7' }],
	chevronDown: [{ path: 'M5 9l7 7 7-7' }],
	chevronUp: [{ path: 'M5 15l7-7 7 7' }],
	// The overflow menu, three dots on the row it belongs to.
	dots: [{ circle: [5.5, 12, 1.3] }, { circle: [12, 12, 1.3] }, { circle: [18.5, 12, 1.3] }],
	// A drawing pin seen from the side: the document a card's relationship rests
	// on, one click from every cell it explains.
	pin: [{ path: 'M9 4h6l-1 6 3 3v1H7v-1l3-3z' }, { line: [12, 14, 12, 20] }],

	// Overview board and briefing
	//
	// These sit at 14px on an uppercase eyebrow, beside the panel's own title,
	// so each one only has to be tellable from its neighbours on the same board
	// — it never has to be read on its own.
	bell: [
		{ path: 'M6.5 10a5.5 5.5 0 0 1 11 0c0 4.3 1.1 5.7 1.9 6.5H4.6c.8-.8 1.9-2.2 1.9-6.5z' },
		{ path: 'M10 19.4a2.2 2.2 0 0 0 4 0' }
	],
	// Three plates, for what a total is made of.
	layers: [
		{ path: 'M12 3.5 21 8l-9 4.5L3 8z' },
		{ path: 'M3 12l9 4.5L21 12' },
		{ path: 'M3 16l9 4.5L21 16' }
	],
	// Two short discs leaning on each other rather than one tall drum: a single
	// column of stacked rims is the database glyph, and that is a hard thing to
	// unsee once someone has noticed it sitting on a savings panel.
	coins: [
		{ path: 'M4 7.5a6.5 2.6 0 1 0 13 0a6.5 2.6 0 1 0-13 0' },
		{ path: 'M4 7.5v2.4a6.5 2.6 0 0 0 13 0V7.5' },
		{ path: 'M7 14a6.5 2.6 0 1 0 13 0a6.5 2.6 0 1 0-13 0' },
		{ path: 'M7 14v2.4a6.5 2.6 0 0 0 13 0V14' }
	],
	// Bars against a baseline, for one group measured against another. `chart`
	// is the line that means a course over time; this is a comparison, which is
	// what the overspend briefing card actually says.
	bars: [
		{ line: [3.5, 20.5, 20.5, 20.5] },
		{ line: [7.5, 20.5, 7.5, 14] },
		{ line: [12, 20.5, 12, 9] },
		{ line: [16.5, 20.5, 16.5, 5.5] }
	],
	// The rising line WITHOUT `chart`'s axes. Net worth and the portfolio sit on
	// the same board, so the two cannot both be a line in a frame.
	trend: [{ path: 'M3 16.5 9 10.5l3.5 3.5L21 5.5' }, { path: 'M15 5.5h6v6' }],
	key: [
		{ circle: [7.6, 16.4, 3.9] },
		{ line: [10.4, 13.6, 20.5, 3.5] },
		{ line: [17.6, 6.4, 19.6, 8.4] },
		{ line: [14.8, 9.2, 16.8, 11.2] }
	],
	// `info`'s stem and dot inside a triangle rather than a ring. The shape has
	// to carry the warning by itself: hue is a second channel, not the only one.
	// Health. A heart for the area; the screens each draw what they hold.
	heart: [
		{
			path: 'M12 19.6s-7.6-4.5-7.6-10.1A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.6 2.5c0 5.6-7.6 10.1-7.6 10.1z'
		}
	],
	flask: [
		{ path: 'M10.2 3.5v5.4L5 18.1a1.9 1.9 0 0 0 1.7 2.9h10.6a1.9 1.9 0 0 0 1.7-2.9l-5.2-9.2V3.5' },
		{ line: [8.8, 3.5, 15.2, 3.5] },
		{ line: [7.4, 15, 16.6, 15] }
	],
	// A capsule on the diagonal, split across its waist.
	pill: [
		{ path: 'M10.33 19.33 19.33 10.33A4 4 0 0 0 13.67 4.67L4.67 13.67A4 4 0 0 0 10.33 19.33z' },
		{ line: [9.17, 9.17, 14.83, 14.83] }
	],
	pulse: [{ path: 'M3 12h4l2.4-6 5.2 12 2.4-6H21' }],
	stethoscope: [
		{ path: 'M5.5 3.5V8a4.5 4.5 0 0 0 9 0V3.5' },
		{ path: 'M10 12.5v2a5 5 0 0 0 10 0v-1.7' },
		{ circle: [20, 10.8, 2] }
	],
	image: [
		{ rect: [3.5, 4.5, 17, 15, 2] },
		{ circle: [9, 9.6, 1.6] },
		{ path: 'M20.5 15.6 15.4 10.5 6.5 19.4' }
	],
	alert: [
		{ path: 'M12 4.2 21 19.8H3z' },
		{ line: [12, 10.5, 12, 15] },
		{ line: [12, 17.6, 12, 17.8] }
	]
} as const satisfies Record<string, readonly IconPrimitive[]>;

export type IconName = keyof typeof ICONS;
