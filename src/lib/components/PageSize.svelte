<script module lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	/** Page sizes for tall rows (year/month, rule+score); not the transactions
	 *  screen's 10/25/50, since a transaction row is one line. */
	export const LIST_PAGE_SIZES = [5, 25, 50] as const;
	export const DEFAULT_LIST_PAGE_SIZE = LIST_PAGE_SIZES[0];
</script>

<script lang="ts">
	import Segmented from './Segmented.svelte';

	let {
		size = $bindable(),
		onchange,
		label
	}: {
		size: number;
		/** Called after size changes; caller must reset its page index, or it
		 *  may point past the new page count. */
		onchange?: () => void;
		/** What a row is, plural, for the control's accessible name. */
		label: string;
	} = $props();

	const options = LIST_PAGE_SIZES.map((s) => ({ value: String(s), label: String(s) }));
</script>

<!-- The compact segmented control rather than a hand-drawn pill of its own:
     the one this replaced stood 19px tall, the smallest control in the product. -->
<Segmented
	{options}
	value={String(size)}
	size="sm"
	label="{label} per page"
	onchange={(next) => {
		size = Number(next);
		onchange?.();
	}}
/>
