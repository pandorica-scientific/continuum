<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import { enhance } from '$app/forms';
	import ScreenHeader from '#lib/components/ScreenHeader.svelte';
	import SummaryBand from '#lib/components/SummaryBand.svelte';
	import ControlRow from '#lib/components/ControlRow.svelte';
	import Pill from '#lib/components/Pill.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import IconTile from '#lib/components/IconTile.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import Field from '#lib/components/Field.svelte';
	import ActionError from '#lib/components/ActionError.svelte';
	import DocumentsCard from '#lib/components/DocumentsCard.svelte';
	import PersonSwitch from '#lib/health/PersonSwitch.svelte';
	import type { Tile } from '#lib/components/tiles.ts';
	import { CONDITION_STATUS } from '#lib/health/view.ts';

	let { data } = $props();

	type Condition = (typeof data.conditions)[number];
	let editing = $state<Condition | 'new' | null>(null);
	let message = $state<string | null>(null);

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
	caption="Diagnoses, when they began and ended, and the paperwork and medicines that go with each."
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
				<button class="title" type="button" onclick={() => (editing = c)}>
					<span class="name">{c.name}</span>
					{#if c.code}<span class="mono quiet">{c.code}</span>{/if}
				</button>
				<Pill hue={CONDITION_STATUS[c.status].hue}>{CONDITION_STATUS[c.status].label}</Pill>
				<span class="mono quiet">
					{c.onsetOn ?? '?'}{c.resolvedOn ? ` → ${c.resolvedOn}` : ''}
				</span>
			</header>
			{#if c.notes}<p class="notes">{c.notes}</p>{/if}
			{#if c.medications.length || c.visits.length}
				<p class="links quiet">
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
	{@const c = editing === 'new' ? null : editing}
	<Modal title={c ? c.name : 'A condition'} onclose={() => (editing = null)}>
		<form
			class="dialog"
			method="POST"
			action="?/save"
			use:enhance={() =>
				async ({ update, result }) => {
					await update({ reset: false });
					if (result.type === 'success') {
						editing = null;
						message = null;
					} else if (result.type === 'failure') {
						message = String(result.data?.message ?? 'Not saved.');
					}
				}}
		>
			<ActionError {message} />
			<input type="hidden" name="personId" value={data.healthPerson.id} />
			{#if c}<input type="hidden" name="id" value={c.id} />{/if}
			<div class="grid2">
				<Field label="Name">
					<input name="name" value={c?.name ?? ''} placeholder="Hypothyroidism" required />
				</Field>
				<Field label="ICD-10 code, if known">
					<input name="code" value={c?.code ?? ''} placeholder="E03.9" class="mono" />
				</Field>
			</div>
			<div class="grid3">
				<Field label="Status">
					<select name="status" value={c?.status ?? 'active'}>
						<option value="active">active</option>
						<option value="chronic">chronic</option>
						<option value="resolved">resolved</option>
					</select>
				</Field>
				<Field label="Began">
					<input type="date" name="onsetOn" value={c?.onsetOn ?? ''} />
				</Field>
				<Field label="Resolved">
					<input type="date" name="resolvedOn" value={c?.resolvedOn ?? ''} />
				</Field>
			</div>
			<Field label="Notes">
				<textarea name="notes" rows="3">{c?.notes ?? ''}</textarea>
			</Field>
			<div class="actions">
				{#if c}
					<button
						class="btn btn-danger"
						type="submit"
						formaction="?/remove"
						onclick={(e) => {
							if (!confirm(`Delete ${c.name}? Its documents stay in Documents.`))
								e.preventDefault();
						}}
					>
						Delete
					</button>
				{/if}
				<span class="spacer"></span>
				<button class="btn" type="button" onclick={() => (editing = null)}>Cancel</button>
				<button class="btn btn-primary" type="submit">Save</button>
			</div>
		</form>
	</Modal>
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
		background: none;
		border: none;
		padding: 0;
		min-height: auto;
		color: inherit;
		text-align: left;
		cursor: pointer;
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
	.dialog {
		display: grid;
		gap: var(--space-6);
		min-width: min(540px, 80vw);
	}
	.grid2,
	.grid3 {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: var(--space-5);
	}
	.actions {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.spacer {
		flex: 1;
	}
</style>
