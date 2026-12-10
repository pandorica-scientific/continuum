// SPDX-License-Identifier: AGPL-3.0-or-later
import { error, fail, redirect } from '@sveltejs/kit';
import { asRowId } from '#lib/ids.ts';
import { db } from '#lib/server/db/index.ts';
import { person } from '#lib/server/db/schema/index.ts';
import { personHues } from '#lib/people.ts';
import { countryName } from '#lib/life/geo/countries.ts';
import { ENUMS, isEnumValue } from '#lib/enums.ts';
import { removeUpload, saveUploadAndHash } from '#lib/server/system/files.ts';
import { tripReadiness } from '#lib/server/life/readiness.ts';
import { visaCaption } from '#lib/life/visa/index.ts';
import {
	addBooking,
	attachBookingFile,
	detachBookingFile,
	addPlace,
	deleteBooking,
	deletePlace,
	removeTrip,
	destinationLabel,
	loadTrip,
	saveNotes,
	suggestedPlaces,
	togglePlace,
	updateTrip
} from '#lib/server/life/trips.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const id = asRowId(params.id);
	if (!id) error(404, 'No such trip');

	const trip = await loadTrip(id);
	if (!trip) error(404, 'No such trip');

	const [people, readiness] = await Promise.all([
		db.select({ id: person.id, name: person.name }).from(person).orderBy(person.name),
		tripReadiness({
			members: trip.members,
			destinations: trip.destinations,
			returnsOn: trip.endsOn
		})
	]);
	const hues = personHues(people.map((p) => p.id));

	return {
		readiness,
		visaCaption: visaCaption(),
		trip: {
			...trip,
			destinations: trip.destinations.map((destination) => ({
				...destination,
				label: destinationLabel(destination, countryName)
			}))
		},
		people: people.map((p) => ({ ...p, hue: hues.get(p.id) ?? '--fg3' })),
		bookingKinds: ENUMS['booking.kind'],
		/** Places worth seeing at this trip's destination — offered, never added automatically. */
		suggestions: await suggestedPlaces(tripId(params))
	};
};

/** Every action here works on the trip in the URL, never one named in the form. */
const tripId = (params: { id: string }): string => asRowId(params.id);

/**
 * Save a confirmation and hook it to a booking. Returns a message on refusal.
 * `saveUploadAndHash` throws on a non-PDF/image file; caught here so a wrong
 * file type is a message, not a 500.
 */
async function attachFile(file: File, bookingId: string, trip: string): Promise<string | null> {
	let saved: { storedName: string; contentHash: string };
	try {
		saved = await saveUploadAndHash(file);
	} catch (cause) {
		return cause instanceof Error ? cause.message : 'That file cannot be attached.';
	}
	const filed = await attachBookingFile({
		bookingId,
		tripId: trip,
		name: file.name.replace(/\.[^.]+$/, '') || 'Confirmation',
		storedName: saved.storedName,
		contentHash: saved.contentHash,
		ext: (file.name.split('.').pop() ?? 'PDF').toUpperCase()
	});
	if (filed) return null;
	// A page left open on a trip deleted since: nothing was filed, so the bytes
	// just saved are nobody's.
	await removeUpload(saved.storedName);
	return 'This trip has been deleted, so nothing can be attached to it.';
}

