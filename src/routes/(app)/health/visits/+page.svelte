<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import { enhance } from '$app/forms';
	import ScreenHeader from '$lib/components/ScreenHeader.svelte';
	import SummaryBand from '$lib/components/SummaryBand.svelte';
	import ControlRow from '$lib/components/ControlRow.svelte';
	import Eyebrow from '$lib/components/Eyebrow.svelte';
	import Pill from '$lib/components/Pill.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import Field from '$lib/components/Field.svelte';
	import ActionError from '$lib/components/ActionError.svelte';
	import DocumentsCard from '$lib/components/DocumentsCard.svelte';
	import PersonSwitch from '$lib/health/PersonSwitch.svelte';
	import type { Tile } from '$lib/components/tiles';
	import { VISIT_KIND } from '$lib/health/view';

	let { data } = $props();

	type Visit = (typeof data.visits)[number];
	type Vaccination = (typeof data.vaccinations)[number];

	let visit = $state<Visit | 'new' | null>(null);
	let shot = $state<Vaccination | 'new' | null>(null);
	let open = $state<string | null>(null);
	let message = $state<string | null>(null);

	const thisYear = $derived(data.today.slice(0, 4));
	const tiles = $derived<Tile[]>([
		{
			label: `Visits in ${thisYear}`,
			value: String(data.visits.filter((v) => v.visitedOn.startsWith(thisYear)).length),
			wash: 'blue'
		},
		{
			label: 'Last visit',
			value: data.visits[0]?.visitedOn ?? '—',
			note: data.visits[0] ? VISIT_KIND[data.visits[0].kind] : undefined
		},
		{ label: 'Vaccinations', value: String(data.vaccinations.length), wash: 'green' },
		{
			label: 'Overdue',
			value: String(data.due.filter((d) => d.dueOn < data.today).length),
			color: data.due.some((d) => d.dueOn < data.today) ? 'var(--red)' : undefined
		}
	]);

	const title = (v: Visit) => v.specialty || v.provider || VISIT_KIND[v.kind];

	const afterSave =
		(close: () => void) =>
		() =>
		async ({
			update,
			result
		}: {
			update: (o?: { reset?: boolean }) => Promise<void>;
			result: { type: string; data?: Record<string, unknown> };
		}) => {
			await update({ reset: false });
			if (result.type === 'success') {
				close();
				message = null;
			} else if (result.type === 'failure') {
				message = String(result.data?.message ?? 'Not saved.');
			}
		};
</script>

<ScreenHeader
	title="Visits & vaccines"
	caption="Who was seen, when and why — and every jab, with the date the next one is due."
