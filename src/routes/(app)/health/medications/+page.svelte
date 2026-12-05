<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import { enhance } from '$app/forms';
	import ScreenHeader from '$lib/components/ScreenHeader.svelte';
	import SummaryBand from '$lib/components/SummaryBand.svelte';
	import ControlRow from '$lib/components/ControlRow.svelte';
	import Eyebrow from '$lib/components/Eyebrow.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import Field from '$lib/components/Field.svelte';
	import ActionError from '$lib/components/ActionError.svelte';
	import PersonSwitch from '$lib/health/PersonSwitch.svelte';
	import type { Tile } from '$lib/components/tiles';
	import { spanBars } from '$lib/health/view';

	let { data } = $props();

	type Medication = (typeof data.medications)[number];
	/** The medicine in the dialog: a row to edit, `'new'`, or nothing open. */
	let editing = $state<Medication | 'new' | null>(null);
	let message = $state<string | null>(null);

	const current = (m: Medication) =>
		(!m.startedOn || m.startedOn <= data.today) && (!m.stoppedOn || m.stoppedOn >= data.today);
	const now = $derived(data.medications.filter(current));
	const before = $derived(data.medications.filter((m) => !current(m)));
	const timeline = $derived(spanBars(data.medications, data.today));
	const barOf = $derived(Object.fromEntries(timeline.bars.map((bar) => [bar.id, bar])));

	const tiles = $derived<Tile[]>([
		{ label: 'Taking now', value: String(now.filter((m) => !m.asNeeded).length), wash: 'orange' },
		{ label: 'As needed', value: String(now.filter((m) => m.asNeeded).length) },
		{ label: 'Taken before', value: String(before.length) }
	]);

	const label = (m: Medication) => [m.name, m.strength].filter(Boolean).join(' ');
</script>

<ScreenHeader
	title="Medication"
	caption="What is taken, how much, since when and why — the list a new doctor asks for."
