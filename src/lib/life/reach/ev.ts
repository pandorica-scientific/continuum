// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * What an electric car adds to a drive time: the minutes spent charging.
 *
 * AN ESTIMATE, AND SAID TO BE ONE. The stops are not planned along real
 * roads — that would be a routing question per charger per point. Charging
 * time follows from the distance driven, and a point past the first charge
 * counts only when a fast charger is near enough to have made the last leg
 * from. Speed, weather and hills change nothing here, and the screen says so.
 *
 * Every figure about the car is the household's: there is no car in this file.
 */
import { kmBetween, type LonLat } from './grid';

/** The car, as the form states it. */
export interface EvCar {
	/** Kilometres on a full battery at motorway speed. */
	rangeKm: number;
	/** Charge when setting off, per cent. */
	startPercent: number;
	/** The charge the driver will not go below, per cent. */
	minPercent: number;
	/** The charge a stop is ended at, per cent. */
	maxPercent: number;
	/** Minutes a fast charger takes from the lowest to the highest of those. */
	chargeMinutes: number;
	/** Minutes a stop costs besides the charging: leaving the road, plugging in. */
	stopMinutes: number;
}

/** The same car as the three distances and the one rate the arithmetic needs. */
export interface EvModel {
	/** Kilometres the first charge carries. */
	firstLegKm: number;
	/** Kilometres between two stops, at most. */
	fullLegKm: number;
	/** Kilometres of range gained per minute at a charger. */
	kmPerMinute: number;
	stopMinutes: number;
}

/**
 * How much shorter than its road a straight line is, as a rule of thumb.
 *
 * Used once: to decide whether a charger is near enough for the last leg,
 * where only the straight-line distance is known.
 */
const ROAD_OVER_STRAIGHT = 1.3;

/** Null when the figures cannot describe a car — a window with no width, no range. */
export function evModel(car: EvCar): EvModel | null {
	const numbers = [
		car.rangeKm,
		car.startPercent,
		car.minPercent,
		car.maxPercent,
		car.chargeMinutes,
		car.stopMinutes
	];
	if (!numbers.every(Number.isFinite)) return null;
	if (car.rangeKm <= 0 || car.chargeMinutes <= 0 || car.stopMinutes < 0) return null;
	if (car.minPercent < 0 || car.maxPercent > 100 || car.maxPercent <= car.minPercent) return null;

	const start = Math.min(100, Math.max(car.startPercent, car.minPercent));
	const fullLegKm = ((car.maxPercent - car.minPercent) / 100) * car.rangeKm;
	return {
		firstLegKm: ((start - car.minPercent) / 100) * car.rangeKm,
		fullLegKm,
		kmPerMinute: fullLegKm / car.chargeMinutes,
		stopMinutes: car.stopMinutes
	};
}

/** How far from a point a charger may be and still serve its last leg, in a straight line. */
export const lastLegKm = (model: EvModel): number => model.fullLegKm / ROAD_OVER_STRAIGHT;

/** Whether any charger is within `km` of the point. */
export function chargerWithin(point: LonLat, chargers: readonly LonLat[], km: number): boolean {
	// A degree of latitude is the same everywhere, so it rules most of them
	// out before any trigonometry is done.
	const band = km / 111.2;
	for (const charger of chargers) {
		if (Math.abs(charger.lat - point.lat) > band) continue;
		if (kmBetween(charger, point) <= km) return true;
	}
	return false;
}

/**
 * Door-to-door minutes for an electric car, or `Infinity` where it cannot go.
 *
 * Within the first charge the car simply drives. Past it, every further
 * kilometre has to be charged for at the charger's rate, each full leg is one
 * more stop, and none of it is possible without a charger to stop at.
 */
export function evMinutes(
	driveMinutes: number,
	km: number,
	chargerNear: boolean,
	model: EvModel
): number {
	if (km <= model.firstLegKm) return driveMinutes;
	if (!chargerNear) return Infinity;
	const charged = km - model.firstLegKm;
	const stops = Math.ceil(charged / model.fullLegKm);
	return driveMinutes + charged / model.kmPerMinute + stops * model.stopMinutes;
}
