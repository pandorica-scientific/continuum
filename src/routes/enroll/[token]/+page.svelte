<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import BrandMark from '#lib/components/BrandMark.svelte';
	import { passwordHint } from '#lib/password-policy.ts';

	let { data, form } = $props();
</script>

<svelte:head><title>Continuum — set your password</title></svelte:head>

<div class="wrap">
	<div class="brand">
		<BrandMark size={26} />
		<span class="wordmark">Continuum</span>
	</div>

	{#if form?.message}
		<div class="error">{form.message}</div>
	{/if}

	{#if data.valid}
		<form method="POST" class="card form">
			<p class="lead">Welcome, {data.name}. Choose a password to finish setting up your account.</p>
			<input
				name="password"
				type="password"
				placeholder={`Password (${passwordHint(data.passwordMinLength)})`}
				autocomplete="new-password"
			/>
			<input
				name="confirmPassword"
				type="password"
				placeholder="Repeat password"
				autocomplete="new-password"
			/>
			<button type="submit" class="btn btn-primary">Set password</button>
		</form>
	{:else}
		<div class="error">This link is not valid. Ask whoever invited you for a new one.</div>
	{/if}
</div>

<style>
	.wrap {
		max-width: 380px;
		margin: 0 auto;
		padding: 90px 20px;
		display: flex;
		flex-direction: column;
		gap: var(--space-8);
	}
	.brand {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.wordmark {
		font-size: var(--text-xl);
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.error {
		border: 1px solid var(--red);
		background: var(--red-tint);
		color: var(--red);
		border-radius: var(--radius-xl);
		padding: var(--space-4) var(--space-7);
		font-size: var(--text-md);
	}
	.form {
		display: flex;
		flex-direction: column;
		gap: var(--space-7);
		padding: var(--space-9);
	}
	.lead {
		font-size: var(--text-md);
		color: var(--fg2);
		margin: 0;
	}
	input {
		border: 1px solid var(--bd2);
		background: var(--card);
		color: var(--fg1);
		border-radius: var(--radius-md);
		padding: var(--space-4) var(--space-5);
		font-size: var(--text-md);
	}
</style>
