<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	// A filing cabinet with search, not a document management system: one rail,
	// one list, one document per row, inspector beside the list, not over it.
	// Testable decisions live in `#lib/documents-view`, since there's no
	// browser test suite here.
	import { untrack } from 'svelte';
	import { SvelteSet, SvelteURLSearchParams } from 'svelte/reactivity';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import ScreenHeader from '#lib/components/ScreenHeader.svelte';
	import SummaryBand from '#lib/components/SummaryBand.svelte';
	import ControlRow from '#lib/components/ControlRow.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Pill from '#lib/components/Pill.svelte';
	import Segmented from '#lib/components/Segmented.svelte';
	import SnippetMark from '#lib/components/SnippetMark.svelte';
	import UploadDropzone from '#lib/components/UploadDropzone.svelte';
	import { DOCUMENT_ACCEPT } from '#lib/uploads.ts';
	import TagField from '#lib/components/TagField.svelte';
	import TagsPanel from '#lib/components/TagsPanel.svelte';
	import CoverageView from '#lib/statements/CoverageView.svelte';
	import DossierView from '#lib/documents/DossierView.svelte';
	import QueueView from '#lib/documents/QueueView.svelte';
	import TimelineView from '#lib/documents/TimelineView.svelte';
	import YearDossierView from '#lib/documents/YearDossierView.svelte';
	import WalletView from '#lib/documents/WalletView.svelte';
	import DocumentsRail from '#lib/documents/DocumentsRail.svelte';
	import { documentFileHref, fileKindForExt } from '#lib/ui/file-viewer.ts';
	import {
		ALL_TYPES,
		EXPIRY_VERBS,
		EXPIRY_VERB_MEANINGS,
		identityKindLabel,
		mayProposeType,
		typeOptionsFor
	} from '#lib/documents/index.ts';
	import { countryName, countryOptions, flagEmoji } from '#lib/countries.ts';
	import IdentityFields from '#lib/documents/IdentityFields.svelte';
	import { ENGINE_LABELS } from '#lib/documents/templates.ts';
	import {
		aboutOptionLabel,
		documentChips,
		expiryTreatment,
		groupAboutOptions,
		groupDocuments,
		groupSummary,
		honestyState,
		readableSize,
		rowVariant,
		SOON_DAYS,
		splitSnippet,
		readableDate,
		sortDocuments,
		subLine,
		typeLabel,
		typeLabels,
		type DocChip,
		type GroupKey,
		type SortKey
	} from '#lib/documents/view.ts';
	import { navigating, page } from '$app/state';
	import { tagHue } from '#lib/tag-hue.ts';
	import { fitChips } from '#lib/actions/fit-chips.ts';

	let { data, form } = $props();

	let query = $state(untrack(() => data.query));
	let capturing = $state(untrack(() => data.prefill.open));
	let editing = $state(false);
	let selection = $state<string[]>([]);
	// Checkboxes appear on hover, or stay pinned once Select is on — permanent
	// checkboxes make the list look like a bulk-edit tool.
	let selecting = $state(false);
	let overflowOpen = $state(false);

	// Groups follow the Tax table: closed on arrival, chevron on every header.
	// Opens for you when there's only one, a search is on, or the open
	// document is in it.
	let openGroups = new SvelteSet<string>();
	let touchedGroups = $state(false);
	$effect(() => {
		void data.rows;
		void data.group;
		touchedGroups = false;
		openGroups.clear();
	});
	function groupOpen(key: string): boolean {
		if (data.group === 'none' || data.query) return true;
		if (openGroups.has(key)) return true;
		if (touchedGroups) return false;
		if (groups.length === 1) return true;
		return Boolean(
			data.selected &&
			groups.find((g) => g.key === key)?.items.some((i) => i.id === data.selected?.id)
		);
	}
	function toggleGroup(key: string) {
		if (groupOpen(key)) {
			// Remembered as a closing, not "no opinion" — else it springs open again.
			const stillOpen = groups.filter((g) => g.key !== key && groupOpen(g.key)).map((g) => g.key);
			touchedGroups = true;
			for (const k of stillOpen) openGroups.add(k);
			openGroups.delete(key);
		} else {
			openGroups.add(key);
		}
	}

	let confirmingDelete = $state(false);
	let replacing = $state(false);
	/** The type the FORM holds, which decides whether Identity fields show —
	 *  `data.selected.type` is what was saved. */
	let editType = $state('other');
	/** The shelf the FORM holds, which decides what the type picker offers. */
	let editShelf = $state('');
	/** Whether the type in the form was put there by a shelf rather than chosen. */
	let typeProposed = $state(false);
	/** Widened past the shelf's own list, for as long as the inspector is open. */
	let allTypes = $state(false);
	/** What this household calls each type: the built-ins, plus its own. */
	const labels = $derived(typeLabels(data.documentTypes));

	/** The amber window each kind of paper earns, as a map rather than a
	 *  per-row lookup — the answer only changes when a type is edited. */
	const reminderDays = $derived(
		new Map(data.documentTypes.map((t) => [t.key, t.reminderDays ?? SOON_DAYS]))
	);
	const editTypeOptions = $derived(
		typeOptionsFor(
			data.shelves.find((s) => s.key === editShelf)?.types ?? [],
			editType,
			labels,
			allTypes
		)
	);
	let numberShown = $state(false);
	/** The identity fields of the open document, whatever its type says now. */
	const identity = $derived(data.selected?.identityDetail ?? null);
	/** What the shelf CAN draw, or null while searching (search forces the
	 *  list, so offering the switch there would undo itself). */
	const layoutSwitch = $derived(!data.query && data.shelfLayout ? data.shelfLayout : null);

	$effect(() => {
		void data.rows;
		confirmingDelete = false;
		selection = [];
		selecting = false;
	});
	$effect(() => {
		// The inspector opens read-only.
		const selected = data.selected;
		editing = false;
		replacing = false;
		overflowOpen = false;
		numberShown = false;
		editType = selected?.type ?? 'other';
		editShelf = selected?.shelfKey ?? '';
		typeProposed = false;
		allTypes = false;
	});

	const today = new Date().toISOString().slice(0, 10);
	// What the preview can show inline; anything else degrades to an iframe.
	const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'];

	function navigate(next: Record<string, string | string[] | null>) {
		const params = new SvelteURLSearchParams(window.location.search);
		for (const [key, value] of Object.entries(next)) {
			params.delete(key);
			if (Array.isArray(value)) for (const v of value) params.append(key, v);
			else if (value !== null && value !== '') params.set(key, value);
		}
		goto(`?${params.toString()}`, { reset: false });
	}

	/** The params that decide WHICH documents the centre column holds; everything
	 *  else just rearranges what's already there. */
	const ROW_SET_PARAMS = [
		'shelf',
		'q',
		'view',
		'group',
		'sort',
		'type',
		'entity',
		'tag',
		'period',
		'country',
		'archived'
	];

	/** Whether anything is narrowing the list. Derived once: the filter bar asks
	 *  twice, and two copies of a five-way condition drift apart. */
	const filtered = $derived(
		data.filters.tags.length > 0 ||
			Boolean(data.filters.type) ||
			Boolean(data.filters.entity) ||
			Boolean(data.filters.period) ||
			Boolean(data.filters.country)
	);

	/** The URL a fact chip points at, so it is a real link and not a div. */
	function chipHref(chip: DocChip): string {
		if (!chip.filter) return '#';
		const next = new URL(page.url.href);
		next.searchParams.set(chip.filter.key, chip.filter.value);
		next.searchParams.delete('doc');
		return `${next.pathname}${next.search}`;
	}

	/** Whether the pending navigation is about to change the document set —
	 *  not, say, just the coverage ribbon's year, which shouldn't blank the column. */
	const reloading = $derived.by(() => {
		const to = navigating.to;
		if (!to) return false;
		const now = page.url.searchParams;
		const next = to.url.searchParams;
		return ROW_SET_PARAMS.some(
			(key) => now.getAll(key).join('\u0000') !== next.getAll(key).join('\u0000')
		);
	});

	const groups = $derived(
		groupDocuments(
			sortDocuments(data.rows, data.sort as SortKey),
			data.group as GroupKey,
			today,
			labels
		)
	);
	const groupHeading = $derived(
		{ type: 'Type', entity: 'About', year: 'Year', expiry: 'Expiry', none: '' }[
			data.group as GroupKey
		] ?? ''
	);
	const shelfLabel = $derived(
		data.shelves.find((s) => s.key === data.shelf)?.label ?? 'Everything'
	);
	const captureShelf = $derived(data.prefill.shelf || 'inbox');
	const captureShelfLabel = $derived(
		data.shelves.find((s) => s.key === captureShelf)?.label ?? 'Inbox'
	);

	// A contextual add's pickable half is a chip already ticked in the capture
	// picker; the rest has no list to tick and travels as a hidden input.
	const prefilled = $derived(new Set(data.prefill.targets.map((t) => t.id)));
	const prefillReadOnly = $derived(data.prefill.targets.filter((t) => !t.pickable));

	const toggleSelected = (id: string) =>
		(selection = selection.includes(id) ? selection.filter((s) => s !== id) : [...selection, id]);

	// Read-only chips a person has taken off, until Save — removing one drops
	// the chip and its hidden input, so the server-side diff sees the link gone.
	let unlinked = $state<string[]>([]);
	$effect(() => {
		void editing;
		void data.selected?.id;
		unlinked = [];
	});

	/** One chip: enough to draw it and to post it. */
	interface AboutChip {
		id: string;
		name: string;
		meta?: string;
	}

	/** Every link the open document has, grouped by heading. Pickable kinds
	 *  come from the registry; non-pickable ones from the document's own
	 *  links, since a link with no chip is a link a save would forget. */
	const aboutGroups = $derived.by(() => {
		const groups: { label: string; pickable: boolean; items: AboutChip[] }[] = [];
		const groupFor = (label: string, pickable: boolean) => {
			const existing = groups.find((g) => g.label === label);
			if (existing) return existing;
			const fresh = { label, pickable, items: [] as AboutChip[] };
			groups.push(fresh);
			return fresh;
		};
		// `data.pickableTargets` is scoped to the shelf on screen (an
		// organisation-unit shelf offers only organisations, never people), so
		// a link's KIND being pickable in general does not mean THIS link has a
		// checkbox here. Testing the id against what is actually offered is
		// what keeps a person link from disappearing — with no checkbox and no
		// hidden input — the moment the document is viewed from a shelf whose
		// picker doesn't cover that kind.
		const offeredIds = new Set(data.pickableTargets.map((t) => t.id));
		for (const target of data.pickableTargets) groupFor(target.groupLabel, true).items.push(target);
		for (const link of data.selected?.links ?? []) {
			if (offeredIds.has(link.id) || unlinked.includes(link.id)) continue;
			groupFor(link.groupLabel, false).items.push(link);
		}
		return groups.filter((g) => g.items.length > 0);
	});
