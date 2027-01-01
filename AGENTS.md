# AGENTS.md

Continuum is a SvelteKit 3 app with Svelte 5 runes, strict TypeScript, PostgreSQL, and Drizzle.
It ships as Docker Compose. See [CONTRIBUTING.md](CONTRIBUTING.md),
[ARCHITECTURE.md](ARCHITECTURE.md), [docs/ui-guidelines.md](docs/ui-guidelines.md),
and [.github/copilot-instructions.md](.github/copilot-instructions.md).

## Setup

```sh
docker compose up -d db
cp .env.example .env
npm ci
npm run dev
```

`compose.yaml` does not publish db port 5432. Put the overlay in `compose.override.yaml`,
nested under `services:`. Details are in [CONTRIBUTING.md](CONTRIBUTING.md#development-setup).

## Commands

CI on Node 26 runs `npm ci`, `npm run version:check`, `npm run lint`, `npm run check`, and `npm test`.

- `npm run lint` runs `eslint .` and then `prettier --check .`. `npm run design:tokens:check` is
  separate from lint and a no-op without `design_system/`.
- `npm run check` runs `svelte-kit sync` and `svelte-check`.
- `npm test` runs Vitest on `src/**/*.test.ts`, `tests/unit`, `tests/integration`, and
  `tests/acceptance`. One file: `npm test -- tests/unit/money-compact.test.ts` (`-t` filters by
  name).
- `npm run build` runs Vite, then `scripts/build-scan-worker.mjs`, which writes
  `build/scan-worker.cjs`. `predev` runs that script before `npm run dev`.

## Repo layout

- `src/routes/` validates input and delegates. Server domains live in
  `src/lib/server/<domain>/`. Import a domain through `index.ts` when it has one.
- `#lib` is a subpath import in `package.json` (`$lib` is gone in SvelteKit 3). A `#lib` import
  names the file: `#lib/money.ts`, `#lib/server/salary/index.ts`, `#lib/components/Icon.svelte`.
- Server environment variables are declared in `src/env.ts` and imported by name from
  `$app/env/private`. Tests mock that module with `tests/live-env.ts`.
- Cross-cutting server code is `src/lib/server/system/`. The rest of `src/lib/` is client-safe.
- Drizzle schema is per domain under `src/lib/server/db/schema/`, re-exported only from
  `schema/index.ts`. `drizzle/0000_baseline.sql` is the only migration.
- `src/lib/modules/registry.ts` and `src/lib/overview/panels.ts` are the module and Overview
  registries. The bearer API is `src/routes/api/v1/`.
- `src/lib/scan/core/` imports no SvelteKit, `$app`, or server code.

## Conventions

- Runes mode is forced in `vite.config.ts` for project files. TypeScript is strict.
- Money is integer minor units plus a currency. It is `*_minor` and always `bigint`. A date is
  `*_on`. An instant is `*_at`.
- Every `src` `.ts` and `.svelte` file starts with `// SPDX-License-Identifier: AGPL-3.0-or-later` (inside `<script>` for Svelte).
  ESLint adds the header with `npx eslint --fix <file>`.
- ESLint rejects raw geometry, raw shadows, emoji eyebrows, and non-opaque floating surfaces.
  Use tokens from `src/lib/styles/app.css` and glyphs from `#lib/icons.ts` (drawn by
  `Icon.svelte`). Do not add an icon library, a font, or a CDN.
- After a schema change, run `npm run db:baseline` and add an `Upgrading` block to
  `CHANGELOG.md`. `npm run version:sync` copies the `package.json` version into the lockfile and
  `docs/install.md`. A new version on `main` publishes the image, then creates the matching `v*`
  tag.
- A mutation owns its transaction, locks the parent row first, and takes an injectable database
  handle. Filesystem writes happen before database linking. Do not assert on markup.

## Never

- Do not hand-edit `drizzle/0000_baseline.sql` or `drizzle/meta/`.
- Do not change the `package.json` version without `npm run version:sync`.
- Do not commit `.env`, `scratch-workspace/`, `bank_data_examples_do_not_share/`, `tessdata/`,
  `geodata/`, `design_system/`, or a real statement. Fixtures under `tests/fixtures/` stay
  synthetic.
- Do not push a `v*` tag unless you intend to publish. CI will not delete it.

## Known traps

The full list is in [CONTRIBUTING.md](CONTRIBUTING.md#known-traps). Agents most often hit a
dev-server 500 (`DATABASE_URL is not set`) after Vitest, and Node 26 `npm ci` skipping install
scripts. Do not add `allowScripts` to `package.json`.
