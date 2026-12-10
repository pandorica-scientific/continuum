// SPDX-License-Identifier: AGPL-3.0-or-later
// The environment variables the server reads through `$app/env/private`.
//
// Every one is optional here. The code that reads a variable owns its default
// and its error: the database module refuses to start a query without
// DATABASE_URL, and the upload directory falls back to `data`. An empty value
// reads as unset, which is what `VAR=` in a compose file or `.env` means.
//
// Read when the server starts, not inlined at build time, so one image serves
// every install. docs/install.md lists the ones a household is meant to set.
import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

export const variables = defineEnvVars({
	DATABASE_URL: {
		schema: optional,
		description: 'PostgreSQL connection string. Required before the first query.'
	},
	UPLOAD_DIR: {
		schema: optional,
		description: 'Where uploaded files and scan sessions are stored. Defaults to `data`.'
	},
	BACKUP_DIR: {
		schema: optional,
		description: 'A backup folder offered in Settings when it exists.'
	},
	DEMO: {
		schema: optional,
		description: 'Any value seeds the demo household on a pristine instance.'
	},
	CONTINUUM_NAME: {
		schema: optional,
		description: 'The name before `.local`. Defaults to `continuum`.'
	},
	CONTINUUM_PORT: {
		schema: optional,
		description: 'The host port the app is published on. Defaults to 80.'
	},
	CONTINUUM_NETWORK_FILE: {
		schema: optional,
		description: 'The network facts file the mDNS announcer writes.'
	},
	PASSWORD_MIN_LENGTH: {
		schema: optional,
		description: 'Shortest accepted password. Defaults to 8.'
	},
	ENROLLMENT_LINK_DAYS: {
		schema: optional,
		description: 'Lifetime of an enrollment link, in days. Defaults to 7.'
	}
});
