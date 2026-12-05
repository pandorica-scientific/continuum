<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import { enhance } from '$app/forms';
	import ScreenHeader from '$lib/components/ScreenHeader.svelte';
	import SummaryBand from '$lib/components/SummaryBand.svelte';
	import ControlRow from '$lib/components/ControlRow.svelte';
	import Eyebrow from '$lib/components/Eyebrow.svelte';
	import Pill from '$lib/components/Pill.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import Field from '$lib/components/Field.svelte';
	import ActionError from '$lib/components/ActionError.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import IconTile from '$lib/components/IconTile.svelte';
	import PersonSwitch from '$lib/health/PersonSwitch.svelte';
	import FindingList from '$lib/health/FindingList.svelte';
	import type { Tile } from '$lib/components/tiles';
	import type { IconName } from '$lib/icons';
	import { BLOOD_TYPES, CONDITION_STATUS, FLAG_PILL, rangeLabel } from '$lib/health/view';
	import { ageOn } from '$lib/health/ranges';
	import type { TimelineKind } from '$lib/server/health/overview';

	let { data, form } = $props();

	let editingProfile = $state(false);
	// The latest of what happened; the rest on asking, so the page stays short.
	const HISTORY_SHOWN = 8;
	let wholeHistory = $state(false);
	$effect(() => {
		if (form?.message) editingProfile = true;
	});

	const o = $derived(data.overview);
	const profile = $derived(data.profile);
	const age = $derived(
		profile ? ageOn(data.today, { date: profile.bornOn, year: profile.birthYear }) : null
	);

	const tiles = $derived<Tile[]>([
		{
			label: 'Active conditions',
			value: String(o.conditions.length),
			wash: 'teal'
		},
		{
			label: 'Taking now',
			value: String(o.medications.length),
			unit: o.medications.length === 1 ? 'medicine' : 'medicines',
			wash: 'blue'
		},
		{
			label: 'Latest results out of range',
			value: String(o.outOfRange.length),
			note: o.analyteCount ? `of ${o.analyteCount} tests followed` : 'no results yet',
			color: o.outOfRange.length ? 'var(--yellow)' : undefined
		},
		{
			label: 'Last blood test',
			value: o.lastLabOn ?? '—',
			note: o.draftReports
				? `${o.draftReports} ${o.draftReports === 1 ? 'report' : 'reports'} to check`
				: undefined,
			color: o.draftReports ? 'var(--yellow)' : undefined
		}
	]);

	const TIMELINE_ICON: Record<TimelineKind, { icon: IconName; hue: string }> = {
		lab: { icon: 'flask', hue: '--purple' },
		visit: { icon: 'stethoscope', hue: '--blue' },
		imaging: { icon: 'image', hue: '--indigo' },
		condition: { icon: 'pulse', hue: '--teal' },
		medication: { icon: 'pill', hue: '--orange' },
		vaccine: { icon: 'check', hue: '--green' }
	};
</script>

<ScreenHeader
	title="Health"
	caption="Results, medicines and paperwork, kept together and in order for whoever asks next."
