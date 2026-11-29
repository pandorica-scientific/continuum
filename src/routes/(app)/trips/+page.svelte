<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import ScreenHeader from '$lib/components/ScreenHeader.svelte';
	import ActionError from '$lib/components/ActionError.svelte';
	import SummaryBand from '$lib/components/SummaryBand.svelte';
	import ControlRow from '$lib/components/ControlRow.svelte';
	import Eyebrow from '$lib/components/Eyebrow.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import IdeaCard from '$lib/life/trips/IdeaCard.svelte';
	import TripRow from '$lib/life/trips/TripRow.svelte';
	import StampWall from '$lib/life/trips/StampWall.svelte';
	import TripDialog from '$lib/life/trips/TripDialog.svelte';
	import IdeaDialog from '$lib/life/trips/IdeaDialog.svelte';
	import ReachDialog from '$lib/life/reach/ReachDialog.svelte';
	import type { Tile } from '$lib/components/tiles';

	let { data, form } = $props();

	let query = $state('');

	/**
	 * `null` is closed, `'new'` is a trip from nothing, an idea is one being
	 * promoted. Controls that open it stay real links to `/trips/new` so the
	 * route works with script disabled.
	 */
	let making = $state<'new' | (typeof data.ideas)[number] | null>(null);
	let addingIdea = $state(false);
	/** The drive-time map. A tool for deciding where to go, so it has no route of its own. */
	let measuringReach = $state(false);

	// `on` says which dialog a rejected submission's message belongs to, so it reopens there.
	$effect(() => {
		if (form?.on === 'trip' && !making) making = 'new';
		if (form?.on === 'idea') addingIdea = true;
	});

	const hues = $derived(
		Object.fromEntries(data.people.map((person) => [person.id, person.hue])) as Record<
			string,
			string
		>
	);

	const tiles = $derived.by((): Tile[] => [
		{
			label: 'Upcoming trips',
			value: String(data.figures.upcoming),
			note:
				data.figures.nextInDays !== null
					? data.figures.nextInDays === 0
						? 'one starts today'
						: `next in ${data.figures.nextInDays} days`
					: data.figures.upcoming > 0
						? 'under way now'
						: 'nothing booked'
		},
		{
			label: 'Nights booked',
			value: String(data.figures.nightsBooked),
			note: data.figures.upcoming === 1 ? 'on one trip' : `across ${data.figures.upcoming} trips`
		},
		{
			label: 'Needs a look',
			value: String(data.figures.needsALook),
			note:
				data.figures.needsALook === 0
					? 'everyone is ready'
					: data.figures.needsALook === 1
						? 'one trip wants attention'
						: 'trips wanting attention',
			// A task, so it takes a colour — and only when there is one.
			color: data.figures.needsALook > 0 ? 'var(--yellow)' : undefined
		},
		{
			label: 'Ideas on the board',
			value: String(data.figures.ideas),
			note:
				data.figures.ideasHeartedByAll > 0
					? `${data.figures.ideasHeartedByAll} hearted by everyone`
					: 'none agreed on yet'
		}
	]);

	const matches = (haystack: string): boolean =>
		query.trim() === '' || haystack.toLowerCase().includes(query.trim().toLowerCase());

	const visibleTrips = $derived(
		data.trips.filter((trip) =>
			matches(`${trip.name} ${trip.destinations.map((d) => d.label).join(' ')}`)
		)
	);
	const upcoming = $derived(visibleTrips.filter((trip) => trip.upcoming));
	const past = $derived(visibleTrips.filter((trip) => !trip.upcoming));
	const visibleIdeas = $derived(data.ideas.filter((idea) => matches(`${idea.name} ${idea.note}`)));

	/**
	 * Past trips grouped by the year they started, newest year first. Built as a
	 * plain record, not a Map — this is derived and read, never mutated.
	 */
	const years = $derived.by(() => {
		const byYear: Record<number, typeof past> = {};
		for (const trip of past) {
			byYear[trip.year] = [...(byYear[trip.year] ?? []), trip];
		}
		return Object.entries(byYear)
			.map(([year, trips]) => [Number(year), trips] as const)
			.sort(([a], [b]) => b - a);
	});

	type Held = { kind: 'idea' | 'trip'; id: string; name: string };

	/**
	 * What the undo bar offers back: an idea taken off the board, or a trip
	 * deleted from its own page. Only the id and the name — removal hides the
	 * row rather than deleting it, so undo brings back the same record, hearts,
	 * stamp and plans included.
	 *
	 * Seeded from what the server said, so the bar is in the page as served and
	 * works with script switched off — its Undo is a plain form. A trip deleted
	 * from its page arrives with `?removed=`; an idea taken off the board without
	 * script comes back as the action's answer. Read once, when the page is made:
	 * a later reload of the data (after another edit on this screen) must not
	 * offer the same thing back again.
	 */
	// svelte-ignore state_referenced_locally
	let undo = $state<Held | null>(
		data.removedTrip
			? { kind: 'trip', ...data.removedTrip }
			: form?.removedIdea
				? { kind: 'idea', ...form.removedIdea }
				: null
	);
	let undoTimer: ReturnType<typeof setTimeout> | null = null;
	/** The "too late" answer to an undo, once somebody has closed it. */
	let lateDismissed = $state(false);

	/** With script, the bar stays six seconds — well inside the server's minute. */
	function holdUndo(held: Held) {
		if (undoTimer) clearTimeout(undoTimer);
		undo = held;
		undoTimer = setTimeout(() => (undo = null), 6000);
	}

	// No navigation to tidy `?removed=` off the address: that loaded the page
	// twice and cancelled the scroll back to the top. A reload inside the
	// minute offers the undo again, which is true — it can still be undone —
	// and after the sweep the server has no name to offer.
	onMount(() => {
		if (undo) holdUndo(undo);
		return () => {
			if (undoTimer) clearTimeout(undoTimer);
		};
	});
