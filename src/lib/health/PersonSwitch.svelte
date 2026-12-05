<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	//
	// Whose record the Health screens show. Nothing at all in a household of
	// one: a single choice is a label pretending to be a control.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Segmented from '$lib/components/Segmented.svelte';

	let { people, current }: { people: { id: string; name: string }[]; current: string } = $props();

	const options = $derived(people.map((p) => ({ value: p.id, label: p.name })));

	function choose(id: string) {
		const url = new URL(page.url);
		url.searchParams.set('person', id);
		void goto(url, { noScroll: true, keepFocus: true });
	}
</script>

{#if people.length > 1}
	<div class="switch" role="group" aria-label="Whose record">
		<Segmented {options} value={current} onchange={choose} />
	</div>
{/if}

<style>
	.switch {
		display: flex;
		overflow-x: auto;
		max-width: 100%;
	}
</style>
