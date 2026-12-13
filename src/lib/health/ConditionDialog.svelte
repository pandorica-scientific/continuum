<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	//
	// Adding or editing a condition: the same form on the list of conditions
	// and on a condition's own page, posting to each page's `save` and `remove`.
	import { enhance } from '$app/forms';
	import Modal from '#lib/components/Modal.svelte';
	import Field from '#lib/components/Field.svelte';
	import ActionError from '#lib/components/ActionError.svelte';
	import type { EnumValue } from '#lib/enums.ts';

	let {
		condition,
		personId,
		onclose
	}: {
		condition: {
			id: string;
			name: string;
			code: string;
			status: EnumValue<'health_condition.status'>;
			onsetOn: string | null;
			resolvedOn: string | null;
			notes: string;
		} | null;
		personId: string;
		onclose: () => void;
	} = $props();

	let message = $state<string | null>(null);
	const c = $derived(condition);
</script>

<Modal title={c ? c.name : 'A condition'} {onclose}>
	<form
		class="dialog"
		method="POST"
		action="?/save"
		use:enhance={() =>
			async ({ update, result }) => {
				await update({ reset: false });
				if (result.type === 'success') {
					message = null;
					onclose();
				} else if (result.type === 'failure') {
					message = String(result.data?.message ?? 'Not saved.');
				}
			}}
	>
		<ActionError {message} />
		<input type="hidden" name="personId" value={personId} />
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
						if (!confirm(`Delete ${c.name}? Its documents stay in Documents.`)) e.preventDefault();
					}}
				>
					Delete
				</button>
			{/if}
			<span class="spacer"></span>
			<button class="btn" type="button" onclick={onclose}>Cancel</button>
			<button class="btn btn-primary" type="submit">Save</button>
		</div>
	</form>
</Modal>

<style>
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
