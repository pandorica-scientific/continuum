<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	/**
	 * The map a drive-time picture is drawn on, and the pin is dropped on.
	 *
	 * DRAWN FROM WHAT THE APP HOLDS. Countries, main roads and cities come off
	 * this instance's own disk, so the picture is made without a tile server —
	 * the product does not call out to draw, and this map is no exception.
	 *
	 * MERCATOR, unlike the scratch map. That one is read as area, and Mercator
	 * lies about area; this one is read as "which way and how far along the
	 * road", and Mercator keeps a road's direction true at every zoom.
	 *
	 * Zoom and pan are the scratch map's: a transform on a group, so nothing is
	 * re-projected, and the wheel is left alone because this sits in a dialog
	 * that scrolls. It zooms much further, since a pin has to land on a town.
	 *
	 * The component is markup over `draw.ts`; the arithmetic is there.
	 */
	import { geoMercator, geoPath } from 'd3-geo';
	import type { FeatureCollection, Geometry } from 'geojson';
	import type { BandArea } from '$lib/life/reach/contour';
	import type { LonLat } from '$lib/life/reach/grid';
	import {
		dotsPath,
		linesPath,
		outlinePath,
		placeLabels,
		zoomToFit,
		type GeoBox,
		type Label,
		type Project
	} from '$lib/life/reach/draw';

	interface Props {
		countries: FeatureCollection<Geometry> | null;
		roads: [number, number][][];
		/** [name, longitude, latitude, population], largest first. */
		cities: [string, number, number, number][];
		/** Fast chargers, drawn only when the car is electric. */
		chargers: [number, number][];
		/** Reachable areas, nearest band first. */
		bands: BandArea[];
		pin: LonLat | null;
		/** A new box here moves the view to show it whole. */
		fitTo: GeoBox | null;
		onpin: (pin: LonLat) => void;
	}

	let { countries, roads, cities, chargers, bands, pin, fitTo, onpin }: Props = $props();

	const FRAME = { width: 960, height: 560 } as const;
	/** A frame unit is 42 km at zoom 1, so this is about 650 metres to the unit. */
	const MOST = 64;
	/** How long a click waits to find out whether it was half of a double click. */
	const DOUBLE_CLICK_MS = 250;
	/** How many city names the map carries at once. */
	const MOST_LABELS = 26;

	// The world across the full width, and centred a little north of the
	// equator: nobody plans a drive across Antarctica.
	const projection = geoMercator()
		.scale(FRAME.width / (2 * Math.PI))
		.center([0, 25])
		.translate([FRAME.width / 2, FRAME.height / 2]);
	const project: Project = (point) => projection(point);
	const draw = geoPath(projection);

	/** The world's top and bottom in frame units, which is what panning is held inside. */
	const [, WORLD_TOP] = projection([0, 84]) ?? [0, 0];
	const [, WORLD_BOTTOM] = projection([0, -66]) ?? [0, FRAME.height];

	const land = $derived(countries ? (draw(countries) ?? '') : '');
	const roadPath = $derived(linesPath(roads, project));
	const chargerPath = $derived(dotsPath(chargers, project));

	/** Farthest band first: each nearer one is painted over the last. */
	const areas = $derived(
		bands
			.map((band, index) => ({
				minutes: band.minutes,
				path: outlinePath(band.outlines, project),
				// Teal near, purple far — two of the hues that carry data and mean no state.
				mix: bands.length === 1 ? 100 : Math.round(100 - (index / (bands.length - 1)) * 100)
			}))
			.reverse()
	);

	let k = $state(1);
	let tx = $state(0);
	let ty = $state(0);
	const transform = $derived(`translate(${tx} ${ty}) scale(${k})`);

	/** Keep the world covering the frame: no dragging it off the edge. */
	function clampPan(scale: number, x: number, y: number): [number, number] {
		return [
			Math.min(0, Math.max(FRAME.width - FRAME.width * scale, x)),
			Math.min(-WORLD_TOP * scale, Math.max(FRAME.height - WORLD_BOTTOM * scale, y))
		];
	}

	function show(zoom: { k: number; tx: number; ty: number }) {
		const [x, y] = clampPan(zoom.k, zoom.tx, zoom.ty);
		k = zoom.k;
		tx = x;
		ty = y;
	}

	/** Zoom about a point, so what is under the pointer stays under it. */
	function zoomAbout(mx: number, my: number, factor: number) {
		const now = Math.max(1, Math.min(MOST, k * factor));
		if (now === k) return;
		show({ k: now, tx: mx - (mx - tx) * (now / k), ty: my - (my - ty) * (now / k) });
	}

	// Move to a box when the dialog hands one over — a finished picture, or the
	// pin remembered from last time.
	$effect(() => {
		if (!fitTo) return;
		const a = projection([fitTo.west, fitTo.north]);
		const b = projection([fitTo.east, fitTo.south]);
		if (a && b) show(zoomToFit([a, b], FRAME, MOST));
	});

	const onScreen = (lon: number, lat: number): [number, number] | null => {
		const point = projection([lon, lat]);
		return point ? [point[0] * k + tx, point[1] * k + ty] : null;
	};

	const pinAt = $derived(pin ? onScreen(pin.lon, pin.lat) : null);

	const labels = $derived.by((): Label[] => {
		const candidates: Label[] = [];
		for (const [name, lon, lat] of cities) {
			const point = onScreen(lon, lat);
			if (point) candidates.push({ name, x: point[0], y: point[1] });
		}
		return placeLabels(candidates, FRAME, MOST_LABELS);
	});

	/** Where a pointer event landed, in frame units. */
	function framePoint(event: MouseEvent): [number, number] {
		const box = (event.currentTarget as Element).getBoundingClientRect();
		return [
			((event.clientX - box.left) / box.width) * FRAME.width,
			((event.clientY - box.top) / box.height) * FRAME.height
		];
	}

	function dropPin(mx: number, my: number) {
		const place = projection.invert?.([(mx - tx) / k, (my - ty) / k]);
		if (!place || Math.abs(place[1]) > 84) return;
		onpin({ lon: place[0], lat: place[1] });
	}

	let pending: ReturnType<typeof setTimeout> | null = null;
	const clearPending = () => {
		if (pending !== null) clearTimeout(pending);
		pending = null;
	};

	let drag: { x: number; y: number; tx: number; ty: number; moved: number } | null = null;

	function onPointerDown(event: PointerEvent) {
		drag = { x: event.clientX, y: event.clientY, tx, ty, moved: 0 };
	}

	function onPointerMove(event: PointerEvent) {
		if (!drag) return;
		const box = (event.currentTarget as Element).getBoundingClientRect();
		const dx = ((event.clientX - drag.x) / box.width) * FRAME.width;
		const dy = ((event.clientY - drag.y) / box.height) * FRAME.height;
		drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
		// A few units of slack, so a click with an unsteady hand is still a click.
		if (drag.moved > 3) show({ k, tx: drag.tx + dx, ty: drag.ty + dy });
	}

	/** A click drops the pin — unless it was the end of a drag or half of a double click. */
	function onPointerUp(event: PointerEvent) {
		const wasDrag = drag !== null && drag.moved > 3;
		const hadDrag = drag !== null;
		drag = null;
		if (!hadDrag || wasDrag) return;
		const [mx, my] = framePoint(event);
		clearPending();
		pending = setTimeout(() => {
			pending = null;
			dropPin(mx, my);
		}, DOUBLE_CLICK_MS);
	}

	function onDoubleClick(event: MouseEvent) {
		clearPending();
		const [mx, my] = framePoint(event);
		zoomAbout(mx, my, 2.6);
	}

	/** The keyboard's way to everything the pointer does. */
	function onKeyDown(event: KeyboardEvent) {
		const step = 60;
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [step, 0],
			ArrowRight: [-step, 0],
			ArrowUp: [0, step],
			ArrowDown: [0, -step]
		};
		if (moves[event.key]) show({ k, tx: tx + moves[event.key][0], ty: ty + moves[event.key][1] });
		else if (event.key === '+' || event.key === '=')
			zoomAbout(FRAME.width / 2, FRAME.height / 2, 1.5);
		else if (event.key === '-') zoomAbout(FRAME.width / 2, FRAME.height / 2, 1 / 1.5);
		else if (event.key === 'Enter' || event.key === ' ') dropPin(FRAME.width / 2, FRAME.height / 2);
		else return;
		event.preventDefault();
	}