</script>

<ScreenHeader
	title="Trips"
	caption="Somewhere you would like to go, and the ones you are actually going on."
>
	{#snippet actions()}
		<!-- Beside the primary action and plainly not it: the screen has one. -->
		<button class="btn" type="button" onclick={() => (measuringReach = true)}>
			<Icon name="car" size={16} /> How far by car
		</button>
		<a
			class="btn btn-primary"
			href="/trips/new"
			onclick={(event) => {
				event.preventDefault();
				making = 'new';
			}}
		>
			<Icon name="plus" size={16} /> New trip
		</a>
	{/snippet}
</ScreenHeader>

<SummaryBand {tiles} />

<ControlRow>
	{#snippet left()}
		<input
			type="search"
			bind:value={query}
			placeholder="Search trips and ideas"
			aria-label="Search trips and ideas"
		/>
	{/snippet}
</ControlRow>

<section class="section">
	<Eyebrow icon="sparkle" label="Someday" hue="--rose">
		{#snippet right()}
			<button class="btn" type="button" onclick={() => (addingIdea = true)}>
				<Icon name="plus" size={15} /> Add an idea
			</button>
		{/snippet}
	</Eyebrow>

	{#if visibleIdeas.length}
		<div class="board">
			{#each visibleIdeas as idea (idea.id)}
				<form
					method="POST"
					action="?/removeIdea"
					use:enhance={() => {
						holdUndo({ kind: 'idea', id: idea.id, name: idea.name });
						return async ({ update }) => update({ reset: false });
					}}
				>
					<input type="hidden" name="id" value={idea.id} />
					<IdeaCard
						name={idea.name}
						emoji={idea.emoji}
						note={idea.note}
						hearts={idea.hearts}
						{hues}
						art={idea.art}
						papers={idea.papers}
						makeHref="/trips/new?idea={idea.id}"
						onmake={() => (making = idea)}
					/>
				</form>
			{/each}
		</div>
	{:else}
		<p class="empty">
			Nothing on the board. Somewhere you have talked about going more than once is a good place to
			start.
		</p>
	{/if}
</section>

<section class="section">
	<Eyebrow icon="suitcase" label="Upcoming" hue="--rose" />
	{#if upcoming.length}
		<div class="rows">
			{#each upcoming as trip (trip.id)}
				<TripRow
					href="/trips/{trip.id}"
					name={trip.name}
					emoji={trip.emoji}
					destinations={trip.destinations}
					startsOn={trip.startsOn}
					endsOn={trip.endsOn}
					nights={trip.nights}
					members={trip.members}
					{hues}
					readiness={trip.readiness}
				/>
			{/each}
		</div>
	{:else}
		<p class="empty">Nothing booked.</p>
	{/if}
</section>

{#if years.length}
	<section class="section">
		<Eyebrow icon="globe" label="Past trips" hue="--rose" />
		<StampWall years={years.map(([year, trips]) => [year, trips])} initial={years[0]?.[0]} />
	</section>
{/if}

{#if measuringReach}
	<ReachDialog routingHost={data.routingHost} onclose={() => (measuringReach = false)} />
{/if}

{#if addingIdea}
	<IdeaDialog
		people={data.people}
		message={form?.on === 'idea' ? form.message : null}
		onclose={() => (addingIdea = false)}
	/>
{/if}

{#if making}
	<TripDialog
		idea={making === 'new' ? null : making}
		people={data.people}
		message={form?.on === 'trip' ? form.message : null}
		onclose={() => (making = null)}
	/>
{/if}

<!-- At the component root so it's visible however far the reader has scrolled. -->
{#if undo}
	<div class="undo" role="status">
		<span>{undo.name} — {undo.kind === 'idea' ? 'off the board' : 'deleted'}.</span>
		<form
			method="POST"
			action={undo.kind === 'idea' ? '?/restoreIdea' : '?/restoreTrip'}
			use:enhance={() => {
				undo = null;
				lateDismissed = false;
				return async ({ update }) => update({ reset: false });
			}}
		>
			<input type="hidden" name="id" value={undo.id} />
			<button class="undo-do" type="submit">Undo</button>
		</form>
		<button class="undo-x" type="button" onclick={() => (undo = null)} aria-label="Dismiss">
			<Icon name="plus" size={14} />
		</button>
	</div>
{:else if form?.on === 'undo' && !lateDismissed}
	<!-- An undo that arrived after the sweep — a page without script keeps its
	     bar until it is left — is told so where it was pressed. -->
	<div class="undo late">
		<ActionError message={form.message} />
		<button
			class="undo-x"
			type="button"
			onclick={() => (lateDismissed = true)}
			aria-label="Dismiss"
		>
			<Icon name="plus" size={14} />
		</button>
	</div>
{/if}

<style>
	/* Fixed 268px, never stretched — see IdeaCard. */
	.board {
		display: grid;
		grid-template-columns: repeat(auto-fill, 268px);
		justify-content: start;
		gap: var(--card-gap, 16px);
	}
	/* The form (grid item) is stretched by the grid; pass its height through to the card inside. */
	.board :global(form) {
		height: 100%;
	}
	.rows {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}
	.empty {
		margin: 0;
		font-size: var(--text-md);
		color: var(--fg3);
		max-width: 52ch;
	}
	/* Floating — opaque background and shadow, the only cue for where the page stopped. */
	.undo {
		position: fixed;
		left: 50%;
		bottom: 28px;
		transform: translateX(-50%);
		z-index: 30;
		display: flex;
		align-items: center;
		gap: var(--space-5);
		padding: var(--space-5) 18px;
		border: 1px solid var(--bd);
		border-radius: var(--radius-card);
		background: var(--bg2);
		box-shadow: var(--shadow-float);
		font-size: var(--text-md);
		color: var(--fg1);
	}
	/* The floating bar is the box already; the message keeps only its colour. */
	.late :global(.action-error) {
		border: 0;
		background: none;
		padding: 0;
	}
	.undo-do {
		min-height: auto;
		padding: 0;
		border: 0;
		background: none;
		font-size: var(--text-md);
		color: var(--blue);
	}
	.undo-do:hover {
		text-decoration: underline;
	}
	.undo-x {
		min-height: auto;
		width: 22px;
		height: 22px;
		display: grid;
		place-items: center;
		padding: 0;
		border: 0;
		background: none;
		color: var(--fg3);
		transform: rotate(45deg);
	}

	@media (max-width: 719px) {
		.undo {
			left: var(--space-6);
			right: var(--space-6);
			bottom: 84px;
			transform: none;
		}
	}
</style>
