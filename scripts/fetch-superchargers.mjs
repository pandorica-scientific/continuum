#!/usr/bin/env node
/**
 * Refresh the Tesla Supercharger sites in Europe the drive-time map counts on.
 *
 * Run BY HAND, when the list has gone stale, and the result is committed —
 * the same arrangement as `scripts/fetch-bank-logos.mjs`. Not part of the image
 * build: Overpass is a shared volunteer service that answers slowly and
 * sometimes not at all, and a release must not depend on its mood.
 *
 *   node scripts/fetch-superchargers.mjs
 *
 * Writes `assets/datasets/superchargers.json`, which `scripts/fetch-geodata.mjs`
 * folds into `geodata/drive.json.gz` beside the roads and the cities.
 *
 * The data is OpenStreetMap's, under the Open Database Licence. See
 * `assets/datasets/README.md` and `NOTICE.md`.
 */
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const TARGET = join('assets', 'datasets', 'superchargers.json');

/** Tried in order; the first that answers wins. */
const SERVERS = [
	'https://overpass-api.de/api/interpreter',
	'https://overpass.kumi.systems/api/interpreter'
];

/**
 * Every way a mapper has said "this is a Supercharger".
 *
 * The Wikidata ids are the dependable ones; the name matches catch the sites
 * tagged before those were customary.
 */
const FILTERS = [
	'["brand:wikidata"="Q17089620"]',
	'["network:wikidata"="Q17089620"]',
	'["operator:wikidata"="Q478214"]',
	'["network"~"Tesla Supercharger",i]',
	'["brand"~"Tesla Supercharger",i]',
	'["name"~"Tesla Supercharger",i]'
];

/**
 * What the dataset covers: Europe, Iceland to the Urals and the Mediterranean
 * to the North Cape.
 *
 * Chosen once, here, and written into the dataset's metadata — the map build
 * clips its roads and cities to the same box by reading it from there, so the
 * drive-time map has one edge rather than three that nearly agree.
 */
const COVERAGE = { west: -25, south: 34, east: 45, north: 72 };

/** Overpass wants south, west, north, east. */
const BOX = `(${COVERAGE.south},${COVERAGE.west},${COVERAGE.north},${COVERAGE.east})`;

const QUERY = `
[out:json][timeout:300];
(
${FILTERS.map((filter) => `  nwr["amenity"="charging_station"]${filter}${BOX};`).join('\n')}
);
out center tags;`;

/** Two entries closer than this are one site mapped twice. */
const SAME_SITE_KM = 0.3;

const kmBetween = (a, b) =>
	Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos((a.lat * Math.PI) / 180));

async function ask() {
	for (const server of SERVERS) {
		try {
			process.stdout.write(`  asking ${new URL(server).host}… `);
			const response = await fetch(server, {
				method: 'POST',
				headers: {
					'content-type': 'application/x-www-form-urlencoded',
					'user-agent': 'continuum-dataset-refresh'
				},
				body: 'data=' + encodeURIComponent(QUERY)
			});
			if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
			const answer = await response.json();
			console.log(`${answer.elements.length} elements`);
			return answer.elements;
		} catch (error) {
			console.log(error.message);
		}
	}
	throw new Error('no Overpass server answered');
}

const elements = await ask();

const found = elements
	.map((element) => {
		const tags = element.tags ?? {};
		return {
			lat: element.lat ?? element.center?.lat,
			lon: element.lon ?? element.center?.lon,
			name: tags.name ?? tags['addr:city'] ?? 'Tesla Supercharger',
			stalls: Number(tags.capacity) || 0,
			// A hotel's wall charger is tagged Tesla too, and is no use on a drive.
			slow: /destination/i.test([tags.name, tags.brand, tags.network].filter(Boolean).join(' '))
		};
	})
	.filter((site) => Number.isFinite(site.lat) && Number.isFinite(site.lon) && !site.slow);

// Bucketed by a tenth of a degree so the merge is not every site against every
// other; a site and its double always share a bucket or sit in neighbours.
const buckets = new Map();
const sites = [];
for (const site of found) {
	const row = Math.floor(site.lat * 10);
	const column = Math.floor(site.lon * 10);
	let twin = null;
	for (let r = row - 1; r <= row + 1 && !twin; r++) {
		for (let c = column - 1; c <= column + 1 && !twin; c++) {
			twin = (buckets.get(`${r},${c}`) ?? []).find((o) => kmBetween(o, site) < SAME_SITE_KM);
		}
	}
	if (twin) {
		twin.stalls = Math.max(twin.stalls, site.stalls);
		continue;
	}
	const key = `${row},${column}`;
	buckets.set(key, [...(buckets.get(key) ?? []), site]);
	sites.push(site);
}

// Sorted so a refresh that changes nothing produces no diff.
sites.sort((a, b) => a.lon - b.lon || a.lat - b.lat);

const document = {
	metadata: {
		generatedOn: new Date().toISOString().slice(0, 10),
		title: 'Tesla Supercharger sites in Europe',
		coverage: COVERAGE,
		source: 'OpenStreetMap contributors, via the Overpass API',
		license: 'ODbL-1.0',
		coordinateReferenceSystem: 'WGS84 (EPSG:4326)',
		fields: ['longitude', 'latitude', 'name', 'stalls (0 where unknown)'],
		siteCount: sites.length
	},
	sites: sites.map((site) => [
		Number(site.lon.toFixed(4)),
		Number(site.lat.toFixed(4)),
		site.name,
		site.stalls
	])
};

// One site per line: a refresh then reads as a list of sites added and removed.
const body =
	`{\n"metadata": ${JSON.stringify(document.metadata, null, '\t')},\n"sites": [\n` +
	document.sites.map((site) => JSON.stringify(site)).join(',\n') +
	'\n]\n}\n';

await writeFile(TARGET, body);
console.log(`  ${sites.length} sites -> ${TARGET}`);