>
	{#snippet actions()}
		<button class="btn btn-primary" type="button" onclick={() => (visit = 'new')}>
			<Icon name="plus" size={16} /> Add a visit
		</button>
	{/snippet}
</ScreenHeader>

<SummaryBand {tiles} />

<ControlRow>
	{#snippet left()}
		<PersonSwitch people={data.healthPeople} current={data.healthPerson.id} />
	{/snippet}
	{#snippet right()}
		<button class="btn" type="button" onclick={() => (shot = 'new')}>
			<Icon name="plus" size={15} /> Add a vaccination
		</button>
	{/snippet}
</ControlRow>

<div class="board">
	<section class="card">
		<Eyebrow icon="stethoscope" hue="--blue" label="Visits" />
		{#if data.visits.length === 0}
			<p class="quiet">No visits recorded yet.</p>
		{:else}
			<ul class="list">
				{#each data.visits as v (v.id)}
					<li class="visit">
						<div class="row">
							<span class="mono date">{v.visitedOn}</span>
							<button class="main" type="button" onclick={() => (visit = v)}>
								<span class="name">{title(v)}</span>
								<span class="quiet">
									{VISIT_KIND[v.kind]}{v.provider && v.specialty ? ` · ${v.provider}` : ''}{v.reason
										? ` · ${v.reason}`
										: ''}
								</span>
							</button>
							{#if v.conditionName}<Pill hue="teal">{v.conditionName}</Pill>{/if}
							<button
								class="btn small"
								type="button"
								aria-expanded={open === v.id}
								onclick={() => (open = open === v.id ? null : v.id)}
							>
								<Icon name="folders" size={14} />
								{v.paper.documents.length}
							</button>
						</div>
						{#if open === v.id}
							<div class="paper">
								{#if v.notes}<p class="notes">{v.notes}</p>{/if}
								<DocumentsCard
									bare
									documents={v.paper.documents}
									target={{ id: v.id, kind: 'health_visit', label: `${title(v)} ${v.visitedOn}` }}
									emptyText="Nothing filed — the doctor's report or discharge letter belongs here."
									addHref={v.paper.addHref}
									attach={{ action: 'attachDocument', candidates: v.paper.candidates }}
									detachAction="detachDocument"
								/>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="card">
		<Eyebrow icon="check" hue="--green" label="Vaccinations" />
		{#if data.due.length}
			<ul class="due">
				{#each data.due as d (d.vaccine)}
					<li>
						<span>{d.vaccine}</span>
						<Pill hue={d.dueOn < data.today ? 'red' : 'grey'}>
							{d.dueOn < data.today ? 'overdue since' : 'next due'}
							{d.dueOn}
						</Pill>
					</li>
				{/each}
			</ul>
		{/if}
		{#if data.vaccinations.length === 0}
			<p class="quiet">No vaccinations recorded yet.</p>
		{:else}
			<ul class="list">
				{#each data.vaccinations as s (s.id)}
					<li>
						<button class="row shot" type="button" onclick={() => (shot = s)}>
							<span class="mono date">{s.givenOn}</span>
							<span class="name">{s.vaccine}</span>
							<span class="quiet">{s.doseLabel}</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

{#if visit}
	{@const v = visit === 'new' ? null : visit}
	<Modal title={v ? `${title(v)} · ${v.visitedOn}` : 'A visit'} onclose={() => (visit = null)}>
		<form
			class="dialog"
			method="POST"
			action="?/saveVisit"
			use:enhance={afterSave(() => (visit = null))}
		>
			<ActionError {message} />
			<input type="hidden" name="personId" value={data.healthPerson.id} />
			{#if v}<input type="hidden" name="id" value={v.id} />{/if}
			<div class="grid2">
				<Field label="Date">
					<input type="date" name="visitedOn" value={v?.visitedOn ?? data.today} required />
				</Field>
				<Field label="Kind">
					<select name="kind" value={v?.kind ?? 'checkup'}>
						{#each Object.entries(VISIT_KIND) as [value, label] (value)}
							<option {value}>{label}</option>
						{/each}
					</select>
				</Field>
			</div>
			<div class="grid2">
				<Field label="Speciality">
					<input name="specialty" value={v?.specialty ?? ''} placeholder="Endocrinology" />
				</Field>
				<Field label="Doctor or clinic">
					<input name="provider" value={v?.provider ?? ''} placeholder="MUDr. Svobodová" />
				</Field>
			</div>
			<Field label="Why">
				<input name="reason" value={v?.reason ?? ''} placeholder="Thyroid follow-up" />
			</Field>
			<Field label="About">
				<select name="conditionId" value={v?.conditionId ?? ''}>
					<option value="">— no condition —</option>
					{#each data.conditions as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
				</select>
			</Field>
			<Field label="What was said">
				<textarea name="notes" rows="4">{v?.notes ?? ''}</textarea>
			</Field>
			<div class="actions">
				{#if v}
					<button
						class="btn danger"
						type="submit"
						formaction="?/removeVisit"
						onclick={(e) => {
							if (!confirm('Delete this visit? Its documents stay in Documents.'))
								e.preventDefault();
						}}>Delete</button
					>
				{/if}
				<span class="spacer"></span>
				<button class="btn" type="button" onclick={() => (visit = null)}>Cancel</button>
				<button class="btn btn-primary" type="submit">Save</button>
			</div>
		</form>
	</Modal>
{/if}

{#if shot}
	{@const s = shot === 'new' ? null : shot}
	<Modal title={s ? s.vaccine : 'A vaccination'} onclose={() => (shot = null)}>
		<form
			class="dialog"
			method="POST"
			action="?/saveVaccination"
			use:enhance={afterSave(() => (shot = null))}
		>
			<ActionError {message} />
			<input type="hidden" name="personId" value={data.healthPerson.id} />
			{#if s}<input type="hidden" name="id" value={s.id} />{/if}
			<div class="grid2">
				<Field label="Vaccine">
					<input name="vaccine" value={s?.vaccine ?? ''} placeholder="Tetanus" required />
				</Field>
				<Field label="Dose">
					<input name="doseLabel" value={s?.doseLabel ?? ''} placeholder="booster, 2/3" />
				</Field>
			</div>
			<div class="grid2">
				<Field label="Given">
					<input type="date" name="givenOn" value={s?.givenOn ?? data.today} required />
				</Field>
				<Field label="Next dose due">
					<input type="date" name="nextDueOn" value={s?.nextDueOn ?? ''} />
				</Field>
			</div>
			<div class="grid2">
				<Field label="Lot number">
					<input name="lot" value={s?.lot ?? ''} class="mono" />
				</Field>
				<Field label="Given by">
					<input name="givenBy" value={s?.givenBy ?? ''} />
				</Field>
			</div>
			<Field label="Notes">
				<textarea name="notes" rows="2">{s?.notes ?? ''}</textarea>
			</Field>
			<div class="actions">
				{#if s}
					<button
						class="btn danger"
						type="submit"
						formaction="?/removeVaccination"
						onclick={(e) => {
							if (!confirm('Delete this vaccination?')) e.preventDefault();
						}}>Delete</button
					>
				{/if}
				<span class="spacer"></span>
				<button class="btn" type="button" onclick={() => (shot = null)}>Cancel</button>
				<button class="btn btn-primary" type="submit">Save</button>
			</div>
		</form>
	</Modal>
{/if}

<style>
	.board {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		gap: var(--space-8);
		align-items: start;
		margin-top: var(--space-8);
	}
	.card {
		display: grid;
		gap: var(--space-5);
		min-width: 0;
	}
	.list,
	.due {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.list > li {
		border-top: 1px solid var(--bd);
	}
	.list > li:first-child {
		border-top: none;
	}
	.row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-3) var(--space-6);
		padding: var(--space-4) 0;
	}
	.shot {
		width: 100%;
		background: none;
		border: none;
		min-height: auto;
		color: inherit;
		text-align: left;
		cursor: pointer;
		font-size: var(--text-md);
	}
	.shot:hover .name {
		color: var(--blue);
	}
	.main {
		flex: 1 1 200px;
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
	.date {
		min-width: 90px;
		font-size: var(--text-sm);
	}
	.paper {
		display: grid;
		gap: var(--space-4);
		padding: 0 0 var(--space-5) var(--space-6);
		box-shadow: inset 3px 0 0 var(--blue);
	}
	.notes {
		margin: 0;
		font-size: var(--text-md);
		color: var(--fg2);
		white-space: pre-line;
	}
	.due li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-4);
		padding: var(--space-2) 0;
		font-size: var(--text-md);
	}
	.small {
		min-height: auto;
		padding: var(--space-2) var(--space-4);
		font-size: var(--text-sm);
		gap: var(--space-2);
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
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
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
	.danger {
		color: var(--red);
	}
	@media (max-width: 899px) {
		.board {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
