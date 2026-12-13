// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Imaging: X-rays, scans and photographs a clinic handed over, as pictures.
 *
 * A study is one sitting — "chest X-ray, 12 March" — and holds the pictures
 * taken in it. The pictures are ordinary image files (JPEG, PNG, TIFF, BMP):
 * a clinic's portal exports those, and a phone photograph of a light box is
 * one. DICOM is not read; a study exported as DICOM is exported again as
 * images, which every viewer the clinic hands over can do.
 *
 * A browser draws JPEG, PNG, WebP and GIF itself. TIFF and BMP it does not,
 * so for those the original is kept untouched and a PNG is stored beside it
 * for the screen — the original is what a doctor is sent, the preview is
 * what a person looks at.
 */
import { ownLink } from './records';
import { and, asc, desc, eq, inArray, notInArray, sql } from 'drizzle-orm';
import { uuidv7 } from 'uuidv7';
import { extname } from 'node:path';
import { db, type Queryable } from '#lib/server/db/index.ts';
import {
	healthCondition,
	healthVisit,
	imagingImage,
	imagingStudy
} from '#lib/server/db/schema/index.ts';
import { removeUpload, saveUploadBytes } from '#lib/server/system/files.ts';
import type { EnumValue } from '#lib/enums.ts';

/** What the screen may draw as is. Everything else gets a PNG preview. */
const BROWSER_DRAWS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
/** What may go into a study at all. */
export const IMAGING_EXTENSIONS = [
	'.png',
	'.jpg',
	'.jpeg',
	'.webp',
	'.gif',
	'.tif',
	'.tiff',
	'.bmp'
];
/** A preview no longer than this on its long edge: plenty to read a film by, far short of a 40 MP scan. */
const PREVIEW_LONG_EDGE = 3000;

export interface StudyRow {
	id: string;
	takenOn: string | null;
	modality: EnumValue<'imaging_study.modality'>;
	bodyPart: string;
	title: string;
	findings: string;
	visitId: string | null;
	visitLabel: string | null;
	conditionId: string | null;
	conditionName: string | null;
	images: ImageRow[];
}

export interface ImageRow {
	id: string;
	/** What the screen draws: the preview where there is one, else the original. */
	viewName: string;
	storedName: string;
	originalName: string;
	caption: string;
	width: number | null;
	height: number | null;
}

export type StudyInput = Omit<StudyRow, 'id' | 'images' | 'visitLabel' | 'conditionName'>;

export async function listStudies(personId: string, handle: Queryable = db): Promise<StudyRow[]> {
	const studies = await handle
		.select({
			id: imagingStudy.id,
			takenOn: imagingStudy.takenOn,
			modality: imagingStudy.modality,
			bodyPart: imagingStudy.bodyPart,
			title: imagingStudy.title,
			findings: imagingStudy.findings,
			visitId: imagingStudy.visitId,
			visitLabel: sql<
				string | null
			>`case when ${healthVisit.id} is null then null else ${healthVisit.visitedOn}::text || coalesce(' · ' || nullif(${healthVisit.specialty}, ''), '') end`,
			conditionId: imagingStudy.conditionId,
			conditionName: healthCondition.name
		})
		.from(imagingStudy)
		.leftJoin(healthVisit, eq(healthVisit.id, imagingStudy.visitId))
		.leftJoin(healthCondition, eq(healthCondition.id, imagingStudy.conditionId))
		.where(eq(imagingStudy.personId, personId))
		.orderBy(sql`${imagingStudy.takenOn} desc nulls last`, desc(imagingStudy.createdAt));
	if (studies.length === 0) return [];

	const images = await handle
		.select({
			id: imagingImage.id,
			studyId: imagingImage.studyId,
			storedName: imagingImage.storedName,
			previewName: imagingImage.previewName,
			originalName: imagingImage.originalName,
			caption: imagingImage.caption,
			width: imagingImage.width,
			height: imagingImage.height
		})
		.from(imagingImage)
		.where(
			inArray(
				imagingImage.studyId,
				studies.map((study) => study.id)
			)
		)
		.orderBy(asc(imagingImage.sort), asc(imagingImage.createdAt));

	const byStudy = new Map<string, ImageRow[]>();
	for (const { studyId, previewName, ...image } of images) {
		const list = byStudy.get(studyId) ?? [];
		list.push({ ...image, viewName: previewName ?? image.storedName });
		byStudy.set(studyId, list);
	}
	return studies.map((study) => ({ ...study, images: byStudy.get(study.id) ?? [] }));
}