</script>

<!-- The shelf IS the screen: its name is the title, its question is the
     caption, and the three figures beneath answer that question. Before
     v0.8.0 this said "Documents" on every shelf, and what the shelf was for
     lived in a banner below a toolbar. -->
<ScreenHeader emoji={data.screen.emoji} title={data.screen.label} caption={data.screen.question}>
	{#snippet actions()}
		<span class="mono screen-count">
			{data.screen.count}
			{data.screen.count === 1 ? 'document' : 'documents'}
		</span>
	{/snippet}
</ScreenHeader>

<SummaryBand tiles={data.tiles} />

{#if form?.message}
	<!-- The same slot carries a refusal and a report. A bulk edit that skipped a
	     payslip did what was asked of it everywhere else, so it is amber and
	     announced as a status; a refusal stays red and is announced as an alert. -->
	<div class="error" class:notice={form?.ok} role={form?.ok ? 'status' : 'alert'}>
		{form.message}
	</div>
{/if}

{#if form?.ok && form?.addedIds?.length}
	<div class="ack">
		<Pill hue="green">
			Added {form.addedIds.length > 1 ? `${form.addedIds.length} to` : 'to'}
			{form.addedShelf === 'inbox' ? 'Inbox' : form.addedShelf}
		</Pill>
		{#if form.addedIds.length === 1}
			<button
				type="button"
				class="link-btn"
				onclick={() => navigate({ doc: form.addedIds[0], add: null })}
			>
				File it now
			</button>
		{:else}
			<a class="link-btn" href="/documents?shelf=inbox">Review them now</a>
		{/if}
	</div>
{/if}

<ControlRow>
	{#snippet left()}
		<div class="search">
			<span class="search-icon"><Icon name="search" size={16} /></span>
			<input
				type="search"
				bind:value={query}
				placeholder="Search documents and their contents…"
				onkeydown={(e) => e.key === 'Enter' && navigate({ q: query, doc: null })}
				aria-label="Search documents"
			/>
		</div>
	{/snippet}
	{#snippet right()}
		{#if layoutSwitch}
			<!-- Two segments and no third state: the shelf's own engine, or the
			     list it would otherwise be. A search removes this control rather
			     than disabling it, because a search always renders the list. -->
			<Segmented
				options={[
					{ value: 'shelf', label: ENGINE_LABELS[layoutSwitch] },
					{ value: 'list', label: 'List' }
				]}
				value={data.view === 'shelf' ? 'shelf' : 'list'}
				onchange={(value) => navigate({ view: value === 'list' ? 'list' : null })}
			/>
		{/if}
		<button type="button" class="btn btn-primary" onclick={() => (capturing = !capturing)}>
			Add document
		</button>
	{/snippet}
</ControlRow>

{#if capturing}
	<form
		class="capture"
		method="POST"
		action="?/addDocument"
		enctype="multipart/form-data"
		use:enhance={() =>
			async ({ update }) => {
				await update();
				capturing = false;
			}}
	>
		<!-- Capture REQUIRES nothing. A file, a generated name, the Inbox — filing
		     is a separate decision made later, or never. What it now offers is
		     the same picker the inspector draws, because the person who has just
		     scanned a lease usually knows whose lease it is, and a second pass to
		     say so is a second pass most paper never gets. -->
		<input type="hidden" name="shelf" value={captureShelf} />
		<!-- What the screen that sent us here already knows, and could not be
		     ticked in a list: the transaction a receipt was captured from. A
		     hidden input and a chip that states it, since there is no list of
		     every transaction to tick it out of. The pickable half of a prefill
		     is a ticked chip below instead — one input per link, never two. -->
		{#each prefillReadOnly as target (target.id)}
			<input type="hidden" name="linkIds" value={target.id} />
		{/each}
		<UploadDropzone
			name="file"
			accept={DOCUMENT_ACCEPT}
			multiple
			idleText="Drop files here, or click to browse"
			description="PDF, images, text and spreadsheets — several at once is fine"
		/>
		<div class="sec capture-about">
			<span class="eyebrow">About — optional</span>
			<div class="about">
				<!-- Registry order: the kinds the document side may pick, then the
				     prefill's read-only groups after — the same order `aboutGroups`
				     above puts them in for the inspector. A transaction is
				     deliberately absent from the pickable half: a list of every
				     payment the household has made is a list nobody can search by
				     eye, which is exactly why it arrives as a read-only prefill chip
				     instead. -->
				{#each groupAboutOptions(data.pickableTargets) as group (group.label)}
					<div class="about-group">
						<span class="mono about-kind">{group.label}</span>
						<div class="chips">
							{#each group.options as target (target.id)}
								<label class="pick-chip">
									<input
										type="checkbox"
										name="linkIds"
										value={target.id}
										checked={prefilled.has(target.id)}
									/>
									<span>{target.name}</span>
								</label>
							{/each}
						</div>
					</div>
				{/each}
				{#each groupAboutOptions(prefillReadOnly) as group (group.label)}
					<div class="about-group">
						<span class="mono about-kind">{group.label}</span>
						<div class="chips">
							{#each group.options as target (target.id)}
								<span class="link-chip">
									<span>{target.name}</span>
									{#if target.meta}<span class="quiet chip-meta">{target.meta}</span>{/if}
								</span>
							{/each}
						</div>
					</div>
				{/each}
			</div>
			<!-- A subject nobody has made yet. The server upserts by name, so
			     typing one that already exists files against it rather than
			     making a second. -->
			<input name="newSubject" placeholder="Or a new subject — the boiler, the old car…" />
		</div>
		<div class="capture-foot">
			<span class="quiet">
				They go to {captureShelfLabel} with their own names. Everything above is optional.
			</span>
			<button type="submit" class="btn btn-primary">Add</button>
			<button type="button" class="btn" onclick={() => (capturing = false)}>Cancel</button>
		</div>
	</form>
{/if}

{#snippet tabs()}
	<!-- The same control the Cards/List switch is: two views of one shelf,
	     not two loose buttons.

	     Timeline reads the career; Year dossier reads one year. What was here
	     before — Employers and Tax years — was two screens for one derivation,
	     and a reader on either could not see that the first decided the second. -->
	<div class="tabs">
		<Segmented
			options={[
				{ value: 'timeline', label: 'Timeline' },
				{ value: 'dossier', label: 'Year dossier' }
			]}
			value={data.tab ?? 'timeline'}
			onchange={(value) => navigate({ tab: value === 'dossier' ? 'dossier' : null, doc: null })}
		/>
	</div>
{/snippet}

<section class="layout" class:with-inspector={data.selected}>
	<DocumentsRail {data} />

	<div class="area">
		{#if data.view === 'tags' && data.tagsScreen}
			<TagsPanel screen={data.tagsScreen} message={form?.message} />
		{:else}
			{#if data.view !== 'shelf'}
				<!-- Group, Sort and Select are LIST controls, and they live with the
				     list. None of the three has a meaning against a wallet or a set
				     of cards: the engine already decided the grouping and the order,
				     and bulk selection is a list gesture. -->
				{#if data.archivedHidden > 0 || data.includeArchived}
					<div class="archive-line">
						<span class="quiet">
							Active subjects · <span class="mono">{data.archivedHidden}</span>
							{data.archivedHidden === 1 ? 'document' : 'documents'} hidden from archived subjects
						</span>
						<button
							type="button"
							class="btn btn-sm"
							class:active={data.includeArchived}
							onclick={() => navigate({ archived: data.includeArchived ? null : '1' })}
						>
							{data.includeArchived ? 'Hide archived' : 'Include archived subjects'}
						</button>
					</div>
				{/if}

				<div class="list-controls">
					<span class="eyebrow group-label">Group</span>
					<Segmented
						options={[
							{ value: 'type', label: 'Type' },
							{ value: 'entity', label: 'Entity' },
							{ value: 'year', label: 'Year' },
							{ value: 'expiry', label: 'Expiry' },
							{ value: 'none', label: 'None' }
						]}
						value={data.group}
						onchange={(value) => navigate({ group: value === data.defaultGroup ? null : value })}
					/>

					<!-- Group is not sort. Two questions, two controls. -->
					<select
						class="sort"
						aria-label="Sort documents"
						value={data.sort}
						onchange={(e) =>
							navigate({ sort: e.currentTarget.value === 'newest' ? null : e.currentTarget.value })}
					>
						<option value="newest">Sort · Newest first</option>
						<option value="oldest">Sort · Oldest first</option>
						<option value="name">Sort · Name A–Z</option>
						<option value="expiry">Sort · Expiry soonest</option>
					</select>

					<button
						type="button"
						class="btn select-toggle"
						class:active={selecting}
						onclick={() => {
							selecting = !selecting;
							if (!selecting) selection = [];
						}}
					>
						Select
					</button>
				</div>
			{/if}

			{#if data.rows.length > 0 || filtered}
				<!-- Filters narrow the list and never the rail. Each offers only what is
			     on the shelf in view, with the count it would leave, so no choice
			     empties the screen. Every filter is in the URL: a bookmark is the
			     saved view. -->
				<div class="filters">
					<select
						class="filter"
						aria-label="Filter by type"
						value={data.filters.type}
						onchange={(e) => navigate({ type: e.currentTarget.value, doc: null })}
					>
						<option value="">Type · any</option>
						{#each data.filterOptions.types as t (t.code)}
							<option value={t.code}>{typeLabel(t.code, labels)} · {t.count}</option>
						{/each}
					</select>
					<select
						class="filter"
						aria-label="Filter by what it is about"
						value={data.filters.entity}
						onchange={(e) => navigate({ entity: e.currentTarget.value, doc: null })}
					>
						<option value="">About · anything</option>
						<!-- Grouped, because every registered kind reaches this list now:
						     "Alza 2026-03-04" between "Robert" and "Vinohrady flat" says
						     nothing about which is a person and which is a payment. The
						     order is the load's; the view only buckets it. -->
						{#each groupAboutOptions(data.filterOptions.entities) as group (group.label)}
							<optgroup label={group.label}>
								{#each group.options as e (e.id)}
									<option value={e.id}>{aboutOptionLabel(e)}</option>
								{/each}
							</optgroup>
						{/each}
					</select>
					<div class="tag-filter">
						<TagField
							tags={[...data.filters.tags]}
							known={data.filterOptions.tags.map((t) => t.name)}
							placeholder={data.filters.tags.length ? 'and…' : 'Filter by tag…'}
							onchange={(tags) => navigate({ tag: tags, doc: null })}
						/>
					</div>
					{#if data.filters.period}
						<!-- Set by a row's own period chip rather than by a picker: the
						     list of months a household has paper for is long, and the
						     chip is where somebody already is when they want it. -->
						<button
							type="button"
							class="btn btn-sm active"
							onclick={() => navigate({ period: null, doc: null })}
						>
							{data.filters.period}
							<Icon name="close" size={12} />
						</button>
					{/if}
					{#if data.filters.country}
						<button
							type="button"
							class="btn btn-sm active"
							onclick={() => navigate({ country: null, doc: null })}
						>
							{flagEmoji(data.filters.country)}
							{countryName(data.filters.country)}
							<Icon name="close" size={12} />
						</button>
					{/if}
					{#if filtered}
						<button
							type="button"
							class="link-btn"
							onclick={() =>
								navigate({ tag: null, type: null, entity: null, period: null, country: null })}
						>
							Clear filters
						</button>
					{/if}
				</div>
			{/if}

			{#if selection.length > 0}
				<form class="bulk" method="POST" action="?/bulkUpdate" use:enhance>
					{#each selection as id (id)}<input type="hidden" name="ids" value={id} />{/each}
					<span class="mono">{selection.length} selected</span>
					<select name="shelf" aria-label="Move to shelf">
						<option value="">Shelf…</option>
						{#each data.shelves.filter((s) => s.key !== 'all') as s (s.key)}
							<option value={s.key}>{s.label}</option>
						{/each}
					</select>
					<select name="type" aria-label="Set type">
						<option value="">Type…</option>
						{#each Object.entries(labels) as [code, label] (code)}
							<option value={code}>{label}</option>
						{/each}
					</select>
					<TagField known={data.knownTags} placeholder="Add tags…" />
					<button type="submit" class="btn btn-primary">Apply</button>
					<button
						type="button"
						class="btn cancel"
						onclick={() => {
							selection = [];
							selecting = false;
						}}
					>
						Cancel selection
					</button>
				</form>
			{/if}

			{#if reloading}
				<!-- Three static blocks, always three regardless of the real count: a
			     guessed count that then changes is worse than none. No shimmer —
			     the system has no animation. -->
				<div class="loading" aria-hidden="true">
					<div class="skeleton" style:opacity="1"></div>
					<div class="skeleton" style:opacity="0.7"></div>
					<div class="skeleton" style:opacity="0.45"></div>
				</div>
			{:else if data.rows.length === 0 && !(data.view === 'shelf' && (data.layout === 'dossier' || data.layout === 'queue'))}
				<!-- A dossier draws its own empty state: an empty shelf still has
				     cards to make and slots to show as missing, which is the whole
				     reason it is a dossier rather than a list. -->
				{#if data.query}
					{@const state = honestyState(data.query, 0, data.honesty)}
					<div class="honesty">
						{#if state === 'archived-only'}
							<span class="mono h-key">ARCHIVED ONLY</span>
							<p class="h-head">No active documents match “{data.query}”.</p>
							<p class="h-body">
								<span class="mono">{data.honesty?.archivedOnly}</span>
								{data.honesty?.archivedOnly === 1 ? 'match belongs' : 'matches belong'} only to archived
								subjects.
							</p>
							<button type="button" class="btn h-act" onclick={() => navigate({ archived: '1' })}>
								Show archived matches
							</button>
						{:else if state === 'preparing'}
							<span class="mono h-key">STILL PREPARING</span>
							<p class="h-head">
								No match yet. <span class="mono">{data.honesty?.pending}</span> documents are still being
								prepared for content search.
							</p>
							<p class="h-body">
								Their contents are not searchable until that finishes. Names, notes and tags already
								are.
							</p>
						{:else}
							<span class="mono h-key">NO MATCH</span>
							<p class="h-head">
								No documents match “{data.query}”. Try fewer words or remove a filter.
							</p>
							<p class="h-body">
								No match in names, entities, tags, notes or searchable contents.
								{#if data.honesty?.notSearchable}
									<span class="mono">{data.honesty.notSearchable}</span> documents don't have searchable
									contents.
								{/if}
							</p>
							<button type="button" class="btn h-act" onclick={() => navigate({ q: null })}>
								Clear search
							</button>
						{/if}
					</div>
				{:else if data.total === 0 && data.shelf === 'all'}
					<!-- Fresh install: the dropzone IS the empty state, at full width.
				     Its dashed border is its own treatment, not a new one. -->
					<form
						class="fresh"
						method="POST"
						action="?/addDocument"
						enctype="multipart/form-data"
						use:enhance
					>
						<input type="hidden" name="shelf" value="inbox" />
						<p class="empty-title">No documents yet.</p>
						<p class="quiet">
							Drop files here, or click to browse. A name is generated and they go to the Inbox —
							nothing else is asked of you.
						</p>
						<UploadDropzone
							name="file"
							accept={DOCUMENT_ACCEPT}
							multiple
							idleText="Drop files here, or click to browse"
						/>
						<button type="submit" class="btn btn-primary">Add</button>
					</form>
				{:else}
					<div class="empty">
						<p class="empty-title">Nothing on {shelfLabel} yet.</p>
						{#if data.emptyHint}
							<!-- What the shelf is for, in its own words: an empty shelf is the
							     one moment somebody is asking what belongs on it. -->
							<p class="quiet">{data.emptyHint}</p>
						{/if}
						<p class="quiet">
							Add a document from the toolbar and it lands in the Inbox — file it here from there.
						</p>
					</div>
				{/if}
			{:else if data.view === 'shelf' && data.layout === 'queue' && data.queue}
				<!-- One document at a time, until nothing is left. The only good
				     state for the Inbox is empty. -->
				<QueueView
					queue={data.queue}
					documentTypes={data.documentTypes}
					knownTags={data.knownTags}
					onopen={(id) => navigate({ doc: id })}
				/>
			{:else if data.view === 'shelf' && data.layout === 'wallet'}
				<!-- Same rows, same inspector: a card is another way into the document
				     the list would have opened, not another screen. -->
				<WalletView
					rows={data.rows}
					people={data.householdPeople}
					{labels}
					{reminderDays}
					{today}
					selectedId={data.selected?.id}
					onopen={(id) => navigate({ doc: id })}
				/>
			{:else if data.view === 'shelf' && data.tab && data.taxYears && data.dossier}
				<!-- Income and tax on one screen, two ways of reading it. What earned
				     decides what is owed, so the shelf draws both halves at once and
				     never asks the reader to hold one of them in their head. -->
				{@render tabs()}
				{#if data.tab === 'dossier'}
					<YearDossierView
						dossier={data.dossier}
						years={data.taxYears}
						people={data.householdPeople}
						thisYear={Number(today.slice(0, 4))}
						onopen={(id) => navigate({ doc: id })}
					/>
				{:else}
					<TimelineView
						dossier={data.dossier}
						years={data.taxYears}
						people={data.householdPeople}
						thisYear={Number(today.slice(0, 4))}
						onopen={(id) => navigate({ doc: id })}
						onyear={(year) => navigate({ year: String(year) })}
					/>
				{/if}
			{:else if data.view === 'shelf' && data.layout === 'dossier' && data.dossier}
				<!-- One card per unit, with what it owes you and what never arrived. -->
				<DossierView
					dossier={data.dossier}
					proposals={data.proposals}
					closed={data.closed}
					shelfKey={data.shelf}
					people={data.householdPeople}
					onopen={(id) => navigate({ doc: id })}
					onyear={(year) => navigate({ year: String(year) })}
					onclosed={(ids) => navigate({ closed: ids.join(',') || null })}
				/>
			{:else if data.view === 'shelf' && data.layout === 'completeness' && data.coverage}
				<!-- The one shelf drawn by what it is MISSING. Same inspector: a band
				     is another way into the document the list would have opened. -->
				<CoverageView
					coverage={data.coverage}
					onopen={(id) => navigate({ doc: id })}
					onyear={(year) => navigate({ year: String(year) })}
					ondecade={(firstYear) => navigate({ decade: String(firstYear) })}
				/>
			{:else}
				{#if honestyState(data.query, data.rows.length, data.honesty) === 'not-searchable'}
					<p class="quiet">
						<span class="mono">{data.honesty?.notSearchable}</span> documents cannot be searched by contents
						— photographs and scans without a text layer are matched on name, note and tags only.
					</p>
				{/if}
				<div class="matrix">
					{#if data.group !== 'none'}
						<!-- The same header the Tax and Salary tables carry: what each column
						     of a collapsed row means, so a closed group still says something. -->
						<div class="mhead">
							<span class="h-cell">{groupHeading}</span>
							<span class="h-cell right">Documents</span>
							<span class="h-cell right">Attention</span>
							<span class="h-cell right">Next expiry</span>
						</div>
					{/if}
					{#each groups as g (g.key)}
						{@const open = groupOpen(g.key)}
						{@const summary = groupSummary(g.items, today)}
						<div class="group" class:open>
							{#if g.label}
								<button
									type="button"
									class="group-head"
									class:open
									aria-expanded={open}
									onclick={() => toggleGroup(g.key)}
								>
									<span class="group-label">
										<span class="chevron" class:open aria-hidden="true">
											<Icon name="chevronRight" size={12} />
										</span>
										{g.label}
									</span>
									<span class="cell right"><span class="mono c-main">{summary.count}</span></span>
									<span class="cell right">
										{#if summary.expired}
											<span class="c-main mono" style:color="var(--red)">
												{summary.expired} expired
											</span>
										{/if}
										{#if summary.soon}
											<span class="c-sub mono" style:color="var(--yellow)">
												{summary.soon} soon
											</span>
										{/if}
										{#if !summary.expired && !summary.soon}<span class="absent">·</span>{/if}
									</span>
									<span class="cell right">
										{#if summary.nextExpiry}
											<span class="mono c-main">{readableDate(summary.nextExpiry)}</span>
										{:else}
											<span class="absent">·</span>
										{/if}
									</span>
								</button>
							{/if}
							{#each open ? g.items : [] as d (d.id)}
								{@const expiry = expiryTreatment(
									d,
									d.subjectArchived,
									today,
									'wide',
									reminderDays.get(d.type)
								)}
								{@const variant = rowVariant(d.match)}
								{@const parts = d.match?.snippet ? splitSnippet(d.match.snippet, data.query) : null}
								{@const nameParts = data.query ? splitSnippet(d.name, data.query) : null}
								<div
									class="row"
									class:selected={data.selected?.id === d.id}
									class:picked={selection.includes(d.id)}
									class:tall={variant !== 'metadata'}
								>
									<button
										type="button"
										class="row-main"
										onclick={() => navigate({ doc: d.id })}
										aria-label="Open {d.name}"
									>
										<span class="mono ext">{d.ext}</span>
										<span class="names">
											<span class="row-name">
												{#if nameParts}
													{nameParts.before}<SnippetMark>
														{nameParts.match}
													</SnippetMark>{nameParts.after}
												{:else}
													{d.name}
												{/if}
												{#if d.subjectArchived}
													<span class="chip">Archived subject</span>
												{/if}
											</span>
											<span class="sub">
												<span class="sub-text">{subLine(d)}</span>
												<!-- What the document already SAYS, then what somebody chose
												     to call it. Two vocabularies, two treatments: a derived
												     fact is an outline, a tag keeps its colour. As many as
												     fit on the line, the rest counted. -->
												<span class="row-tags" use:fitChips={[d.id, d.tags]}>
													{#each documentChips(d, labels) as chip (chip.kind + chip.text)}<a
															class="chip fact"
															data-chip
															style:color="var({tagHue(chip.text)})"
															style:border-color="color-mix(in srgb, var({tagHue(chip.text)}) 45%,
															transparent)"
															href={chipHref(chip)}
															onclick={(e) => {
																e.preventDefault();
																if (chip.filter) navigate({ [chip.filter.key]: chip.filter.value });
															}}
														>
															{chip.text}
														</a>{/each}{#each d.tags as tagName (tagName)}<span
															class="chip tag"
															data-chip
															style:color="var({tagHue(tagName)})"
															style:border-color="color-mix(in srgb, var({tagHue(tagName)}) 45%,
															transparent)"
														>
															{tagName}
														</span>{/each}
													<span class="chip tag" data-more hidden></span>
												</span>
											</span>
											{#if variant !== 'metadata' && d.match?.snippet}
												<span class="snippet">
													{#if variant === 'note'}<span class="snippet-key">Note ·</span>{/if}
													{#if parts}
														„{parts.before}<SnippetMark>{parts.match}</SnippetMark>{parts.after}“
													{:else}
														„{d.match.snippet}“
													{/if}
												</span>
												<span class="mono match-label">
													{variant === 'content' ? 'Matched in contents' : 'Matched in note'}{d
														.match.pageNo
														? ` · page ${d.match.pageNo}`
														: ''}
												</span>
											{/if}
										</span>
										<span class="expiry">
											{#if expiry?.kind === 'pill'}
												<Pill hue={expiry.hue}>{expiry.text}</Pill>
											{:else if expiry}
												<span class="mono outline-pill">{expiry.text}</span>
											{/if}
										</span>
									</button>
									<!-- Last in the DOM, positioned over the row: the grid stays
							     38px / 1fr / 140px whether or not anything is selectable. -->
									<label class="pick" class:shown={selecting || selection.includes(d.id)}>
										<input
											type="checkbox"
											aria-label="Select {d.name}"
											checked={selection.includes(d.id)}
											onchange={() => toggleSelected(d.id)}
										/>
									</label>
								</div>
							{/each}
						</div>
					{/each}
				</div>
			{/if}
		{/if}
	</div>

	{#if data.selected}
		{@const d = data.selected}
		<aside class="inspector" aria-label="Document details">
			<!-- 1. Header. -->
			<header class="ins-head">
				<div class="ins-title">
					<h2 class="ins-name">{d.name}</h2>
					<p class="mono ins-meta">
						{d.ext}{#if readableSize(d.fileSize)}
							· {readableSize(d.fileSize)}{/if} · added
						{d.addedOn}
					</p>
				</div>
				<div class="ins-overflow">
					<button
						type="button"
						class="icon-btn"
						aria-label="More for {d.name}"
						aria-expanded={overflowOpen}
						onclick={() => (overflowOpen = !overflowOpen)}
					>
						<Icon name="dots" size={16} />
					</button>
					{#if overflowOpen}
						<!-- Pinned order, never contextual: Replace file · Re-extract ·
						     Download · Delete. Re-extract is GREYED for members rather
						     than hidden, so a member and an admin describing this menu
						     describe the same menu. -->
						<div class="menu" role="menu">
							{#if d.hasFile}
								<button
									type="button"
									class="menu-row"
									role="menuitem"
									onclick={() => {
										replacing = true;
										overflowOpen = false;
									}}
								>
									Replace file
								</button>
							{/if}
							<form method="POST" action="?/reExtract" use:enhance>
								<input type="hidden" name="id" value={d.id} />
								<button
									type="submit"
									class="menu-row"
									role="menuitem"
									disabled={!data.isAdmin}
									title={data.isAdmin ? undefined : 'Admins only'}
								>
									Re-extract
								</button>
							</form>
							{#if d.hasFile}
								<a class="menu-row" role="menuitem" href={documentFileHref(d.id)} download>
									Download
								</a>
							{/if}
							{#if confirmingDelete}
								<form method="POST" action="?/deleteDocument" use:enhance>
									<input type="hidden" name="id" value={d.id} />
									<button type="submit" class="menu-row danger" role="menuitem">
										Delete — removes the file and every link to it
									</button>
								</form>
							{:else}
								<button
									type="button"
									class="menu-row danger"
									role="menuitem"
									onclick={() => (confirmingDelete = true)}
								>
									Delete
								</button>
							{/if}
						</div>
					{/if}
				</div>
				<!-- Back closes too (the panel is a URL), but a person looking at a
				     panel expects a way out on the panel itself. -->
				<button
					type="button"
					class="icon-btn"
					aria-label="Close"
					onclick={() => navigate({ doc: null })}
				>
					<Icon name="close" size={16} />
				</button>
			</header>

			<!-- 2. Preview. A tall receipt letterboxes rather than crops — cropping
			     the top of a receipt hides the merchant. -->
			{#if d.hasFile && fileKindForExt(d.ext) === 'download'}
				<!-- A format nothing renders — a spreadsheet, a CSV, an OFX. NOT a
				     link and NOT an iframe: the server sends these as an attachment,
				     so pointing an iframe at one downloaded the file on load, before
				     anybody clicked, and a click on the anchor downloaded it again.
				     Saving it is a deliberate act and lives in the ⋯ menu. -->
				<div class="ins-preview ins-preview-plain">
					<span class="ins-ext mono">{d.ext.toUpperCase()}</span>
					<span class="quiet">
						Nothing can show this kind of file. Download it from the ⋯ menu.
					</span>
				</div>
			{:else if d.hasFile}
				<!-- The preview IS the link: a click opens the same overlay viewer
				     every document link in the app opens. The iframe is inert so the
				     click reaches the anchor rather than the PDF plugin, and the
				     fragment asks the plugin to draw the page without its toolbar. -->
				<a
					class="ins-preview"
					href={documentFileHref(d.id)}
					data-file-ext={d.ext}
					aria-label="Open {d.name}"
				>
					{#if IMAGE_EXT.includes(d.ext.toLowerCase())}
						<img src={documentFileHref(d.id)} alt="" />
					{:else}
						<iframe
							title=""
							tabindex="-1"
							src="{documentFileHref(d.id)}#toolbar=0&navpanes=0&scrollbar=0&view=FitH"
						></iframe>
					{/if}
				</a>
			{:else if !replacing}
				<!-- Metadata-only: the dropzone takes the preview's slot, sized to its
				     content. An empty A4-shaped hole reads as a failed load. -->
				<form
					class="ins-attach"
					method="POST"
					action="?/replaceFile"
					enctype="multipart/form-data"
					use:enhance
				>
					<input type="hidden" name="id" value={d.id} />
					<span class="quiet">No file attached</span>
					<UploadDropzone name="file" accept={DOCUMENT_ACCEPT} idleText="Attach file" />
					<button type="submit" class="btn">Attach</button>
				</form>
			{/if}

			{#if replacing}
				<form
					class="replace"
					method="POST"
					action="?/replaceFile"
					enctype="multipart/form-data"
					use:enhance={() =>
						async ({ update }) => {
							await update();
							replacing = false;
						}}
				>
					<input type="hidden" name="id" value={d.id} />
					<UploadDropzone
						name="file"
						accept={DOCUMENT_ACCEPT}
						idleText="Drop the replacement here, or click to browse"
					/>
					<div class="ins-actions">
						<button type="submit" class="btn btn-primary">Replace</button>
						<button type="button" class="btn" onclick={() => (replacing = false)}>Cancel</button>
					</div>
				</form>
			{/if}

			<!-- 3. Actions. Open file outranks the menu by fill and by width; on a
			     metadata-only document it is ABSENT rather than disabled, and Edit
			     becomes primary. -->
			<!-- The preview above is the way to the file, so the one action here is
			     Edit. Download stays in the menu for a person who wants the bytes. -->
			{#if !editing}
				<div class="ins-primary">
					{#if d.shelfKey === 'inbox'}
						<!-- Unfiled paper opened from the Inbox: the one thing anybody
						     wants here is to file it, and sending them back to Everything
						     to press Review inbox is three navigations to reach a shelf
						     picker that is already two fields down this panel. Same edit
						     form, opened at the question being asked. -->
						<button type="button" class="btn btn-primary ins-edit" onclick={() => (editing = true)}>
							File it
						</button>
						<a class="btn" href="/documents?shelf=inbox">Review inbox →</a>
					{:else}
						<button type="button" class="btn btn-primary ins-edit" onclick={() => (editing = true)}>
							Edit
						</button>
					{/if}
				</div>
			{/if}

			{#if d.pending}
				<p class="quiet state-line">Preparing contents for search…</p>
			{:else if d.extraction && !d.extraction.complete}
				<div class="state-line">
					<p class="quiet">
						Pages 1–<span class="mono">{d.extraction.pagesExtracted}</span> are searchable. This file
						is larger than the automatic extraction limit.
					</p>
					<form method="POST" action="?/continueExtraction" use:enhance>
						<input type="hidden" name="id" value={d.id} />
						<button type="submit" class="link-btn">Continue extracting</button>
					</form>
				</div>
			{:else if d.hasFile && !d.extraction}
				<div class="state-line">
					<p class="quiet">
						Couldn't read searchable text from this file. The document itself is safe and still
						available.
					</p>
					{#if data.isAdmin}
						<form method="POST" action="?/reExtract" use:enhance>
							<input type="hidden" name="id" value={d.id} />
							<button type="submit" class="link-btn">Retry</button>
						</form>
					{/if}
				</div>
			{/if}

			<!-- 4. Full-bleed rule, then 5. the sections. Read and edit share the
			     eyebrow, the rule and the 10px inset, so the panel does not jump
			     when they swap — only the border and the caret appear. -->
			<div class="ins-rule"></div>

			{#if editing}
				<form class="ins-sections" method="POST" action="?/updateDocument" use:enhance>
					<input type="hidden" name="id" value={d.id} />
					<!-- Where Edit was, not at the foot of the form.
					     Editing replaces the Edit button rather than appending a row
					     below fifteen fields: pressing Edit and then having to scroll
					     to the bottom to save is two journeys for one decision, and on
					     a long document the buttons were off the screen entirely. -->
					<div class="ins-actions ins-actions-top">
						<button type="submit" class="btn btn-primary">Save</button>
						<button type="button" class="btn" onclick={() => (editing = false)}>Cancel</button>
					</div>
					<div class="sec">
						<span class="eyebrow">Name</span>
						<input name="name" value={d.name} />
					</div>
					<div class="sec">
						<span class="eyebrow">Shelf</span>
						<!-- Bound, because the shelf decides what the Type picker below
						     offers — the same behaviour the inbox review screen has, so
						     filing from here and filing from there are one thing done in
						     two places rather than two things. -->
						<select
							name="shelf"
							value={editShelf}
							onchange={(e) => {
								editShelf = e.currentTarget.value;
								const first = data.shelves.find((s) => s.key === editShelf)?.types?.[0];
								if (first && mayProposeType(editType, typeProposed)) {
									editType = first;
									typeProposed = true;
								}
							}}
						>
							{#each data.shelves.filter((s) => s.key !== 'all') as s (s.key)}
								<option value={s.key}>{s.label}</option>
							{/each}
						</select>
					</div>
					<div class="sec">
						<span class="eyebrow">Type</span>
						<!-- Bound rather than set once: the Identity fields below appear
						     the moment the type says they apply, so somebody filing a
						     passport does not save, reopen and edit again to reach them. -->
						<select
							name="type"
							value={editType}
							onchange={(e) => {
								if (e.currentTarget.value === ALL_TYPES) {
									allTypes = true;
									e.currentTarget.value = editType;
									return;
								}
								editType = e.currentTarget.value;
								// Chosen, so no shelf may overwrite it from here on.
								typeProposed = false;
							}}
						>
							{#each editTypeOptions as [code, label] (code)}
								<option value={code}>{label}</option>
							{/each}
							{#if !allTypes && editTypeOptions.length < Object.keys(labels).length}
								<option value={ALL_TYPES}>Show all types…</option>
							{/if}
						</select>
					</div>
					{#if editType === 'id_document'}
						<div class="sec">
							<span class="eyebrow">Identity</span>
							<!-- Keyed on the document so the extra-number rows belong to the one
							     on screen, not to whichever was open before. -->
							{#key d.id}
								<IdentityFields {identity} numbers={data.selected?.identityNumbers ?? []} />
							{/key}
						</div>
					{/if}
					<div class="sec">
						<span class="eyebrow">About</span>
						<!-- Chips, grouped by what kind of thing they are. A chip is as wide
						     as its name, so a street address and a first name share one flow
						     without a grid forcing them to the same width. -->
						<div class="about">
							{#each aboutGroups as group (group.label)}
								<div class="about-group">
									<span class="mono about-kind">{group.label}</span>
									<div class="chips">
										{#each group.items as target (target.id)}
											{#if group.pickable}
												<label class="pick-chip">
													<input
														type="checkbox"
														name="linkIds"
														value={target.id}
														checked={d.links.some((l) => l.id === target.id)}
													/>
													<span>{target.name}</span>
												</label>
											{:else}
												<!-- Filed from its own screen, where the row was already in
												     front of the person. Shown as a fact with a way out, not
												     as one option among every transaction in the household.
												     The hidden input is what makes Save keep it. -->
												<span class="link-chip">
													<input type="hidden" name="linkIds" value={target.id} />
													<span>{target.name}</span>
													{#if target.meta}<span class="quiet chip-meta">{target.meta}</span>{/if}
													<button
														type="button"
														class="chip-x"
														aria-label="Unlink {target.name}"
														onclick={() => (unlinked = [...unlinked, target.id])}
													>
														<Icon name="close" size={12} />
													</button>
												</span>
											{/if}
										{/each}
									</div>
								</div>
							{/each}
						</div>
					</div>
					{#if data.selectedLanes.length > 0}
						<!-- Which lane on the card this document sits in. Only on a
						     dossier shelf, and only once the document names a card:
						     a lane belongs to one card, and paper not on that card
						     cannot be in its lane. History is a real answer, not an
						     absence — most of what a card holds has no rhythm. -->
						<label class="sec">
							<span class="eyebrow">Lane</span>
							<select name="laneId" value={data.selected?.laneId ?? ''}>
								<option value="">History</option>
								{#each data.selectedLanes as lane (lane.id)}
									<option value={lane.id}>
										{lane.label} · {lane.cadence === 'yearly' && lane.every > 1
											? `every ${lane.every} years`
											: lane.cadence}
									</option>
								{/each}
							</select>
						</label>
					{/if}
					<div class="sec">
						<span class="eyebrow">Expiry</span>
						<div class="expiry-grid">
							<select name="expiryVerb" value={d.expiryVerb}>
								{#each EXPIRY_VERBS as verb (verb)}<option value={verb}>
										{verb} — {EXPIRY_VERB_MEANINGS[verb]}
									</option>{/each}
							</select>
							<!-- Native date input, never a text mask: 12/01/2027 is a
							     DD/MM-vs-MM/DD bug waiting to happen in a Czech household. -->
							<input type="date" name="expiresOn" value={d.expiresOn ?? ''} />
						</div>
					</div>
					<label class="sec">
						<span class="eyebrow">Country</span>
						<!-- Which country's paper this is, where that is a fact about the
						     document. The same picker an identity document's country uses:
						     codes, with names from Intl, so nothing here is a list anybody
						     has to maintain. -->
						<select name="country" value={d.country ?? ''}>
							<option value="">—</option>
							{#each countryOptions() as c (c.code)}
								<option value={c.code}>{c.name}</option>
							{/each}
						</select>
					</label>
					<!-- Which months this document covers. EVERY type, not only a bank
					     statement: a yearly lane and a tax year card can place only a
					     dated document, and a tax return filed by hand had nowhere at
					     all to say which year it was for. An empty second date already
					     means "the single month of the first" in the schema, so no list
					     of types that may have a period needs to exist, and none gets
					     invented. An accepted import and the salary tracker fill both
					     from the file, so for a statement or a payslip these are almost
					     always already answered. -->
					<div class="sec">
						<span class="eyebrow">Covers</span>
						<div class="expiry-grid">
							<input
								type="date"
								name="periodOn"
								value={d.periodOn ?? ''}
								aria-label="First day covered"
							/>
							<input
								type="date"
								name="periodEndOn"
								value={d.periodEndOn ?? ''}
								aria-label="Last day covered"
							/>
						</div>
					</div>
					<div class="sec">
						<span class="eyebrow">Tags</span>
						<TagField tags={[...d.tags]} known={data.knownTags} />
					</div>
					<div class="sec last">
						<span class="eyebrow">Note</span>
						<textarea name="note">{d.note ?? ''}</textarea>
					</div>
				</form>
			{:else}
				<div class="ins-sections">
					<div class="sec">
						<span class="eyebrow">Filed in</span><span class="val">{d.shelfLabel}</span>
					</div>
					<div class="sec">
						<span class="eyebrow">Type</span><span class="val">{typeLabel(d.type, labels)}</span>
					</div>
					{#if d.type === 'id_document'}
						<!-- Masked until asked for, and the same button whether it is the
						     document's own number or one of the extra ones beside it. The
						     inspector is the only place a number appears at all, and it is
						     read across a room as often as it is read by the person who
						     opened it — so one reveal, one mask, written once. -->
						{#snippet maskedNumber(value: string)}
							<button
								type="button"
								class="id-number mono"
								aria-label={numberShown ? 'Hide document number' : 'Show document number'}
								onclick={() => (numberShown = !numberShown)}
							>
								{numberShown ? value : '•'.repeat(value.length)}
							</button>
						{/snippet}
						<div class="sec">
							<span class="eyebrow">Identity</span>
							<span class="val id-read">
								<span class="id-line">
									{#if identity?.country}
										<span class="id-flag">{flagEmoji(identity.country)}</span>
										<span>{countryName(identity.country)}</span>
										<span class="quiet">·</span>
									{/if}
									<!-- The type already says "Identity document" two rows up, so
									     a kind of `other` adds nothing here and is left out. -->
									<span>{identityKindLabel(identity?.kind) ?? typeLabel(d.type, labels)}</span>
								</span>
								{#if identity?.number}
									{@render maskedNumber(identity.number)}
								{/if}
								{#each data.selected?.identityNumbers ?? [] as extra (extra.label + extra.value)}
									<span class="id-line">
										<span class="quiet id-sub">{extra.label}</span>
										{@render maskedNumber(extra.value)}
									</span>
								{/each}
								{#if identity?.issuedOn}
									<span class="quiet id-sub">
										Issued <span class="mono">{readableDate(identity.issuedOn)}</span>
										{#if identity.issuer}· {identity.issuer}{/if}
									</span>
								{:else if identity?.issuer}
									<span class="quiet id-sub">{identity.issuer}</span>
								{/if}
							</span>
						</div>
					{/if}
					<div class="sec">
						<span class="eyebrow">About</span>
						<span class="val">{d.entities.length ? d.entities.join(', ') : '—'}</span>
					</div>
					<div class="sec">
						<span class="eyebrow">Expiry</span>
						<span class="val mono">{d.expiresOn ? `${d.expiryVerb} ${d.expiresOn}` : '—'}</span>
					</div>
					<div class="sec">
						<span class="eyebrow">Tags</span>
						<span class="val">{d.tags.length ? d.tags.join(', ') : '—'}</span>
					</div>
					<div class="sec last">
						<span class="eyebrow">Note</span>
						<span class="val">{d.note ?? '—'}</span>
					</div>
				</div>
				{#if data.isAdmin && d.extraction}
					<details class="tech">
						<summary class="quiet">Technical details</summary>
						<p class="quiet mono">
							{d.extraction.engine} · {d.extraction.languages}
							{#if d.extraction.meanConfidence !== null}
								· confidence {Math.round(d.extraction.meanConfidence)}
							{/if}
						</p>
					</details>
				{/if}
			{/if}
		</aside>
	{/if}
</section>

<style>
	.error {
		border: 1px solid var(--red);
		background: var(--red-tint);
		color: var(--red);
		border-radius: var(--radius-xl);
		padding: var(--space-4) var(--space-7);
		font-size: var(--text-md);
	}
	/* Something was left as it was, on purpose. Amber is work, not an error —
	   the same distinction the Inbox count draws. */
	.error.notice {
		border-color: var(--yellow);
		background: var(--yellow-tint);
		color: var(--yellow);
	}
	.ack {
		display: flex;
		align-items: center;
		gap: var(--space-5);
	}
	/* Beside the title, not under it: how much is on this shelf is part of
	   naming the shelf. */
	.screen-count {
		font-size: var(--text-md);
		color: var(--fg3);
	}
	.search {
		position: relative;
		flex: 1 1 280px;
		max-width: 420px;
	}
	.search-icon {
		position: absolute;
		left: 11px;
		top: 50%;
		transform: translateY(-50%);
		color: var(--fg3);
		pointer-events: none;
	}
	.search input {
		width: 100%;
		height: var(--control-h);
		border: 1px solid var(--bd2);
		border-radius: var(--radius-md);
		background: var(--card);
		color: var(--fg1);
		padding: 0 12px 0 34px;
		font-size: var(--text-md);
	}
	.bulk input,
	.sec input,
	.sec textarea {
		height: var(--control-h);
		border: 1px solid var(--bd2);
		border-radius: var(--radius-md);
		background: var(--card);
		color: var(--fg1);
		padding: 0 var(--space-5);
		font-size: var(--text-md);
	}
	/* Selects take the shared skin from app.css; only the height is this
	   screen's, so the row of filters sits level. */
	.sort,
	.bulk select,
	.sec select {
		height: var(--control-h);
	}
	.sec textarea {
		height: auto;
		min-height: 72px;
		resize: vertical;
		padding: var(--space-4) var(--space-5);
		font-family: inherit;
	}
	.select-toggle {
		margin-left: auto;
	}
	.select-toggle.active {
		background: var(--card3);
		border-color: var(--bd2);
		color: var(--fg1);
	}
	.capture {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		border: 1px solid var(--bd);
		border-radius: var(--radius-card);
		background: var(--surface);
		padding: var(--space-7);
	}
	/* The inspector's own About block, in the capture card. No rule under it:
	   `.sec:last-of-type` cannot see it as last, because the foot below is a
	   div too. */
	.capture-about {
		border-bottom: 0;
		padding-bottom: 0;
	}
	/* A household with two hundred contacts must not push the list off the
	   screen to offer them. The chips scroll inside the card instead. */
	.capture-about .about {
		max-height: 224px;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.capture-foot {
		display: flex;
		align-items: center;
		gap: var(--space-5);
	}
	.capture-foot .quiet {
		margin-right: auto;
	}
	.layout {
		display: grid;
		grid-template-columns: 218px minmax(0, 1fr);
		gap: 28px;
		align-items: start;
	}
	.layout.with-inspector {
		grid-template-columns: 218px minmax(0, 1fr) 460px;
	}
	.area {
		display: flex;
		flex-direction: column;
		gap: var(--space-7);
		min-width: 0;
	}
	.archive-line {
		display: flex;
		align-items: center;
		gap: var(--space-5);
	}
	/* Group, Sort and Select, above the filters they belong with. */
	.list-controls {
		display: flex;
		align-items: center;
		gap: var(--space-5);
		flex-wrap: wrap;
	}
	.filters {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-4);
	}
	.filter {
		height: var(--control-h);
		max-width: 240px;
	}
	/* A row of two, above the cards. The button treatment is the app's; `active`
	   is the only state this adds. */
	.tabs {
		display: flex;
		margin-bottom: var(--space-6);
	}

	.tag-filter {
		flex: 1 1 260px;
		max-width: 520px;
	}
	.bulk {
		display: flex;
		align-items: center;
		gap: var(--space-5);
		flex-wrap: wrap;
		border: 1px solid var(--bd);
		border-radius: var(--radius-card);
		background: var(--surface);
		padding: var(--space-5) var(--space-7);
	}
	.matrix {
		border: 1px solid var(--bd);
		border-radius: var(--radius-card);
		background: var(--surface);
		overflow: hidden;
	}
	.mhead,
	.group-head {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 90px 130px 130px;
		align-items: center;
		gap: var(--space-5);
		padding: var(--space-5) var(--space-6);
	}
	.mhead {
		background: var(--card2);
		border-bottom: 1px solid var(--bd2);
	}
	.h-cell {
		font-size: var(--text-xs);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--fg3);
		min-width: 0;
	}
	.right {
		justify-content: flex-end;
		text-align: right;
		align-items: flex-end;
	}
	.group {
		border-bottom: 1px solid var(--bd);
	}
	.group:last-child {
		border-bottom: 0;
	}
	.group-head {
		width: 100%;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		text-align: left;
		cursor: pointer;
		/* The Tax table's open mark: a bar in the row's own edge. */
		box-shadow: inset 3px 0 0 transparent;
	}
	.group-head:hover {
		background: var(--card2);
	}
	.group-head.open {
		box-shadow: inset 3px 0 0 var(--teal);
		border-bottom: 1px solid var(--bd);
	}
	.group-label {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		font-size: var(--text-lg);
		color: var(--fg1);
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.chevron {
		display: inline-flex;
		color: var(--fg3);
		flex: none;
		transition: transform var(--dur) var(--ease);
	}
	.chevron.open {
		color: var(--teal);
		transform: rotate(90deg);
	}
	.cell {
		display: flex;
		flex-direction: column;
		gap: 1px;
		min-width: 0;
	}
	.c-main {
		font-size: var(--text-md);
		color: var(--fg1);
	}
	.c-sub {
		font-size: var(--text-xs);
		color: var(--fg3);
	}
	.absent {
		color: var(--bd2);
	}
	.row {
		position: relative;
		border-bottom: 1px solid var(--bd);
		padding-left: var(--space-6);
	}
	.group .row:last-child {
		border-bottom: 0;
	}
	.row:hover,
	.row.selected,
	.row.picked {
		background: var(--card2);
	}
	/* Over the row rather than in it, so the grid is the same three columns
	   whether or not anything is selectable. */
	.pick {
		position: absolute;
		left: -22px;
		top: 12px;
		opacity: 0;
		pointer-events: none;
	}
	.pick.shown {
		opacity: 1;
		pointer-events: auto;
	}
	.row-main {
		width: 100%;
		display: grid;
		grid-template-columns: 38px minmax(0, 1fr) 140px;
		align-items: center;
		gap: var(--space-5);
		padding: var(--space-4) var(--space-4);
		border: 0;
		background: transparent;
		color: inherit;
		text-align: left;
		cursor: pointer;
		min-width: 0;
	}
	.ext {
		font-size: var(--text-2xs);
		font-weight: 600;
		letter-spacing: 0.04em;
		color: var(--fg3);
		border: 1px solid var(--bd);
		border-radius: var(--radius-xs);
		padding: var(--space-1) 0;
		text-align: center;
	}
	/* A two-line row centred against a one-line badge reads as a misalignment
	   rather than as more information, so a snippet row aligns to the top. */
	.row.tall .row-main {
		align-items: start;
	}
	.row.tall .ext,
	.row.tall .expiry {
		margin-top: var(--space-1);
	}
	.names {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		min-width: 0;
	}
	.row-name {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		font-size: var(--text-md);
		color: var(--fg1);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.chip {
		flex: none;
		font-size: var(--text-2xs);
		color: var(--fg3);
		border: 1px solid var(--bd);
		border-radius: var(--radius-xl);
		padding: 0 var(--space-3);
	}
	.sub {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		font-size: var(--text-sm);
		color: var(--fg3);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.sub-text {
		flex: none;
		max-width: 60%;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.row-tags {
		flex: 1 1 0;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: var(--space-2);
		overflow: hidden;
		margin-left: var(--space-2);
	}
	/* A derived fact wears the same colour a tag with that text would — "Alphabet"
	   is one hue wherever it appears, so a column can be scanned by colour. It
	   is a link, and the underline stays off: the chip shape already says
	   "press me". */
	.row-tags .chip.fact {
		text-decoration: none;
	}
	.row-tags .chip.fact:hover {
		filter: brightness(1.25);
	}
	.row-tags .chip {
		flex: none;
	}
	.snippet {
		font-size: var(--text-sm);
		color: var(--fg2);
		border-left: 1px solid var(--bd2);
		padding-left: var(--space-5);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.snippet-key {
		color: var(--fg3);
	}
	.match-label {
		font-size: var(--text-2xs);
		color: var(--fg3);
		padding-left: var(--space-5);
	}
	.expiry {
		display: flex;
		justify-content: flex-end;
	}
	/* The same shape as `Pill`, without the fill: a date nobody has to act on.
	   Matches Pill's own geometry so the column lines up. */
	.outline-pill {
		display: inline-block;
		border: 1px solid var(--bd2);
		border-radius: var(--radius-xl);
		padding: var(--space-1) var(--space-5);
		font-size: var(--text-xs);
		line-height: 1.2;
		color: var(--fg3);
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.loading {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}
	.skeleton {
		height: 34px;
		border-radius: var(--radius-md);
		background: var(--card2);
	}
	.honesty {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		min-height: 160px;
		border: 1px solid var(--bd);
		border-radius: var(--radius-card);
		background: var(--surface);
		padding: var(--space-7);
	}
	.h-key {
		font-size: var(--text-2xs);
		color: var(--fg3);
		letter-spacing: 0.1em;
	}
	.h-head {
		margin: 0;
		font-size: var(--text-md);
		color: var(--fg1);
	}
	.h-body {
		margin: 0;
		font-size: var(--text-md);
		color: var(--fg2);
	}
	.h-act {
		margin-top: auto;
		align-self: flex-start;
	}
	.fresh {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		align-items: flex-start;
	}
	.fresh :global(.dropzone),
	.fresh :global(label) {
		width: 100%;
	}
	.empty {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		align-items: flex-start;
		padding: var(--space-8) 0;
	}
	.empty-title {
		font-size: var(--text-md);
		color: var(--fg1);
		margin: 0;
	}
	.quiet {
		margin: 0;
	}
	.inspector {
		position: sticky;
		top: 14px;
		display: flex;
		flex-direction: column;
		gap: var(--space-6);
		border: 1px solid var(--bd);
		border-radius: var(--radius-card);
		background: var(--surface);
		/* Bounded by the viewport, not the list beside it, so the page never has
		   to scroll; dvh so retreating mobile chrome doesn't push the last section
		   below the fold. */
		max-height: calc(100dvh - 28px);
		min-height: 0;
		overflow-y: auto;
		/* Without this, reaching the end of the panel handed the wheel to the
		   list behind it. `contain` stops scroll chaining at this panel's edge. */
		overscroll-behavior: contain;
	}
	.state-line {
		margin: 0 var(--space-8);
	}
	.ins-head {
		display: flex;
		align-items: flex-start;
		gap: var(--space-5);
		padding: var(--space-8) var(--space-8) var(--space-6);
	}
	.ins-title {
		flex: 1;
		min-width: 0;
	}
	.ins-name {
		margin: 0;
		font-size: var(--text-lg);
		font-weight: 600;
		letter-spacing: -0.01em;
		color: var(--fg1);
		text-wrap: pretty;
	}
	.ins-meta {
		margin: var(--space-3) 0 0;
		font-size: var(--text-sm);
		color: var(--fg3);
	}
	.ins-overflow {
		position: relative;
		flex: none;
	}
	.menu {
		position: absolute;
		right: 0;
		top: 40px;
		z-index: 5;
		width: 300px;
		display: flex;
		flex-direction: column;
		border: 1px solid var(--bd2);
		border-radius: var(--radius-lg);
		background: var(--bg2);
		overflow: hidden;
	}
	.menu-row {
		display: block;
		width: 100%;
		height: 36px;
		line-height: 36px;
		border: 0;
		background: transparent;
		color: var(--fg1);
		font-size: var(--text-md);
		text-align: left;
		text-decoration: none;
		padding: 0 var(--space-6);
		cursor: pointer;
	}
	.menu-row:hover {
		background: var(--card2);
	}
	.menu-row:disabled {
		color: var(--fg3);
		cursor: not-allowed;
	}
	.menu-row.danger {
		color: var(--red);
		height: auto;
		line-height: 1.4;
		padding: var(--space-5) var(--space-6);
	}
	/* The stand-in for a file nothing can draw. Same frame as a real preview so
	   the panel does not change shape, but stacked and quiet: there is nothing
	   to look at, only something to say. */
	.ins-preview-plain {
		flex-direction: column;
		gap: var(--space-2);
		padding: var(--space-6);
		text-align: center;
	}

	.ins-ext {
		font-size: var(--text-lg);
		color: var(--fg2);
	}

	.ins-preview {
		margin: 0 var(--space-8);
		/* Never shrunk to make room below it — a flex item is shrinkable by
		   default, so on a short screen the preview would collapse to a sliver
		   instead of the sections scrolling. */
		flex: none;
		max-height: 260px;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--bd);
		border-radius: var(--radius-md);
		background: var(--card2);
		overflow: hidden;
	}
	.ins-preview img,
	.ins-preview iframe {
		max-width: 100%;
		max-height: 260px;
		width: 100%;
		height: 260px;
		border: 0;
		/* A tall receipt letterboxes rather than crops — cropping the top of a
		   receipt hides the merchant. */
		object-fit: contain;
		pointer-events: none;
	}
	.ins-preview:hover {
		border-color: var(--bd2);
	}
	.ins-attach,
	.replace {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		margin: 0 var(--space-8);
	}
	.ins-primary {
		display: flex;
		gap: var(--space-5);
		margin: 0 var(--space-8);
	}
	/* Named for what it is, not `.open` — that class is the list's open-group
	   modifier, and a bare `.open { flex: 1 }` stretched the group header too. */
	.ins-edit {
		flex: 1;
	}
	.ins-rule {
		height: 1px;
		background: var(--bd);
	}
	.ins-sections {
		display: flex;
		flex-direction: column;
		padding: var(--space-6) var(--space-8) var(--space-8);
	}
	.sec {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		padding: var(--space-5) 0;
		border-bottom: 1px solid var(--bd);
	}
	.sec.last,
	.sec:last-of-type {
		border-bottom: 0;
	}
	/* Read values carry the input's own inset and height, so swapping to edit
	   moves nothing above the note. */
	.val {
		min-height: var(--control-h);
		display: flex;
		align-items: center;
		padding: 0 var(--space-5);
		font-size: var(--text-md);
		color: var(--fg1);
	}
	.expiry-grid {
		display: grid;
		grid-template-columns: 108px minmax(0, 1fr);
		gap: var(--space-4);
	}
	/* Five fields in two columns, the issuer across both: a kind, a country and
	   a date are all short, and an issuing authority is a sentence. */
	.id-read {
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: var(--space-1);
		padding-top: var(--space-4);
		padding-bottom: var(--space-4);
	}
	.id-line {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: var(--space-3);
	}
	.id-flag {
		font-size: var(--text-xl);
		line-height: 1;
	}
	/* A button because it does something, styled as the value it hides: the
	   dots are the number's own length, so revealing it moves nothing. */
	.id-number {
		min-height: auto;
		padding: 0;
		border: 0;
		background: none;
		color: var(--fg2);
		font-size: var(--text-md);
		letter-spacing: 0.04em;
		cursor: pointer;
	}
	.id-number:hover {
		color: var(--fg1);
	}
	.id-sub {
		font-size: var(--text-xs);
	}
	.ins-actions {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-5);
		padding-top: var(--space-5);
	}
	/* Sits at the TOP, in the Edit button's place, occupying its footprint:
	   full width, split in two. No margin — the form's padding already
	   matches `.ins-primary`'s. */
	.ins-actions-top {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-5);
		padding-top: 0;
		padding-bottom: var(--space-5);
	}
	.ins-actions-top .btn {
		width: 100%;
	}
	.about {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}
	.about-group {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}
	.about-kind {
		font-size: var(--text-2xs);
		color: var(--fg3);
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	/* A link that is already there — reads as a CHECKED `.pick-chip` (the
	   shared mark in app.css), but the way off it is ✕, not a tick. */
	.link-chip {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
		height: 28px;
		padding: 0 var(--space-6);
		border: 1px solid var(--bd2);
		border-radius: var(--radius-chip);
		background: var(--card3);
		color: var(--fg1);
		font-size: var(--text-sm);
		cursor: default;
		white-space: nowrap;
	}
	.chip-meta {
		font-size: var(--text-2xs);
	}
	.replace {
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}
	.danger,
	.cancel {
		border-color: var(--red);
		color: var(--red);
	}
	.tech {
		margin: 0 var(--space-8) var(--space-8);
	}
	.tech summary {
		cursor: pointer;
	}
	.state-line {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		align-items: flex-start;
	}

	@media (max-width: 1200px) {
		.layout,
		.layout.with-inspector {
			grid-template-columns: 218px minmax(0, 1fr);
		}
		.layout.with-inspector .inspector {
			grid-column: 1 / -1;
		}
		.row-main {
			grid-template-columns: 32px minmax(0, 1fr) 128px;
			gap: var(--space-4);
		}
	}
	@media (max-width: 860px) {
		.layout,
		.layout.with-inspector {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 640px) {
		.row-main {
			grid-template-columns: 32px minmax(0, 1fr);
			row-gap: var(--space-3);
		}
		.row-name {
			white-space: normal;
			text-wrap: pretty;
		}
		.expiry {
			grid-column: 2;
			justify-content: flex-start;
		}
	}
</style>