export const actions: Actions = {
	edit: async ({ request, params }) => {
		const form = await request.formData();
		const name = String(form.get('name') ?? '').trim();
		const startsOn = String(form.get('startsOn') ?? '');
		const endsOn = String(form.get('endsOn') ?? '');
		const country = String(form.get('country') ?? '')
			.toUpperCase()
			.trim();

		if (!name) return fail(400, { on: 'edit', message: 'A trip needs a name.' });
		if (!startsOn || !endsOn) return fail(400, { on: 'edit', message: 'A trip needs both dates.' });
		if (endsOn < startsOn) {
			return fail(400, { on: 'edit', message: 'A trip cannot end before it starts.' });
		}
		if (!/^[A-Z]{2}$/.test(country)) {
			return fail(400, { on: 'edit', message: 'Where is it going? Two letters, like PT.' });
		}

		await updateTrip(tripId(params), {
			name,
			emoji: String(form.get('emoji') ?? ''),
			startsOn,
			endsOn,
			destinations: [
				{
					country,
					region: String(form.get('region') ?? '').trim() || null,
					city: String(form.get('city') ?? '').trim() || null
				}
			],
			members: form.getAll('member').map(String).filter(Boolean)
		});
		return { edited: true };
	},

	addBooking: async ({ request, params }) => {
		const form = await request.formData();
		const title = String(form.get('title') ?? '').trim();
		const kind = String(form.get('kind') ?? '');
		const startsOn = String(form.get('startsOn') ?? '');

		if (!title) return fail(400, { on: 'booking', message: 'What is it?' });
		if (!isEnumValue('booking.kind', kind)) {
			return fail(400, { on: 'booking', message: 'Pick what kind of booking it is.' });
		}
		if (!startsOn) return fail(400, { on: 'booking', message: 'A booking needs a day.' });

		const endsOn = String(form.get('endsOn') ?? '');
		if (endsOn && endsOn < startsOn) {
			return fail(400, { on: 'booking', message: 'A stay cannot end before it starts.' });
		}

		const bookingId = await addBooking({
			tripId: tripId(params),
			kind,
			title,
			startsOn,
			startsAt: String(form.get('startsAt') ?? ''),
			endsOn: endsOn || null,
			reference: String(form.get('reference') ?? '').trim()
		});

		// Confirmation file is optional — a booking told over the phone has no paper.
		// Booking is already saved by this point, so a refused upload only costs the attachment.
		const file = form.get('file');
		if (file instanceof File && file.size > 0) {
			const attached = await attachFile(file, bookingId, tripId(params));
			if (attached) return fail(400, { on: 'booking-file', message: attached });
		}
		return { added: true };
	},

	/**
	 * Put a confirmation on a booking. The file lands in the archive as a real
	 * document, linked to the trip, so it's searchable like anything else the household keeps.
	 */
	attachBooking: async ({ request, params }) => {
		const form = await request.formData();
		const id = asRowId(form.get('id'));
		const file = form.get('file');
		if (!id) return fail(400, { message: 'No such booking.' });
		if (!(file instanceof File) || file.size === 0) {
			return fail(400, { on: 'attach', message: 'Choose a file to attach.' });
		}

		const refused = await attachFile(file, id, tripId(params));
		if (refused) return fail(400, { on: 'attach', message: refused });
		return { attached: true };
	},

	detachBooking: async ({ request }) => {
		const form = await request.formData();
		const id = asRowId(form.get('id'));
		if (!id) return fail(400, { message: 'No such booking.' });
		await detachBookingFile(id);
		return { detached: true };
	},

	deleteBooking: async ({ request }) => {
		const form = await request.formData();
		const id = asRowId(form.get('id'));
		if (!id) return fail(400, { message: 'No such booking.' });
		await deleteBooking(id);
		return { removed: true };
	},

	addPlace: async ({ request, params }) => {
		const form = await request.formData();
		const label = String(form.get('label') ?? '').trim();
		if (!label) return fail(400, { on: 'place', message: 'What is it?' });
		// Set when this came from a suggestion, so it stops being suggested.
		const placeId = String(form.get('placeId') ?? '').trim() || null;
		await addPlace(tripId(params), label, placeId);
		return { added: true };
	},

	togglePlace: async ({ request }) => {
		const form = await request.formData();
		const id = asRowId(form.get('id'));
		if (!id) return fail(400, { message: 'No such place.' });
		await togglePlace(id);
		return { toggled: true };
	},

	deletePlace: async ({ request }) => {
		const form = await request.formData();
		const id = asRowId(form.get('id'));
		if (!id) return fail(400, { message: 'No such place.' });
		await deletePlace(id);
		return { removed: true };
	},

	saveNotes: async ({ request, params }) => {
		const form = await request.formData();
		await saveNotes(tripId(params), String(form.get('notes') ?? ''));
		return { saved: true };
	},

	// Hidden, with the undo bar on the list it lands on; deleted — bookings,
	// places and its paper — by the sweep a minute later.
	delete: async ({ params }) => {
		const id = tripId(params);
		await removeTrip(id);
		redirect(303, `/trips?removed=${id}`);
	}
};
