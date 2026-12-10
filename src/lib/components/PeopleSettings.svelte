<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import { enhance } from '$app/forms';
	import { DEFAULT_ENROLLMENT_LINK_DAYS, daysPhrase } from '#lib/password-policy.ts';
	import { countryName, countryOptions } from '#lib/countries.ts';

	// Everything past the name is null for a non-admin — the server withholds it.
	interface PersonRow {
		id: string;
		name: string;
		initials: string;
		role: 'admin' | 'member' | null;
		birthYear: number | null;
		citizenship: string | null;
		deactivatedAt: Date | null;
		pending: boolean;
	}

	let {
		people,
		me,
		openMode = false,
		enrollmentLink = null,
		enrollmentLinkDays = DEFAULT_ENROLLMENT_LINK_DAYS
	}: {
		people: PersonRow[];
		me: { id: string; role: 'admin' | 'member' } | null;
		openMode?: boolean;
		enrollmentLink?: string | null;
		enrollmentLinkDays?: number;
	} = $props();

	let adding = $state(false);
	const isAdmin = $derived(me?.role === 'admin');

	function note(p: PersonRow): string {
		if (!p.role) return '';
		const bits: string[] = [p.role];
		if (p.birthYear) bits.push(`born ${p.birthYear}`);
		// Said out loud rather than left to the picker below: a household that
		// has not recorded one gets no residence floor, and no obligation for a
		// year it worked nowhere.
		bits.push(p.citizenship ? countryName(p.citizenship) : 'citizenship not set');
		// Meaningless while the instance is open — nobody needs a password to sign in.
		if (p.pending && !openMode) bits.push('not enrolled yet');
		if (p.deactivatedAt) bits.push('deactivated');
		return bits.join(' · ');
	}
</script>

