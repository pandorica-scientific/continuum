<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import { enhance } from '$app/forms';
	import ScreenHeader from '#lib/components/ScreenHeader.svelte';
	import SummaryBand from '#lib/components/SummaryBand.svelte';
	import ControlRow from '#lib/components/ControlRow.svelte';
	import Pill from '#lib/components/Pill.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import Field from '#lib/components/Field.svelte';
	import ActionError from '#lib/components/ActionError.svelte';
	import UploadDropzone from '#lib/components/UploadDropzone.svelte';
	import DocumentsCard from '#lib/components/DocumentsCard.svelte';
	import PersonSwitch from '#lib/health/PersonSwitch.svelte';
	import ImageViewer from '#lib/health/ImageViewer.svelte';
	import type { Tile } from '#lib/components/tiles.ts';
	import { submitAction } from '#lib/actions/result.ts';
	import { MODALITY } from '#lib/health/view.ts';

	let { data } = $props();

	type Study = (typeof data.studies)[number];
	let editing = $state<Study | 'new' | null>(null);
	let viewing = $state<{ study: Study; at: number } | null>(null);
	let message = $state<string | null>(null);

	const pictures = $derived(data.studies.reduce((sum, s) => sum + s.images.length, 0));
	const tiles = $derived<Tile[]>([
		{ label: 'Studies', value: String(data.studies.length), wash: 'indigo' },
		{ label: 'Pictures', value: String(pictures) },
		{
			label: 'Latest',
			value: data.studies.find((s) => s.takenOn)?.takenOn ?? '—',
			note: data.studies.find((s) => s.takenOn)?.title
		}
	]);

	function uploader(study: Study) {
		return async (files: FileList | File[]) => {
			const body = new FormData();
			body.set('personId', data.healthPerson.id);
			body.set('studyId', study.id);
			for (const file of files) body.append('images', file);
			return submitAction('?/addImages', body);
		};
	}
</script>

<ScreenHeader
	title="Imaging"
	caption="X-rays, scans and photographs, kept as the clinic gave them and viewable here."