</script>

<div class="map">
	<!-- An application region: the arrow keys pan it, plus and minus zoom, and
	     Enter drops the pin at its centre, which is the keyboard's way to what a
	     click does. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		class="stage"
		role="application"
		aria-label="Map. Arrow keys move it, plus and minus zoom, Enter puts the pin at its centre."
		tabindex="0"
		onkeydown={onKeyDown}
	>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<svg
			viewBox="0 0 {FRAME.width} {FRAME.height}"
			ondblclick={onDoubleClick}
			onpointerdown={onPointerDown}
			onpointermove={onPointerMove}
			onpointerup={onPointerUp}
			onpointerleave={() => (drag = null)}
		>
			<!-- The `transform` attribute, not the CSS property: see WorldMap. -->
			<g {transform}>
				<path class="land" d={land}></path>
				<g class="reach">
					{#each areas as area (area.minutes)}
						<path
							class="band"
							d={area.path}
							style:--band="color-mix(in oklch, var(--teal) {area.mix}%, var(--purple))"
						></path>
					{/each}
				</g>
				<path class="borders" d={land}></path>
				<path class="roads" d={roadPath}></path>
				<path class="chargers" d={chargerPath}></path>
			</g>

			{#each labels as label (label.name + label.x)}
				<circle class="town" cx={label.x} cy={label.y} r="1.8"></circle>
				<text class="name" x={label.x + 5} y={label.y + 4}>{label.name}</text>
			{/each}

			{#if pinAt}
				<g class="pin" transform="translate({pinAt[0]} {pinAt[1]})">
					<circle class="halo" r="9"></circle>
					<circle class="dot" r="4.5"></circle>
				</g>
			{/if}
		</svg>
	</div>

	<p class="says">
		Click the map to put the pin down. Double click to zoom in, drag to move.
		<span class="zoom">
			<button
				class="step"
				type="button"
				aria-label="Zoom out"
				disabled={k <= 1}
				onclick={() => zoomAbout(FRAME.width / 2, FRAME.height / 2, 1 / 1.6)}
			>
				−
			</button>
			<span class="level mono">{k < 10 ? k.toFixed(1) : k.toFixed(0)}×</span>
			<button
				class="step"
				type="button"
				aria-label="Zoom in"
				disabled={k >= MOST}
				onclick={() => zoomAbout(FRAME.width / 2, FRAME.height / 2, 1.6)}
			>
				+
			</button>
		</span>
	</p>
</div>

<style>
	.map {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}
	.stage {
		border-radius: var(--radius-card);
	}
	.stage:focus-visible {
		outline: 2px solid var(--blue);
		outline-offset: 2px;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		/* The sea. Not a card: the map is the ground here, as on the scratch map. */
		background: var(--bg);
		border: 1px solid var(--bd);
		border-radius: var(--radius-card);
		cursor: crosshair;
		/* A drag pans the map rather than the page under a finger. */
		touch-action: none;
		user-select: none;
	}
	/* Every stroke inside the zoomed group keeps its width on the screen: a
	   border that thickened sixty-four times would cover the country it bounds. */
	.land,
	.band,
	.borders,
	.roads,
	.chargers {
		vector-effect: non-scaling-stroke;
	}
	.land {
		fill: var(--surface-2);
		stroke: none;
	}
	/* One opacity for the whole stack rather than one per band: with their own,
	   the nearer bands would mix with the farther ones under them and the
	   legend's colours would match nothing on the map. */
	.reach {
		opacity: 0.55;
	}
	.band {
		fill: var(--band);
		fill-rule: evenodd;
		stroke: var(--band);
		stroke-width: 1;
	}
	.borders {
		fill: none;
		stroke: var(--bd2);
		stroke-width: 0.8;
	}
	.roads {
		fill: none;
		stroke: var(--fg3);
		stroke-width: 0.7;
		stroke-linejoin: round;
		opacity: 0.55;
	}
	/* Zero-length strokes with a round cap: see `dotsPath`. */
	.chargers {
		fill: none;
		stroke: var(--rose);
		stroke-width: 4;
		stroke-linecap: round;
		opacity: 0.85;
	}
	.town {
		fill: var(--fg2);
	}
	/* Written over the map, so it carries a halo in the sea's colour to stay
	   legible across a band, a border and a road at once. */
	.name {
		font-size: var(--text-sm);
		fill: var(--fg1);
		stroke: var(--bg);
		stroke-width: 3;
		stroke-linejoin: round;
		paint-order: stroke;
		pointer-events: none;
	}
	.pin {
		pointer-events: none;
	}
	.pin .halo {
		fill: var(--rose-tint);
		stroke: var(--rose);
		stroke-width: 1;
	}
	.pin .dot {
		fill: var(--rose);
		stroke: var(--bg);
		stroke-width: 1.5;
	}
	.says {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-6);
		flex-wrap: wrap;
		margin: 0;
		font-size: var(--text-sm);
		color: var(--fg3);
	}
	.zoom {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
	}
	.step {
		min-height: auto;
		width: 26px;
		height: 26px;
		display: grid;
		place-items: center;
		padding: 0;
		border: 1px solid var(--bd2);
		border-radius: var(--radius-md);
		background: var(--card);
		color: var(--fg1);
		font-size: var(--text-lg);
		cursor: pointer;
	}
	.step:hover:not(:disabled) {
		background: var(--card2);
	}
	.step:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}
	.level {
		min-width: 4ch;
		text-align: center;
	}
</style>
