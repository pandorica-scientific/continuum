<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import ScreenHeader from '#lib/components/ScreenHeader.svelte';
	import SummaryBand from '#lib/components/SummaryBand.svelte';
	import ControlRow from '#lib/components/ControlRow.svelte';
	import Pill from '#lib/components/Pill.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import IconTile from '#lib/components/IconTile.svelte';
	import DocumentsCard from '#lib/components/DocumentsCard.svelte';
	import PersonSwitch from '#lib/health/PersonSwitch.svelte';
	import ConditionDialog from '#lib/health/ConditionDialog.svelte';
	import type { Tile } from '#lib/components/tiles.ts';
	import { CONDITION_STATUS } from '#lib/health/view.ts';

	let { data } = $props();

	type Condition = (typeof data.conditions)[number];
	let editing = $state<Condition | 'new' | null>(null);

	const count = (status: Condition['status']) =>
		data.conditions.filter((c) => c.status === status).length;
	const tiles = $derived<Tile[]>([
		{ label: 'Active', value: String(count('active')), wash: 'teal' },
		{ label: 'Chronic', value: String(count('chronic')) },
		{ label: 'Resolved', value: String(count('resolved')) }
	]);
</script>

<ScreenHeader
	title="Conditions"
	caption="Diagnoses, when they began and ended, and the results, pictures, paperwork and medicines that go with each."
>
	{#snippet actions()}
		<button class="btn btn-primary" type="button" onclick={() => (editing = 'new')}>
			<Icon name="plus" size={16} /> Add a condition
		</button>
	{/snippet}
</ScreenHeader>

<SummaryBand {tiles} />

<ControlRow>
	{#snippet left()}
		<PersonSwitch people={data.healthPeople} current={data.healthPerson.id} />
	{/snippet}
</ControlRow>

{#if data.conditions.length === 0}
	<p class="empty">
		No conditions recorded. Add one to keep its letters, results and medicines together.
	</p>
{/if}

<div class="list">
	{#each data.conditions as c (c.id)}
		<article class="card condition">
			<header>
				<IconTile icon="pulse" hue="--teal" size={30} />
				<a class="title" href="/health/conditions/{c.id}">
					<span class="name">{c.name}</span>
					{#if c.code}<span class="mono quiet">{c.code}</span>{/if}
				</a>
				<Pill hue={CONDITION_STATUS[c.status].hue}>{CONDITION_STATUS[c.status].label}</Pill>
				<span class="mono quiet">
					{c.onsetOn ?? '?'}{c.resolvedOn ? ` → ${c.resolvedOn}` : ''}
				</span>
				<button
					class="icon-btn"
					type="button"
					onclick={() => (editing = c)}
					aria-label="Edit {c.name}"
				>
					<Icon name="pencil" size={16} />
				</button>
			</header>
			{#if c.notes}<p class="notes">{c.notes}</p>{/if}
			{#if c.tests.length || c.studies || c.medications.length || c.visits.length}
				<p class="links quiet">
					{#if c.tests.length}
						<a href="/health/conditions/{c.id}">{c.tests.join(', ')}</a>
					{/if}
					{#if c.studies}
						<a href="/health/conditions/{c.id}">
							{c.studies}
							{c.studies === 1 ? 'imaging study' : 'imaging studies'}
						</a>
					{/if}
					{#if c.medications.length}
						<a href="/health/medications">
							{c.medications.map((m) => m.name + (m.stoppedOn ? ' (stopped)' : '')).join(', ')}
						</a>
					{/if}
					{#if c.visits.length}
						<a href="/health/visits">
							{c.visits.length}
							{c.visits.length === 1 ? 'visit' : 'visits'}, last {c.visits[0].visitedOn}
						</a>
					{/if}
				</p>
			{/if}
			<DocumentsCard
				bare
				documents={c.paper.documents}
				target={{ id: c.id, kind: 'health_condition', label: c.name }}
				emptyText="Nothing filed yet — the diagnosis letter and specialist reports belong here."
				addHref={c.paper.addHref}
				attach={{ action: 'attachDocument', candidates: c.paper.candidates }}
				detachAction="detachDocument"
			/>
		</article>
	{/each}
</div>

{#if editing}
	<ConditionDialog
		condition={editing === 'new' ? null : editing}
		personId={data.healthPerson.id}
		onclose={() => (editing = null)}
	/>
{/if}

<style>
	/* `minmax(0, 1fr)` and `min-width: 0`: a grid track is otherwise as wide
	   as its longest unbreakable line, and a card ran 24px off a phone. */
	.list {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-6);
		margin-top: var(--space-8);
	}
	.condition {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--space-5);
		min-width: 0;
	}
	header {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-4) var(--space-6);
	}
	.title {
		display: inline-flex;
		align-items: baseline;
		gap: var(--space-4);
		flex: 1 1 200px;
		color: inherit;
		text-decoration: none;
	}
	.title:hover .name {
		color: var(--blue);
	}
	.name {
		font-size: var(--text-lg);
		font-weight: 600;
	}
	.notes {
		margin: 0;
		overflow-wrap: anywhere;
		font-size: var(--text-md);
		color: var(--fg2);
		white-space: pre-line;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-6);
		margin: 0;
	}
	.links a {
		color: var(--fg2);
	}
	.quiet {
		color: var(--fg3);
		font-size: var(--text-sm);
	}
	.empty {
		margin: var(--space-8) 0 0;
		color: var(--fg3);
		font-size: var(--text-md);
	}
</style>