>
	{#snippet actions()}
		<button class="btn btn-primary" type="button" onclick={() => (editing = 'new')}>
			<Icon name="plus" size={16} /> Add a study
		</button>
	{/snippet}
</ScreenHeader>

<SummaryBand {tiles} />

<ControlRow>
	{#snippet left()}
		<PersonSwitch people={data.healthPeople} current={data.healthPerson.id} />
	{/snippet}
</ControlRow>

{#if data.studies.length === 0}
	<p class="empty">
		No imaging yet. Add a study — “Chest X-ray, March 2025” — then drop its pictures into it. JPEG,
		PNG, TIFF and BMP are all kept as they are; a clinic's DICOM disc usually has an “export as
		images” option.
	</p>
{/if}

<div class="list">
	{#each data.studies as s (s.id)}
		<article class="card study">
			<header>
				<button class="title" type="button" onclick={() => (editing = s)}>
					<span class="name">{s.title}</span>
					<span class="quiet">
						{MODALITY[s.modality]}{s.bodyPart ? ` · ${s.bodyPart}` : ''}
					</span>
				</button>
				{#if s.conditionName}
					<a class="condition" href="/health/conditions/{s.conditionId}">
						<Pill hue="teal">{s.conditionName}</Pill>
					</a>
				{/if}
				<span class="mono quiet">{s.takenOn ?? 'no date'}</span>
			</header>

			{#if s.images.length}
				<div class="thumbs">
					{#each s.images as image, i (image.id)}
						<figure>
							<button
								type="button"
								class="thumb"
								onclick={() => (viewing = { study: s, at: i })}
								aria-label="View {image.caption || image.originalName}"
							>
								<img src="/files/{image.viewName}" alt="" loading="lazy" />
							</button>
							<figcaption>
								<form method="POST" action="?/caption" use:enhance>
									<input type="hidden" name="personId" value={data.healthPerson.id} />
									<input type="hidden" name="imageId" value={image.id} />
									<input
										class="caption"
										name="caption"
										value={image.caption}
										placeholder={image.originalName}
										aria-label="Caption"
										onchange={(e) => e.currentTarget.form?.requestSubmit()}
									/>
								</form>
								<form
									method="POST"
									action="?/removeImage"
									use:enhance={({ cancel }) => {
										if (!confirm('Delete this picture?')) cancel();
									}}
								>
									<input type="hidden" name="personId" value={data.healthPerson.id} />
									<input type="hidden" name="imageId" value={image.id} />
									<button class="icon-btn sm" type="submit" aria-label="Delete picture">
										<Icon name="close" size={14} />
									</button>
								</form>
							</figcaption>
						</figure>
					{/each}
				</div>
			{/if}

			<UploadDropzone
				accept=".jpg,.jpeg,.png,.webp,.gif,.tif,.tiff,.bmp"
				multiple
				idleText={s.images.length ? 'Add more pictures' : 'Drop the pictures of this study here'}
				busyText="Adding…"
				description="JPEG, PNG, WebP, TIFF or BMP. The original is kept untouched; a TIFF or BMP also gets a PNG copy for the screen."
				onfiles={uploader(s)}
			/>

			{#if s.findings}<p class="findings">{s.findings}</p>{/if}
			{#if s.visitLabel}<p class="quiet">From the visit on {s.visitLabel}.</p>{/if}

			<DocumentsCard
				bare
				documents={s.paper.documents}
				target={{ id: s.id, kind: 'imaging_study', label: s.title }}
				emptyText="The radiologist's report belongs here."
				addHref={s.paper.addHref}
				attach={{ action: 'attachDocument', candidates: s.paper.candidates }}
				detachAction="detachDocument"
			/>
		</article>
	{/each}
</div>

{#if viewing}
	<ImageViewer
		images={viewing.study.images}
		start={viewing.at}
		title="{viewing.study.title}{viewing.study.takenOn ? ` · ${viewing.study.takenOn}` : ''}"
		onclose={() => (viewing = null)}
	/>
{/if}

{#if editing}
	{@const s = editing === 'new' ? null : editing}
	<Modal title={s ? s.title : 'An imaging study'} onclose={() => (editing = null)}>
		<form
			class="dialog"
			method="POST"
			action="?/saveStudy"
			use:enhance={() =>
				async ({ update, result }) => {
					await update({ reset: false });
					if (result.type === 'success') {
						editing = null;
						message = null;
					} else if (result.type === 'failure') {
						message = String(result.data?.message ?? 'Not saved.');
					}
				}}
		>
			<ActionError {message} />
			<input type="hidden" name="personId" value={data.healthPerson.id} />
			{#if s}<input type="hidden" name="id" value={s.id} />{/if}
			<Field label="Title">
				<input name="title" value={s?.title ?? ''} placeholder="Chest X-ray" required />
			</Field>
			<div class="grid3">
				<Field label="Kind">
					<select name="modality" value={s?.modality ?? 'xray'}>
						{#each Object.entries(MODALITY) as [value, label] (value)}
							<option {value}>{label}</option>
						{/each}
					</select>
				</Field>
				<Field label="Body part">
					<input name="bodyPart" value={s?.bodyPart ?? ''} placeholder="Left wrist" />
				</Field>
				<Field label="Taken">
					<input type="date" name="takenOn" value={s?.takenOn ?? data.today} />
				</Field>
			</div>
			<div class="grid3">
				<Field label="At the visit">
					<select name="visitId" value={s?.visitId ?? ''}>
						<option value="">—</option>
						{#each data.visits as v (v.id)}<option value={v.id}>{v.label}</option>{/each}
					</select>
				</Field>
				<Field label="About">
					<select name="conditionId" value={s?.conditionId ?? ''}>
						<option value="">—</option>
						{#each data.conditions as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
					</select>
				</Field>
			</div>
			<Field label="Findings">
				<textarea name="findings" rows="4" placeholder="As the radiologist wrote it"
					>{s?.findings ?? ''}</textarea
				>
			</Field>
			<div class="actions">
				{#if s}
					<button
						class="btn btn-danger"
						type="submit"
						formaction="?/removeStudy"
						onclick={(e) => {
							if (!confirm(`Delete ${s.title} and its ${s.images.length} pictures?`)) {
								e.preventDefault();
							}
						}}
					>
						Delete
					</button>
				{/if}
				<span class="spacer"></span>
				<button class="btn" type="button" onclick={() => (editing = null)}>Cancel</button>
				<button class="btn btn-primary" type="submit">Save</button>
			</div>
		</form>
	</Modal>
{/if}

<style>
	.condition {
		text-decoration: none;
	}
	.list {
		display: grid;
		gap: var(--space-6);
		margin-top: var(--space-8);
	}
	.study {
		display: grid;
		gap: var(--space-5);
	}
	header {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-4) var(--space-6);
	}
	.title {
		flex: 1 1 220px;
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
	.title:hover .name {
		color: var(--blue);
	}
	.name {
		font-size: var(--text-lg);
		font-weight: 600;
	}
	.thumbs {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: var(--space-5);
	}
	figure {
		margin: 0;
		display: grid;
		gap: var(--space-3);
	}
	.thumb {
		display: block;
		padding: 0;
		border: 1px solid var(--bd);
		border-radius: var(--radius-tile);
		overflow: hidden;
		aspect-ratio: 1;
		background: var(--viewer-scrim);
		cursor: zoom-in;
		min-height: auto;
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	figcaption {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
	figcaption form:first-child {
		flex: 1;
		min-width: 0;
	}
	.caption {
		width: 100%;
		min-height: var(--control-h-sm);
		padding: var(--space-2) var(--space-4);
		font-size: var(--text-sm);
	}
	.findings {
		margin: 0;
		font-size: var(--text-md);
		color: var(--fg2);
		white-space: pre-line;
	}
	.quiet {
		color: var(--fg3);
		font-size: var(--text-sm);
		margin: 0;
	}
	.empty {
		margin: var(--space-8) 0 0;
		color: var(--fg3);
		font-size: var(--text-md);
		max-width: 70ch;
	}
	.dialog {
		display: grid;
		gap: var(--space-6);
		min-width: min(560px, 80vw);
	}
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
