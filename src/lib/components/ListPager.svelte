<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	// The ‹ › nav shared by every screen that pages a long list. `PageSize` is
	// the separate size control and sits above the rows, not beside this.
	//
	// Local state rather than the URL, matching the rest of these screens'
	// view state (open year, person filter) — mixing local and URL state would
	// make a shared link restore only half a view.
	//
	// No rule of its own: it sits in `DataTable`'s foot, which draws the line
	// above it. A second rule here came out as a short stray line, only as wide
	// as the pager, floating above the full-width one.
	import Icon from './Icon.svelte';

	let {
		page = $bindable(),
		pages,
		range
	}: {
		page: number;
		pages: number;
		/** What the current page covers, e.g. "2019–2023" or "1–5 of 23". */
		range: string;
	} = $props();
</script>

<div class="pager">
	<button
		type="button"
		class="icon-btn sm"
		disabled={page === 0}
		aria-label="Previous page"
		onclick={() => (page = Math.max(0, page - 1))}
	>
		<Icon name="chevronLeft" size={14} />
	</button>
	<span class="page-of">
		{page + 1} / {pages}
		<span class="page-range">{range}</span>
	</span>
	<button
		type="button"
		class="icon-btn sm"
		disabled={page >= pages - 1}
		aria-label="Next page"
		onclick={() => (page = Math.min(pages - 1, page + 1))}
	>
		<Icon name="chevronRight" size={14} />
	</button>
</div>

<style>
	.pager {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: var(--space-4);
	}
	.page-of {
		display: flex;
		align-items: baseline;
		gap: var(--space-3);
		font-size: var(--text-sm);
		color: var(--fg2);
		font-family: var(--font-mono);
	}
	.page-range {
		font-size: var(--text-xs);
		color: var(--fg3);
	}
</style>
