<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	/**
	 * How far a car gets from a pin in a given time.
	 *
	 * A planning aid for the Someday board rather than a record: nothing here
	 * is saved to the household. What it remembers — the last pin, the car — it
	 * keeps in this browser, because a pin on somebody's house is theirs.
	 *
	 * ONE THING LEAVES THE INSTANCE, and the dialog says so in its own footer:
	 * the pin and a grid of points round it go to a routing server, through this
	 * app's own server, which answers with drive times. The map itself is drawn
	 * from what the instance holds.
	 *
	 * The work is `survey` in `#lib/life/reach`; this file is the controls, the
	 * three fetches and the legend.
	 */
	import { onMount } from 'svelte';
	import type { FeatureCollection, Geometry } from 'geojson';
	import type { Topology } from 'topojson-specification';
	import Modal from '#lib/components/Modal.svelte';
	import Field from '#lib/components/Field.svelte';
	import Segmented from '#lib/components/Segmented.svelte';
	import ActionError from '#lib/components/ActionError.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ReachMap from '#lib/life/reach/ReachMap.svelte';
	import { countriesFrom, moveCrimea } from '#lib/life/map/projection.ts';
	import { boxAround, boxOf, durationLabel, type GeoBox } from '#lib/life/reach/draw.ts';
	import { evModel, type EvCar } from '#lib/life/reach/ev.ts';
	import { FINE_STEP_KM, type LonLat, type Measured } from '#lib/life/reach/grid.ts';
	import { survey, type ReachPicture } from '#lib/life/reach/survey.ts';

	let {
		routingHost,
		onclose
	}: {
		/** Where drive times are asked, so the footer can name it. */
		routingHost: string;
		onclose: () => void;
	} = $props();

	/** The shortest and longest drive the slider offers, and its step, in minutes. */
	const SHORTEST = 30;
	const LONGEST = 720;
	const STEP = 30;

	/** What this browser remembers between visits. */
	const REMEMBERED = 'continuum.reach';

	/**
	 * A first guess at a car, there to be corrected.
	 *
	 * Motorway figures for a mid-size electric car. They are a starting point
	 * for the form, not a claim about anybody's car: every one is a field, and
	 * what the household types is what is remembered.
	 */
	const FIRST_GUESS: EvCar = {
		rangeKm: 400,
		startPercent: 90,
		minPercent: 10,
		maxPercent: 80,
		chargeMinutes: 25,
		stopMinutes: 5
	};

	let pin = $state<LonLat | null>(null);
	let minutes = $state(240);
	let kind = $state<'fuel' | 'electric'>('fuel');
	let detail = $state<'normal' | 'fine'>('normal');
	let car = $state<EvCar>({ ...FIRST_GUESS });

	let countries = $state<FeatureCollection<Geometry> | null>(null);
	let layers = $state<{
		coverage: GeoBox | null;
		roads: [number, number][][];
		cities: [string, number, number, number][];
		chargers: [number, number, string, number][];
	}>({ coverage: null, roads: [], cities: [], chargers: [] });

	let picture = $state<ReachPicture | null>(null);
	/** What the picture on the map was made for — the legend describes this, not the form. */
	let drawn = $state<{ kind: 'fuel' | 'electric' } | null>(null);
	let fitTo = $state<GeoBox | null>(null);
	let progress = $state('');
	let problem = $state<string | null>(null);
	let running = $state(false);
	/** Every new calculation takes the next number; an older one sees it and stops. */
	let run = 0;

	onMount(() => {
		try {
			const kept = JSON.parse(localStorage.getItem(REMEMBERED) ?? 'null') as {
				pin?: LonLat;
				minutes?: number;
				kind?: string;
				car?: Partial<EvCar>;
			} | null;
			if (kept?.pin && Number.isFinite(kept.pin.lon) && Number.isFinite(kept.pin.lat)) {
				pin = { lon: kept.pin.lon, lat: kept.pin.lat };
				// Open on the neighbourhood of the remembered pin, not on the planet.
				fitTo = boxAround(pin, 250);
			}
			if (typeof kept?.minutes === 'number' && kept.minutes >= SHORTEST && kept.minutes <= LONGEST)
				minutes = kept.minutes;
			if (kept?.kind === 'electric') kind = 'electric';
			if (kept?.car) car = { ...FIRST_GUESS, ...kept.car };
		} catch {
			// Private browsing, or a value somebody edited by hand: start fresh.
		}

		void loadLayers(pin === null);

		void fetch('/trips/reach/world')
			.then((response) => (response.ok ? response.json() : null))
			.then((topology: Topology | null) => {
				if (!topology) {
					problem = 'The map outlines have not been fetched on this instance.';
					return;
				}
				const world = countriesFrom(topology);
				moveCrimea(world);
				countries = world;
			})
			.catch(() => {
				problem = 'The map could not be loaded.';
			});

		return () => {
			run += 1;
		};
	});

	function remember() {
		try {
			localStorage.setItem(REMEMBERED, JSON.stringify({ pin, minutes, kind, car }));
		} catch {
			// Nothing to do: remembering is a convenience.
		}
	}

	const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

	/** One batch of drive times, tried again when the routing server is briefly busy. */
	async function ask(origin: LonLat, points: LonLat[]): Promise<(Measured | null)[]> {
		let said = 'The routing server did not answer.';
		for (let attempt = 0; attempt < 3; attempt++) {
			if (attempt > 0) await wait(2500);
			const response = await fetch('/trips/reach/times', {
				method: 'POST',
				headers: { 'content-type': 'application/json', accept: 'application/json' },
				body: JSON.stringify({ origin, points })
			}).catch(() => null);
			if (response?.ok) return ((await response.json()) as { times: (Measured | null)[] }).times;
			const body = (await response?.json().catch(() => null)) as { message?: string } | null;
			if (body?.message) said = body.message;
			// Only "busy" is worth a second try; a refused question stays refused.
			if (response && response.status !== 503) break;
		}
		throw new Error(said);
	}

	/**
	 * Roads, cities and chargers, all the instance holds, asked for once.
	 *
	 * They are what makes the map somewhere a pin can be aimed at, so they are
	 * drawn before anything is calculated. Without them the bands are still
	 * right; the map is only barer.
	 */
	async function loadLayers(openOnThem: boolean) {
		const response = await fetch('/trips/reach/layers?box=-180,-85,180,85').catch(() => null);
		if (!response?.ok) return;
		layers = (await response.json()) as typeof layers;
		// Nothing remembered: open on the part of the world there are roads for.
		if (openOnThem && layers.coverage) fitTo = layers.coverage;
	}

	/** Whether the pin is somewhere the instance holds chargers for. */
	const covered = $derived.by(() => {
		const box = layers.coverage;
		if (!pin || !box) return true;
		return (
			pin.lon >= box.west && pin.lon <= box.east && pin.lat >= box.south && pin.lat <= box.north
		);
	});

	async function calculate() {
		if (!pin || running) return;
		const origin = { ...pin };
		const total = minutes;
		const drawing = kind;
		const mine = ++run;
		problem = null;

		const model = drawing === 'electric' ? evModel(car) : null;
		if (drawing === 'electric' && !model) {
			problem = 'The car does not add up: check the range and the charge figures.';
			return;
		}

		running = true;
		progress = 'Measuring drive times…';
		remember();
		try {
			const chargers = layers.chargers.map(([lon, lat]) => ({ lon, lat }));
			let fitted = false;
			const showing = (found: ReachPicture, fit: boolean) => {
				if (mine !== run) return;
				picture = found;
				drawn = { kind: drawing };
				const outer = boxOf(found.bands.at(-1)?.outlines ?? []);
				if (fit && outer) fitTo = outer;
			};

			const found = await survey({
				origin,
				totalMinutes: total,
				detail,
				electric: model ? { model, chargers } : undefined,
				ask: (points) => ask(origin, points),
				cancelled: () => mine !== run,
				onCoarse: (first) => {
					showing(first, true);
					fitted = true;
				},
				onProgress: (pass, done, of) => {
					if (mine !== run) return;
					const percent = Math.round((done / Math.max(1, of)) * 100);
					progress =
						pass === 'coarse' ? `Measuring drive times… ${percent}%` : `Adding detail… ${percent}%`;
				}
			});
			if (found && mine === run) {
				// A coarse picture already moved the view; the finer one must not
				// snatch it back from somebody who has started looking around.
				showing(found, !fitted);
				if (!found.bands.some((band) => band.outlines.length)) {
					problem = 'No road was found near the pin. Try it on a town or a main road.';
				}
			}
		} catch (cause) {
			if (mine === run) problem = cause instanceof Error ? cause.message : 'That did not work.';
		} finally {
			if (mine === run) {
				running = false;
				progress = '';
			}
		}
	}

	function stop() {
		run += 1;
		running = false;
		progress = '';
	}

	const number = new Intl.NumberFormat();

	/** The legend's rows: nearest band first, each with the colour the map gave it. */
	const legend = $derived(
		(picture?.bands ?? []).map((band, index, all) => ({
			from: index === 0 ? null : durationLabel(all[index - 1].minutes),
			to: durationLabel(band.minutes),
			mix: all.length === 1 ? 100 : Math.round(100 - (index / (all.length - 1)) * 100)
		}))
	);

	const chargerDots = $derived(
		kind === 'electric' ? layers.chargers.map(([lon, lat]): [number, number] => [lon, lat]) : []
	);