export async function saveStudy(
	personId: string,
	id: string | null,
	input: StudyInput,
	handle: Queryable = db
): Promise<string> {
	input = {
		...input,
		visitId: await ownLink('visit', personId, input.visitId, handle),
		conditionId: await ownLink('condition', personId, input.conditionId, handle)
	};
	if (id) {
		await handle
			.update(imagingStudy)
			.set(input)
			.where(and(eq(imagingStudy.id, id), eq(imagingStudy.personId, personId)));
		return id;
	}
	const newId = uuidv7();
	await handle.insert(imagingStudy).values({ id: newId, personId, ...input });
	return newId;
}

/**
 * The studies that belong to a condition, chosen from the condition's page:
 * those given are linked to it, moving any from another condition, and those
 * linked to it but not given are let go. A study has one condition, so this
 * is the same link the study's own form sets. False when the condition is not
 * this person's.
 */
export async function setConditionStudies(
	personId: string,
	conditionId: string,
	studyIds: readonly string[],
	handle: Queryable = db
): Promise<boolean> {
	return handle.transaction(async (tx) => {
		const [condition] = await tx
			.select({ id: healthCondition.id })
			.from(healthCondition)
			.where(and(eq(healthCondition.id, conditionId), eq(healthCondition.personId, personId)))
			.for('update');
		if (!condition) return false;
		const chosen = [...new Set(studyIds)];
		await tx
			.update(imagingStudy)
			.set({ conditionId: null })
			.where(
				and(
					eq(imagingStudy.personId, personId),
					eq(imagingStudy.conditionId, conditionId),
					chosen.length ? notInArray(imagingStudy.id, chosen) : undefined
				)
			);
		if (chosen.length) {
			await tx
				.update(imagingStudy)
				.set({ conditionId })
				.where(and(eq(imagingStudy.personId, personId), inArray(imagingStudy.id, chosen)));
		}
		return true;
	});
}

/** Remove a study, its pictures and their files. */
export async function deleteStudy(personId: string, id: string, handle: Queryable = db) {
	const files = await handle
		.select({ storedName: imagingImage.storedName, previewName: imagingImage.previewName })
		.from(imagingImage)
		.innerJoin(imagingStudy, eq(imagingStudy.id, imagingImage.studyId))
		.where(and(eq(imagingStudy.id, id), eq(imagingStudy.personId, personId)));
	const deleted = await handle
		.delete(imagingStudy)
		.where(and(eq(imagingStudy.id, id), eq(imagingStudy.personId, personId)))
		.returning({ id: imagingStudy.id });
	if (deleted.length === 0) return;
	for (const file of files) await removeFiles(file);
}

async function removeFiles(file: { storedName: string; previewName: string | null }) {
	await removeUpload(file.storedName).catch(() => false);
	if (file.previewName) await removeUpload(file.previewName).catch(() => false);
}

/** 50 megapixels: about 200 MB as RGBA, the most a preview is drawn from. */
const MAX_PREVIEW_PIXELS = 50_000_000;

interface Decoded {
	width: number;
	height: number;
	/** A PNG to show in its place, when the browser cannot draw the original. */
	preview: Uint8Array | null;
}

/**
 * Measure a picture, and draw a PNG of it if the browser will need one.
 * Null when mupdf cannot read it: the file is kept anyway, as the original
 * is still worth having even when this cannot show it.
 */