<div class="card people">
	{#each people as p (p.id)}
		{@const label = note(p)}
		<div class="person-row" class:dimmed={p.deactivatedAt}>
			<span class="avatar">{p.initials}</span>
			<span class="mod-label">
				<span class="name">{p.name}</span>
				{#if label}<span class="note">{label}</span>{/if}
			</span>

			{#if isAdmin}
				<form method="POST" action="?/setCitizenship" use:enhance class="cit-form">
					<input type="hidden" name="personId" value={p.id} />
					<select name="citizenship" aria-label="Citizenship for {p.name}">
						<option value="">Citizenship —</option>
						{#each countryOptions() as c (c.code)}
							<option value={c.code} selected={c.code === p.citizenship}>{c.name}</option>
						{/each}
					</select>
					<button type="submit" class="btn">Save</button>
				</form>
			{/if}

			{#if isAdmin && p.id !== me?.id}
				<span class="row-actions">
					<!-- Not for a deactivated account: the server refuses to mint a new link.
					     Not in open mode either: everyone can already sign in as themselves
					     with no password and set one directly in their own Settings. -->
					{#if p.pending && !p.deactivatedAt && !openMode}
						<form method="POST" action="?/reissueEnrollment" use:enhance>
							<input type="hidden" name="personId" value={p.id} />
							<button type="submit" class="btn">New link</button>
						</form>
					{/if}
					<form method="POST" action="?/changePersonRole" use:enhance>
						<input type="hidden" name="personId" value={p.id} />
						<input type="hidden" name="role" value={p.role === 'admin' ? 'member' : 'admin'} />
						<button type="submit" class="btn">
							{p.role === 'admin' ? 'Make member' : 'Make admin'}
						</button>
					</form>
					{#if p.deactivatedAt}
						<form method="POST" action="?/reactivatePerson" use:enhance>
							<input type="hidden" name="personId" value={p.id} />
							<button type="submit" class="btn">Reactivate</button>
						</form>
					{:else}
						<form method="POST" action="?/deactivatePerson" use:enhance>
							<input type="hidden" name="personId" value={p.id} />
							<button type="submit" class="btn">Deactivate</button>
						</form>
					{/if}
				</span>
			{/if}
		</div>
	{/each}

	{#if enrollmentLink}
		<p class="note">
			Send this link to the new person — it is shown once and lasts {daysPhrase(
				enrollmentLinkDays
			)}.
		</p>
		<code class="reveal">{enrollmentLink}</code>
	{/if}

	{#if isAdmin}
		{#if adding}
			<form method="POST" action="?/addPerson" use:enhance class="add-form">
				<input name="name" placeholder="Name" />
				<input name="birthYear" placeholder="Birth year" inputmode="numeric" />
				<select name="citizenship" aria-label="Citizenship">
					<option value="">Citizenship —</option>
					{#each countryOptions() as c (c.code)}<option value={c.code}>{c.name}</option>{/each}
				</select>
				<select name="role">
					<option value="member">Member</option>
					<option value="admin">Administrator</option>
				</select>
				<button type="submit" class="btn">Add</button>
			</form>
		{:else}
			<button type="button" class="btn" onclick={() => (adding = true)}>➕ Add a person</button>
		{/if}
	{/if}
</div>

<style>
	/* Beside the name, because citizenship is a fact about the person rather
	   than an administrative action taken against them — it sits with the row,
	   not in the row's buttons. */
	.cit-form {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
		flex: none;
	}
	/* A select is as wide as its widest option unless told otherwise, and the
	   country list holds "United States Minor Outlying Islands" — which made one
	   picker wider than the name beside it. The chosen country is spelled out in
	   the row's own note either way. */
	.cit-form select {
		width: 170px;
		max-width: 100%;
	}
	/* Mirrors the module list on the same screen: a bordered row per entry. */
	.people {
		display: flex;
		flex-direction: column;
		gap: 0;
	}
	/* FOUR things sit in this row — avatar, name, citizenship, actions — and it
	   had three columns. The actions fell into an implicit second row, landed in
	   the 26px avatar column and drew outside the card, which is what an admin
	   saw against everybody but themselves (their own row has no actions, so it
	   fitted). Flex has no track count to get wrong: the actions keep to the
	   right, and drop to a line of their own when the row runs out of width. */
	.person-row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-4) var(--space-6);
		padding: var(--space-5) 0;
		border-top: 1px solid var(--bd);
	}
	.person-row:first-child {
		border-top: 0;
	}
	.person-row.dimmed {
		opacity: 0.55;
	}
	.avatar {
		flex: none;
		width: 26px;
		height: 26px;
		border-radius: 26px;
		background: var(--card3);
		display: grid;
		place-items: center;
		font-size: var(--text-xs);
	}
	/* The one thing that gives way, so everything after it sits at the right. */
	.mod-label {
		display: flex;
		flex-direction: column;
		flex: 1 1 10em;
		min-width: 0;
		font-size: var(--text-md);
	}
	/* The name only. The note wraps instead: it is where a country the 170px
	   picker cuts short is spelled out in full, so it must never be cut too. */
	.mod-label > .name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.note {
		color: var(--fg2);
		font-size: var(--text-sm);
	}
	code {
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		background: var(--card2);
		border-radius: var(--radius-xs);
		padding: 1px var(--space-2);
		/* A long address or a compose command should wrap inside the card rather
		   than push it wider on a phone. */
		overflow-wrap: anywhere;
	}
	.row-actions {
		display: flex;
		gap: var(--space-3);
		flex-wrap: wrap;
		justify-content: flex-end;
		/* Holds the actions at the right edge on the line they end up on —
		   including a line of their own, once the row has wrapped. */
		margin-left: auto;
	}
	.add-form {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) 90px minmax(0, 1fr) auto;
		gap: var(--space-3);
		padding-top: var(--space-5);
	}
	@media (max-width: 640px) {
		.add-form {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.reveal {
		display: block;
		word-break: break-all;
		font-size: var(--text-sm);
		margin-top: var(--space-4);
		padding: var(--space-4) var(--space-5);
		border: 1px solid var(--bd2);
		border-radius: var(--radius-md);
		background: var(--card2);
	}
</style>