</script>

<Modal title="How far by car" {onclose}>
	<div class="body">
		<div class="controls">
			<Field label="Car">
				<Segmented
					bind:value={kind}
					options={[
						{ value: 'fuel', label: 'Fuel' },
						{ value: 'electric', label: 'Electric' }
					]}
				/>
			</Field>

			<label class="field time">
				<span>Travel time <b class="mono">{durationLabel(minutes)}</b></span>
				<input type="range" min={SHORTEST} max={LONGEST} step={STEP} bind:value={minutes} />
			</label>

			<Field label="Detail">
				<Segmented
					bind:value={detail}
					options={[
						{ value: 'normal', label: 'Normal' },
						{ value: 'fine', label: 'Fine' }
					]}
				/>
			</Field>

			{#if running}
				<button class="btn" type="button" onclick={stop}>Stop</button>
			{:else}
				<button class="btn btn-primary" type="button" disabled={!pin} onclick={calculate}>
					<Icon name="car" size={16} /> Calculate
				</button>
			{/if}
		</div>

		{#if kind === 'electric'}
			<div class="car">
				<Field label="Range when full (km)">
					<input type="number" min="50" step="10" bind:value={car.rangeKm} />
				</Field>
				<Field label="Charge at start (%)">
					<input type="number" min="0" max="100" bind:value={car.startPercent} />
				</Field>
				<Field label="Never below (%)">
					<input type="number" min="0" max="90" bind:value={car.minPercent} />
				</Field>
				<Field label="Charge up to (%)">
					<input type="number" min="10" max="100" bind:value={car.maxPercent} />
				</Field>
				<Field label="That charge takes (min)">
					<input type="number" min="1" bind:value={car.chargeMinutes} />
				</Field>
				<Field label="Extra per stop (min)">
					<input type="number" min="0" bind:value={car.stopMinutes} />
				</Field>
			</div>
			<p class="quiet note">
				An estimate. Charging time follows from the distance driven, at Tesla Superchargers only,
				and a place past the first charge counts only when one is near enough for the last leg.
				Stops are not planned along the road, and speed, weather and hills change nothing. Use the
				range the car manages on a motorway.
			</p>
		{/if}

		{#if detail === 'fine'}
			<p class="quiet note">
				Fine draws the quick picture first and then samples every
				<span class="mono">{FINE_STEP_KM}</span> km where the car can go. A long drive takes a minute
				or two and asks the routing server about two hundred questions; a drive under three hours is already
				that detailed.
			</p>
		{/if}

		{#if kind === 'electric' && !covered}
			<p class="quiet note">
				The pin is outside the area this instance holds chargers for, so an electric car is shown
				going no further than its first charge.
			</p>
		{/if}

		<ActionError message={problem} />

		<ReachMap
			{countries}
			roads={layers.roads}
			cities={layers.cities}
			chargers={chargerDots}
			bands={picture?.bands ?? []}
			{pin}
			{fitTo}
			onpin={(place) => (pin = place)}
		/>

		<div class="under">
			{#if running}
				<p class="status" role="status">{progress}</p>
			{:else if picture && drawn}
				<ul class="legend" aria-label="Travel time bands">
					{#each legend as row (row.to)}
						<li>
							<span
								class="swatch"
								style:--band="color-mix(in oklch, var(--teal) {row.mix}%, var(--purple))"
							></span>
							{#if row.from}
								<span class="mono">{row.from}</span> to <span class="mono">{row.to}</span>
							{:else}
								up to <span class="mono">{row.to}</span>
							{/if}
						</li>
					{/each}
				</ul>
				<dl class="figures">
					<div>
						<dt>Area in reach</dt>
						<dd class="mono">{number.format(Math.round(picture.figures.areaKm2))} km²</dd>
					</div>
					<div>
						<dt>Farthest point, straight line</dt>
						<dd class="mono">{number.format(Math.round(picture.figures.farthestKm))} km</dd>
					</div>
					<div>
						<dt>Sampled every</dt>
						<dd class="mono">{number.format(Math.round(picture.stepKm))} km</dd>
					</div>
					<div>
						<dt>Counted</dt>
						<dd>
							{drawn.kind === 'electric' ? 'driving and charging' : 'driving, without breaks'}
						</dd>
					</div>
				</dl>
			{:else}
				<p class="status">
					{pin
						? 'Choose a travel time and press Calculate.'
						: 'Put the pin where the drive starts.'}
				</p>
			{/if}
		</div>

		<p class="quiet note">
			Drive times are asked of <span class="mono">{routingHost}</span> by this server: the pin and a grid
			of points round it are sent, and nothing that says whose they are. The map is drawn from data this
			instance holds — Natural Earth for the outlines, roads and cities, OpenStreetMap for the chargers.
		</p>
	</div>
</Modal>

<style>
	.body {
		display: flex;
		flex-direction: column;
		gap: var(--space-7);
	}
	.controls {
		display: flex;
		align-items: end;
		gap: var(--space-7);
		flex-wrap: wrap;
	}
	.time {
		flex: 1;
		min-width: 200px;
	}
	.time b {
		font-weight: 600;
		color: var(--fg1);
		margin-left: var(--space-3);
	}
	/* A range draws its own track; the accent is the one thing it takes from the
	   stylesheet, and the floor keeps it level with the controls beside it. */
	input[type='range'] {
		width: 100%;
		min-height: var(--control-h);
		margin: 0;
		accent-color: var(--blue);
	}
	.car {
		display: grid;
		/* Three and three: six in a row squeezes the labels onto two lines each,
		   and auto-fit leaves the sixth alone on a row of its own. */
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--space-6);
	}
	@media (max-width: 719px) {
		.car {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.car input {
		width: 100%;
	}
	.note {
		margin: 0;
		max-width: 86ch;
	}
	.under {
		display: flex;
		flex-direction: column;
		gap: var(--space-6);
	}
	.status {
		margin: 0;
		font-size: var(--text-md);
		color: var(--fg2);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-4) var(--space-8);
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-md);
		color: var(--fg2);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
	}
	/* The map paints its bands at 0.55 over the land; the swatch does the same
	   over the dialog, or the key would be brighter than the thing it explains. */
	.swatch {
		width: 18px;
		height: 12px;
		border-radius: var(--radius-xs);
		border: 1px solid var(--band);
		background: color-mix(in srgb, var(--band) 55%, transparent);
	}
	.figures {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
		gap: var(--space-5) var(--space-8);
		margin: 0;
	}
	.figures dt {
		font-size: var(--text-sm);
		color: var(--fg3);
	}
	.figures dd {
		margin: 0;
		font-size: var(--text-md);
		color: var(--fg1);
		font-variant-numeric: tabular-nums;
	}
</style>