async function decode(bytes: Uint8Array, ext: string): Promise<Decoded | null> {
	try {
		const mupdf = await import('mupdf');
		const image = new mupdf.Image(bytes);
		const width = image.getWidth();
		const height = image.getHeight();
		if (BROWSER_DRAWS.has(ext)) return { width, height, preview: null };
		// Drawing decodes every pixel before scaling: refuse what would take
		// gigabytes rather than risk the server. The original is still kept.
		if (width * height > MAX_PREVIEW_PIXELS) return { width, height, preview: null };

		const scale = Math.min(1, PREVIEW_LONG_EDGE / Math.max(width, height));
		let pixmap = image.toPixmap();
		if (scale < 1) {
			const scaled = pixmap.warp(
				[
					[0, 0],
					[width, 0],
					[width, height],
					[0, height]
				],
				Math.round(width * scale),
				Math.round(height * scale)
			);
			pixmap.destroy();
			pixmap = scaled;
		}
		// PNG holds grey, RGB and their alpha; a CMYK or indexed TIFF does not.
		const colourSpace = pixmap.getColorSpace();
		if (colourSpace && !colourSpace.isGray() && !colourSpace.isRGB()) {
			const rgb = pixmap.convertToColorSpace(mupdf.ColorSpace.DeviceRGB);
			pixmap.destroy();
			pixmap = rgb;
		}
		try {
			return { width, height, preview: new Uint8Array(pixmap.asPNG()) };
		} finally {
			pixmap.destroy();
		}
	} catch {
		return null;
	}
}

export type AddImageOutcome =
	{ ok: true; id: string; previewed: boolean } | { ok: false; message: string };

export async function addImage(
	input: { personId: string; studyId: string; bytes: Uint8Array; fileName: string },
	handle: Queryable = db
): Promise<AddImageOutcome> {
	const ext = extname(input.fileName).toLowerCase();
	if (!IMAGING_EXTENSIONS.includes(ext)) {
		return { ok: false, message: `${input.fileName}: pictures only — JPEG, PNG, TIFF or BMP.` };
	}
	const [study] = await handle
		.select({ id: imagingStudy.id })
		.from(imagingStudy)
		.where(and(eq(imagingStudy.id, input.studyId), eq(imagingStudy.personId, input.personId)))
		.limit(1);
	if (!study) return { ok: false, message: 'That study is not there.' };

	const decoded = await decode(input.bytes, ext);
	if (!decoded && !BROWSER_DRAWS.has(ext)) {
		return { ok: false, message: `${input.fileName} could not be read as a picture.` };
	}
	const storedName = await saveUploadBytes(input.bytes, input.fileName);
	const previewName = decoded?.preview
		? await saveUploadBytes(decoded.preview, `${input.fileName}.png`)
		: null;

	const [{ next }] = await handle
		.select({ next: sql<number>`coalesce(max(${imagingImage.sort}) + 1, 0)::int` })
		.from(imagingImage)
		.where(eq(imagingImage.studyId, input.studyId));
	const id = uuidv7();
	try {
		await handle.insert(imagingImage).values({
			id,
			studyId: input.studyId,
			storedName,
			previewName,
			originalName: input.fileName,
			width: decoded?.width ?? null,
			height: decoded?.height ?? null,
			sort: next
		});
	} catch (cause) {
		await removeFiles({ storedName, previewName });
		throw cause;
	}
	return { ok: true, id, previewed: previewName !== null };
}

export async function captionImage(
	personId: string,
	imageId: string,
	caption: string,
	handle: Queryable = db
): Promise<void> {
	await handle
		.update(imagingImage)
		.set({ caption })
		.where(
			and(
				eq(imagingImage.id, imageId),
				inArray(
					imagingImage.studyId,
					handle
						.select({ id: imagingStudy.id })
						.from(imagingStudy)
						.where(eq(imagingStudy.personId, personId))
				)
			)
		);
}

export async function deleteImage(personId: string, imageId: string, handle: Queryable = db) {
	const deleted = await handle
		.delete(imagingImage)
		.where(
			and(
				eq(imagingImage.id, imageId),
				inArray(
					imagingImage.studyId,
					handle
						.select({ id: imagingStudy.id })
						.from(imagingStudy)
						.where(eq(imagingStudy.personId, personId))
				)
			)
		)
		.returning({ storedName: imagingImage.storedName, previewName: imagingImage.previewName });
	for (const file of deleted) await removeFiles(file);
}
