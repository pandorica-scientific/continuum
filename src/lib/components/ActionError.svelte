<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	let { message }: { message: string | null } = $props();
</script>

{#if message}
	<p class="action-error" role="alert">{message}</p>
{/if}

<style>
	.action-error {
		margin: 0;
		border: 1px solid var(--red);
		background: var(--red-tint);
		color: var(--red);
		border-radius: var(--radius-lg);
		padding: var(--space-4) var(--space-6);
		font-size: var(--text-md);
	}
</style>