>
	{#snippet actions()}
		<a class="btn btn-primary" href="/health/labs">
			<Icon name="plus" size={16} /> Add lab results
		</a>
	{/snippet}
</ScreenHeader>

<SummaryBand {tiles} />

<ControlRow>
	{#snippet left()}
		<PersonSwitch people={data.healthPeople} current={data.healthPerson.id} />
	{/snippet}
	{#snippet right()}
		<button class="btn" type="button" onclick={() => (editingProfile = true)}>
			<Icon name="pencil" size={15} /> Profile
		</button>
	{/snippet}
</ControlRow>

<div class="board">
	<div class="column">
		{#if data.findings.length}
			<section class="card">
				<Eyebrow icon="pulse" hue="--orange" label="Worth a look" />
				<FindingList findings={data.findings} />
				<p class="quiet">
					Context from published sources, for orientation: not a medical device, a diagnosis or
					advice on what to do. Open a line for the detail and its sources.
				</p>
			</section>
		{/if}
		<section class="card">
			<Eyebrow icon="flask" hue="--purple" label="Out of range">
				{#snippet right()}<a class="open" href="/health/labs">Open →</a>{/snippet}
			</Eyebrow>
			{#if o.outOfRange.length === 0}
				<p class="quiet">
					{o.analyteCount
						? 'Every test followed was in range the last time it was taken.'
						: 'No lab results yet. Upload a report and the values land here.'}
				</p>
			{:else}
				<ul class="rows">
					{#each o.outOfRange as row (row.key)}
						<li>
							<a class="row" href="/health/labs/analytes/{row.key}">
								<span class="name">{row.name}</span>
								<span class="mono value">{row.value} <span class="quiet">{row.unit}</span></span>
								<span class="mono quiet range"
									>{rangeLabel(row.low, row.high, row.decimals, row.rangeSource)}</span
								>
								{#if row.flag}<Pill hue={FLAG_PILL[row.flag].hue}>{FLAG_PILL[row.flag].label}</Pill
									>{/if}
								<span class="mono quiet">{row.on}</span>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section class="card">
			<Eyebrow icon="pill" hue="--orange" label="Taking now">
				{#snippet right()}<a class="open" href="/health/medications">Open →</a>{/snippet}
			</Eyebrow>
			{#if o.medications.length === 0}
				<p class="quiet">Nothing recorded as being taken.</p>
			{:else}
				<ul class="rows">
					{#each o.medications as m (m.id)}
						<li class="row static">
							<span class="name">{m.name} <span class="quiet">{m.strength}</span></span>
							<span class="quiet">{m.asNeeded ? 'as needed' : m.dose}</span>
							{#if m.startedOn}<span class="mono quiet">since {m.startedOn}</span>{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section class="card">
			<Eyebrow icon="pulse" hue="--teal" label="Conditions">
				{#snippet right()}<a class="open" href="/health/conditions">Open →</a>{/snippet}
			</Eyebrow>
			{#if o.conditions.length === 0}
				<p class="quiet">No active or chronic conditions recorded.</p>
			{:else}
				<ul class="rows">
					{#each o.conditions as c (c.id)}
						<li class="row static">
							<span class="name"
								>{c.name}
								{#if c.code}<span class="mono quiet">{c.code}</span>{/if}</span
							>
							<Pill hue={CONDITION_STATUS[c.status].hue}>{CONDITION_STATUS[c.status].label}</Pill>
							{#if c.onsetOn}<span class="mono quiet">since {c.onsetOn}</span>{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		{#if o.vaccinesDue.length}
			<section class="card">
				<Eyebrow icon="calendar" hue="--green" label="Vaccines due">
					{#snippet right()}<a class="open" href="/health/visits">Open →</a>{/snippet}
				</Eyebrow>
				<ul class="rows">
					{#each o.vaccinesDue as v (v.vaccine)}
						<li class="row static">
							<span class="name">{v.vaccine}</span>
							<span class="mono quiet">last {v.lastOn}</span>
							<Pill hue={v.dueOn < data.today ? 'red' : 'grey'}>
								{v.dueOn < data.today ? 'overdue' : 'due'}
								{v.dueOn}
							</Pill>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>

	<div class="column">
		<section class="card">
			<Eyebrow icon="heart" hue="--series-health" label={data.healthPerson.name} />
			<dl class="facts">
				<dt>Age</dt>
				<dd class="mono">{age === null ? '—' : Math.floor(age)}</dd>
				<dt>Sex</dt>
				<dd>{profile?.sex ?? '—'}</dd>
				<dt>Blood type</dt>
				<dd class="mono">{profile?.bloodType || '—'}</dd>
				<dt>Allergies</dt>
				<dd>{profile?.allergies || 'none recorded'}</dd>
			</dl>
			{#if !profile?.sex || age === null}
				<p class="quiet hint">
					Sex and birth date choose which reference range a result is read against when the report
					printed none.
				</p>
			{/if}
		</section>

		<section class="card">
			<Eyebrow icon="clock" label="History" />
			{#if o.timeline.length === 0}
				<p class="quiet">Nothing has happened yet, as far as this record knows.</p>
			{:else}
				<ol class="timeline">
					{#each wholeHistory ? o.timeline : o.timeline.slice(0, HISTORY_SHOWN) as entry, i (i)}
						<li>
							<a href={entry.href}>
								<IconTile
									icon={TIMELINE_ICON[entry.kind].icon}
									hue={TIMELINE_ICON[entry.kind].hue}
									size={26}
								/>
								<span class="what">
									<span class="name">{entry.title}</span>
									{#if entry.detail}<span class="quiet">{entry.detail}</span>{/if}
								</span>
								<span class="mono quiet">{entry.on}</span>
							</a>
						</li>
					{/each}
				</ol>
				{#if o.timeline.length > HISTORY_SHOWN}
					<button class="more" type="button" onclick={() => (wholeHistory = !wholeHistory)}>
						{wholeHistory ? 'Show fewer' : `Show all ${o.timeline.length}`}
					</button>
				{/if}
			{/if}
		</section>
	</div>
</div>

{#if editingProfile}
	<Modal title="{data.healthPerson.name} · profile" onclose={() => (editingProfile = false)}>
		<form
			class="dialog"
			method="POST"
			action="?/profile"
			use:enhance={() =>
				async ({ update, result }) => {
					await update({ reset: false });
					if (result.type === 'success') editingProfile = false;
				}}
		>
			<ActionError message={form?.message ?? null} />
			<input type="hidden" name="personId" value={data.healthPerson.id} />
			<div class="grid2">
				<Field label="Sex">
					<select name="sex" value={profile?.sex ?? ''}>
						<option value="">not given</option>
						<option value="female">female</option>
						<option value="male">male</option>
					</select>
				</Field>
				<Field label="Birth date">
					<input type="date" name="bornOn" value={profile?.bornOn ?? ''} max={data.today} />
				</Field>
				<Field label="Blood type">
					<select name="bloodType" value={profile?.bloodType ?? ''}>
						<option value="">not known</option>
						{#each BLOOD_TYPES as type (type)}<option value={type}>{type}</option>{/each}
					</select>
				</Field>
			</div>
			<Field label="Allergies">
				<input name="allergies" value={profile?.allergies ?? ''} placeholder="Penicillin, pollen" />
			</Field>
			<Field label="Notes">
				<textarea name="notes" rows="3">{profile?.notes ?? ''}</textarea>
			</Field>
			{#if profile?.birthYear && !profile.bornOn}
				<p class="quiet">
					Until a birth date is given, the year from Settings ({profile.birthYear}) is used.
				</p>
			{/if}
			<div class="actions">
				<button class="btn" type="button" onclick={() => (editingProfile = false)}>Cancel</button>
				<button class="btn btn-primary" type="submit">Save</button>
			</div>
		</form>
	</Modal>
{/if}

<style>
	.more {
		justify-self: start;
		background: none;
		border: none;
		padding: 0;
		color: var(--blue);
		font: inherit;
		font-size: var(--text-sm);
		cursor: pointer;
	}
	.board {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		gap: var(--space-8);
		align-items: start;
	}
	.column {
		display: grid;
		gap: var(--space-8);
		min-width: 0;
	}
	.card {
		display: grid;
		gap: var(--space-6);
	}
	.open {
		font-size: var(--text-sm);
		color: var(--fg3);
		text-decoration: none;
	}
	.open:hover {
		color: var(--fg1);
	}
	.quiet {
		color: var(--fg3);
		font-size: var(--text-sm);
		margin: 0;
	}
	.rows {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
	}
	.row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-3) var(--space-6);
		padding: var(--space-4) 0;
		border-top: 1px solid var(--bd);
		color: inherit;
		text-decoration: none;
		font-size: var(--text-md);
	}
	li:first-child > .row,
	li.row:first-child {
		border-top: none;
	}
	a.row:hover .name {
		color: var(--blue);
	}
	.name {
		flex: 1 1 160px;
		min-width: 0;
		font-weight: 500;
	}
	.value {
		font-variant-numeric: tabular-nums;
	}
	.range {
		min-width: 80px;
	}
	.facts {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--space-3) var(--space-7);
		margin: 0;
		font-size: var(--text-md);
	}
	.facts dt {
		color: var(--fg3);
	}
	.facts dd {
		margin: 0;
	}
	.hint {
		border-top: 1px solid var(--bd);
		padding-top: var(--space-5);
	}
	.timeline {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-2);
	}
	.timeline a {
		display: flex;
		align-items: center;
		gap: var(--space-5);
		padding: var(--space-3) 0;
		color: inherit;
		text-decoration: none;
		font-size: var(--text-md);
	}
	.timeline a:hover .name {
		color: var(--blue);
	}
	.what {
		flex: 1;
		min-width: 0;
		display: grid;
	}
	.dialog {
		display: grid;
		gap: var(--space-6);
		min-width: min(520px, 80vw);
	}
	.grid2 {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
		gap: var(--space-5);
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--space-4);
	}
	@media (max-width: 899px) {
		.board {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
