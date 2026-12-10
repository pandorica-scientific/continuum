// SPDX-License-Identifier: AGPL-3.0-or-later
// `$app/env/private` for tests, as a `vi.mock` factory:
//
//   vi.mock('$app/env/private', async () => (await import('../live-env')).liveEnv());
//
// The real module reads the environment once, when the server starts. Tests
// set process.env in `beforeAll`, after the code under test has been
// imported, so each variable is read from process.env at the moment the code
// reads it. Only the variables src/env.ts declares exist, and an empty value
// reads as unset, as it does in the app.
import { variables } from '../src/env';

export function liveEnv(onRead?: (key: string) => void): Record<string, string | undefined> {
	const module: Record<string, string | undefined> = {};
	for (const key of Object.keys(variables)) {
		Object.defineProperty(module, key, {
			enumerable: true,
			get: () => {
				onRead?.(key);
				return process.env[key] || undefined;
			}
		});
	}
	return module;
}