>
	{#snippet actions()}
		<button class="btn btn-primary" type="button" onclick={() => (editing = 'new')}>
			<Icon name="plus" size={16} /> Add a medicine
		</button>
	{/snippet}
</ScreenHeader>

<SummaryBand {tiles} />

<ControlRow>
	{#snippet left()}
		<PersonSwitch people={data.healthPeople} current={data.healthPerson.id} />
	{/snippet}
</ControlRow>

{#snippet item(m: Medication)}
	<li class="item">
		<button class="main" type="button" onclick={() => (editing = m)}>
			<span class="name">{label(m)}</span>
			<span class="quiet">
				{m.asNeeded ? 'as needed' : m.dose}{m.reason || m.conditionName
					? ` · for ${m.conditionName ?? m.reason}`
					: ''}
			</span>
		</button>
		<span class="mono quiet when">
			{m.startedOn ?? '?'} → {m.stoppedOn ?? 'now'}
		</span>
		{#if current(m)}
			<form method="POST" action="?/stop" use:enhance>
				<input type="hidden" name="personId" value={data.healthPerson.id} />
				<input type="hidden" name="id" value={m.id} />
				<button class="btn small" type="submit">Stop today</button>
			</form>
		{/if}
		{#if barOf[m.id]}
			<span class="track" aria-hidden="true">
				<span
					class="bar"
					class:ongoing={barOf[m.id].ongoing}
					style:left="{barOf[m.id].left}%"
					style:width="{barOf[m.id].width}%"
				></span>
			</span>
		{/if}
	</li>
{/snippet}

<section class="section card">
	<Eyebrow
		icon="pill"
		hue="--orange"
		label="Taking now"
		caption={timeline.from ? `Bars run from ${timeline.from} to today` : undefined}
	/>
	{#if now.length === 0}
		<p class="quiet">Nothing recorded as being taken.</p>
	{:else}
		<ul class="list">
			{#each now as m (m.id)}{@render item(m)}{/each}
		</ul>
	{/if}
</section>

{#if before.length}
	<section class="section card">
		<Eyebrow icon="clock" label="Taken before" />
		<ul class="list">
			{#each before as m (m.id)}{@render item(m)}{/each}
		</ul>
	</section>
{/if}

{#if editing}
	{@const m = editing === 'new' ? null : editing}
	<Modal title={m ? label(m) : 'A medicine'} onclose={() => (editing = null)}>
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
			{#if m}<input type="hidden" name="id" value={m.id} />{/if}
			<div class="grid2">
				<Field label="Name">
					<input name="name" value={m?.name ?? ''} placeholder="Euthyrox" required />
				</Field>
				<Field label="Strength">
					<input name="strength" value={m?.strength ?? ''} placeholder="50 µg" />
				</Field>
			</div>
			<Field label="How it is taken">
				<input
					name="dose"
					value={m?.dose ?? ''}
					placeholder="1 tablet in the morning, before food"
				/>
			</Field>
			<label class="check">
				<input type="checkbox" name="asNeeded" checked={m?.asNeeded ?? false} /> Only when needed
			</label>
			<div class="grid2">
				<Field label="For">
					<select name="conditionId" value={m?.conditionId ?? ''}>
						<option value="">— no condition recorded —</option>
						{#each data.conditions as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
					</select>
				</Field>
				<Field label="Or, in words">
					<input name="reason" value={m?.reason ?? ''} placeholder="Headaches" />
				</Field>
			</div>
			<div class="grid2">
				<Field label="Started">
					<input type="date" name="startedOn" value={m?.startedOn ?? ''} />
				</Field>
				<Field label="Stopped">
					<input type="date" name="stoppedOn" value={m?.stoppedOn ?? ''} />
				</Field>
			</div>
			<Field label="Prescribed by">
				<input name="prescriber" value={m?.prescriber ?? ''} />
			</Field>
			<Field label="Notes">
				<textarea name="notes" rows="2">{m?.notes ?? ''}</textarea>
			</Field>
			<div class="actions">
				{#if m}
					<button
						class="btn danger"
						type="submit"
						formaction="?/remove"
						onclick={(e) => {
							if (
								!confirm(
									`Delete ${label(m)} from the record entirely? “Stopped” keeps it as history.`
								)
							)
								e.preventDefault();
						}}>Delete</button
					>
				{/if}
				<span class="spacer"></span>
				<button class="btn" type="button" onclick={() => (editing = null)}>Cancel</button>
				<button class="btn btn-primary" type="submit">Save</button>
			</div>
		</form>
	</Modal>
{/if}

<style>
	.section {
		margin-top: var(--space-8);
	}
	.card {
		display: grid;
		gap: var(--space-5);
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.item {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: var(--space-3) var(--space-6);
		padding: var(--space-5) 0;
		border-top: 1px solid var(--bd);
	}
	.item:first-child {
		border-top: none;
	}
	.main {
		display: grid;
		justify-items: start;
		gap: var(--space-1);
		background: none;
		border: none;
		padding: 0;
		min-height: auto;
		color: inherit;
		text-align: left;
		cursor: pointer;
	}
	.main:hover .name {
		color: var(--blue);
	}
	.name {
		font-size: var(--text-md);
		font-weight: 500;
	}
	.when {
		white-space: nowrap;
	}
	.track {
		grid-column: 1 / -1;
		position: relative;
		height: 6px;
		border-radius: var(--radius-pill);
		background: var(--surface);
	}
	.bar {
		position: absolute;
		top: 0;
		bottom: 0;
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--orange) 55%, transparent);
	}
	.bar.ongoing {
		background: var(--orange);
	}
	.small {
		min-height: auto;
		padding: var(--space-2) var(--space-5);
		font-size: var(--text-sm);
	}
	.quiet {
		color: var(--fg3);
		font-size: var(--text-sm);
		margin: 0;
	}
	.dialog {
		display: grid;
		gap: var(--space-6);
		min-width: min(540px, 80vw);
	}
	.grid2 {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: var(--space-5);
	}
	.check {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
		font-size: var(--text-md);
	}
	.actions {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.spacer {
		flex: 1;
	}
	.danger {
		color: var(--red);
	}
	@media (max-width: 640px) {
		.item {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
