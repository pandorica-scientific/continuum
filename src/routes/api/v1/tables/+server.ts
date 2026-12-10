// SPDX-License-Identifier: AGPL-3.0-or-later
import { grantOf, json } from '#lib/server/api/respond.ts';
import { describeTables } from '#lib/server/api/tables.ts';
import type { RequestHandler } from './$types';

// Every table this token reaches, with its columns and primary key.
export const GET: RequestHandler = async ({ locals }) =>
	json({ tables: describeTables(grantOf(locals)) });
