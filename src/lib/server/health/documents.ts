// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Paper filed against a condition, a visit or an imaging study.
 *
 * The documents themselves stay where every document lives — on the Health
 * shelf in Documents — and these records only point at them, through the same
 * links a loan or a property uses. So a discharge letter is found from the
 * visit it came out of and from Documents' search alike.
 */
import { fail } from '@sveltejs/kit';
import { asRowId } from '#lib/ids.ts';
import {
	attachDocument,
	candidateDocumentsFor,
	detachDocument,
	documentsAbout,
	type AboutDocument,
	type CandidateDocument,
	type DocumentTargetKind
} from '#lib/server/documents/targets.ts';

export interface FiledPaper {
	documents: AboutDocument[];
	candidates: CandidateDocument[];
	addHref: string;
}

/** What is filed against each record, what could be, and where to file something new. */
export async function filedPaper(
	kind: DocumentTargetKind,
	ids: readonly string[]
): Promise<Record<string, FiledPaper>> {
	if (ids.length === 0) return {};
	const [documents, candidates] = await Promise.all([
		Promise.all(ids.map(async (id) => [id, await documentsAbout(id)] as const)),
		candidateDocumentsFor([...ids])
	]);
	const byId = new Map(documents);
	return Object.fromEntries(
		ids.map((id) => [
			id,
			{
				documents: byId.get(id) ?? [],
				candidates: candidates.get(id) ?? [],
				addHref: `/documents?add=1&addShelfKey=health&targetKind=${kind}&targetId=${id}`
			}
		])
	);
}

/** The two actions every screen with a `DocumentsCard` carries. */
export const paperActions = {
	attachDocument: async ({ request }: { request: Request }) => {
		const form = await request.formData();
		const documentId = String(form.get('documentId') ?? '').trim();
		if (!documentId) return fail(400, { message: 'Choose a document to attach.' });
		const result = await attachDocument(asRowId(form.get('targetId')), documentId);
		return result.ok ? { ok: true } : fail(result.status, { message: result.message });
	},
	detachDocument: async ({ request }: { request: Request }) => {
		const form = await request.formData();
		const documentId = String(form.get('documentId') ?? '').trim();
		if (!documentId) return fail(400, { message: 'Which document?' });
		const result = await detachDocument(asRowId(form.get('targetId')), documentId);
		return result.ok ? { ok: true } : fail(result.status, { message: result.message });
	}
};
