# AGENTS.md

Continuum is a SvelteKit 3 app with Svelte 5 runes, strict TypeScript, PostgreSQL, and Drizzle.
It ships as Docker Compose. See
[`.github/copilot-instructions.md`](.github/copilot-instructions.md),
[`ARCHITECTURE.md`](ARCHITECTURE.md), [`CONTRIBUTING.md`](CONTRIBUTING.md),
and [`docs/ui-guidelines.md`](docs/ui-guidelines.md).

## Setup

`.env.example` points `DATABASE_URL` at `postgres://continuum:continuum@localhost:5432/continuum`, but `compose.yaml` does not publish 5432. `docs/install.md` says only the app container can reach `db`. Publish the port only in the checkout overlay, nested under `services:` in `compose.override.yaml`, and add that entry before `docker compose up -d db`. `README.md` and `CONTRIBUTING.md` have the same gap.

```yaml
services:
  db:
    ports:
      - '5432:5432'
```

```sh
docker compose up -d db
cp .env.example .env
npm ci
npm run dev
```

`compose.yaml` stays unpublished. `npm ci` runs `prepare`, which syncs SvelteKit and sets `core.hooksPath` to `.githooks`.
The overlay builds only the `app` service from `docker/Dockerfile` (`pull_policy: build`). `mdns` still uses `kerth92/continuum:latest` with `pull_policy: always`, so it still pulls unless the overlay is extended.
Robert's Mac runs `kerth92/continuum` (`app`, `mdns`) and `db` (`postgres:18-alpine`). `compose.yaml` maps `${CONTINUUM_PORT:-80}:3000`. `mdns` uses the host network.
Migrations run at boot: `runMigrations` is a boot step in `src/lib/server/boot/defaults.ts`, `hooks.server.ts` warms that boot at start, and every request awaits it. `npm run dev` applies `drizzle/0000_baseline.sql` once it can connect. `npm run db:migrate` is not a setup step.

## Commands

The `checks` job uses `actions/setup-node` with `node-version: 26` on `ubuntu-latest`. It runs `npm ci`, `npm run version:check`, `npm run lint`, `npm run check`, and `npm test`. `node:26-alpine` is the Dockerfile base, not the checks runner.

- `npm run version:check` fails when the lockfile or `docs/install.md` disagrees with `package.json`.
- A missing `## <version>` heading in `CHANGELOG.md` warns here and fails the release job.
- `npm run lint` runs `eslint .` and then `prettier --check .`. `npm run check` runs `svelte-kit sync` and `svelte-check`.
- `npm test` runs Vitest on `src/**/*.test.ts`, `tests/unit`, `tests/integration`, and `tests/acceptance`. `npm test -- tests/unit/money-compact.test.ts` runs one file (`-t` filters by name).
- Integration tests call `startPostgres` in `tests/integration/harness.ts` (embedded Postgres, free port, `scratch-workspace/`).
- `npm run build` runs Vite, then `scripts/build-scan-worker.mjs`, which writes `build/scan-worker.cjs`. `predev` runs that script before `npm run dev`.
- Other scripts: `npm run format`, `npm run version:sync`, `npm run db:baseline`, `npm run db:migrate`, `npm run test:where`, `npm run test:index`, `npm run fetch:tessdata`, and `npm run fetch:geodata`.

## Repo layout

- `src/routes/` validates input and delegates. Server domains live in `src/lib/server/<domain>/`.
- Import a domain through `index.ts` when it has one. Do not add a barrel nothing imports (`tests/unit/module-boundaries.test.ts`).
- `#lib` is a subpath import in `package.json` (`$lib` is gone in SvelteKit 3). A `#lib` import names the file: `#lib/money.ts`, `#lib/server/salary/index.ts`, `#lib/components/Icon.svelte`.
- Server environment variables are declared in `src/env.ts` and imported by name from `$app/env/private`. Tests mock that module with `tests/live-env.ts`.
- Cross-cutting server code is `src/lib/server/system/`. The rest of `src/lib/` is client-safe.
- Drizzle schema is per domain under `src/lib/server/db/schema/`, re-exported only from `schema/index.ts`.
- `schema/baseline.ts` folds triggers, CHECKs, the net-worth view, and seeds into `drizzle/0000_baseline.sql`, the only migration. `assertSchemaIsCurrent` refuses a database that is behind the schema.
- `src/lib/modules/registry.ts` and `src/lib/overview/panels.ts` are the module and Overview registries.
- The bearer API is `src/routes/api/v1/`. Use `json` and `authorizeApiRequest` in `src/lib/server/api/respond.ts`, and `money()` in `src/lib/api/serialise.ts`.
- `src/lib/scan/core/` imports no SvelteKit, `$app`, or server code. Tests are `tests/unit`, `tests/integration`, and `tests/acceptance`. There is no browser suite.

## Conventions

- Runes mode is forced in `vite.config.ts` for project files. TypeScript is strict.
- Money is integer minor units plus a currency. It is `*_minor` and always `bigint`. A date is `*_on`. An instant is `*_at`.
- Stored amounts are never re-denominated. Only screen-level totals convert at the day's rate.
- Every `src` `.ts` and `.svelte` file starts with `// SPDX-License-Identifier: AGPL-3.0-or-later` (inside `<script>` for Svelte). ESLint adds the header with `npx eslint --fix <file>`.
- ESLint rejects raw geometry, raw shadows, emoji eyebrows, and non-opaque floating surfaces.
- Use tokens from `src/lib/styles/app.css` and glyphs from `#lib/icons.ts` (drawn by `Icon.svelte`). Do not add an icon library, a font, or a CDN. See `docs/ui-guidelines.md`.
- After a schema change, run `npm run db:baseline` and add an `Upgrading` block to `CHANGELOG.md`.
- `npm run version:sync` copies the `package.json` version into the lockfile and `docs/install.md`. A new version on `main` publishes the image, then creates the matching `v*` tag.
- Build integration rows with `tests/integration/fixtures.ts`. Run `npm run test:where` before a new file, then `npm run test:index`.
- A mutation owns its transaction, locks the parent row first, and takes an injectable database handle. Filesystem writes happen before database linking. Do not assert on markup.

## Never

- Do not hand-edit `drizzle/0000_baseline.sql` or `drizzle/meta/`.
- Do not change the `package.json` version without `npm run version:sync`.
- Do not commit `.env`, `scratch-workspace/`, `bank_data_examples_do_not_share/`, `tessdata/`, `geodata/`, `design_system/`, or a real statement. Fixtures under `tests/fixtures/` stay synthetic.
- Do not push a `v*` tag unless you intend to publish. CI will not delete it.

## Known traps

- The pre-commit hook runs `scripts/sync-version.mjs` and re-stages `package-lock.json` and `docs/install.md` only when that file is already staged and still dirty.
- If `node` is missing, the hook tries Homebrew, `/usr/local`, Volta, fnm, and nvm. If it is still missing, it prints `pre-commit: no node on PATH, skipping the version sync — CI still checks it.` and exits 0, leaving the commit alone.
- `predev` and `npm run build` always run `scripts/build-scan-worker.mjs`. Only `rebuildIfStale()` in `src/lib/server/scan/child.ts` rewrites `build/scan-worker.cjs` when scan sources are newer, and it does nothing when `NODE_ENV=production`. The worker is CommonJS because `await import('@techstark/opencv-js')` hangs; leave `mupdf` and `libheif-js` external too.
- OCR and map tests skip without `tessdata/` and `geodata/`. Fetch them with `npm run fetch:tessdata` and `npm run fetch:geodata`.
- The runtime image deletes npm. `docker/entrypoint.sh` runs `node build`, or the `compose` / `mdns` commands.
- adapter-node rejects a body over 512K unless `BODY_SIZE_LIMIT` is set. The image and Compose set that to `32M`.
- `tsconfig.json` extends `$app/tsconfig`, which `svelte-kit sync` writes into `node_modules/$app/`. `npm ci` (through `prepare`) and `npm run check` both run it. Without it, editors report every import as unresolved.
- If `.svelte-kit/generated/dev/env/config.js` is rewritten while `npm run dev` runs (seen after a Vitest run in another terminal), Vite hot-reloads it but `set_env` does not run again. Every `$app/env/private` value then reads as unset, and every page returns 500 with `DATABASE_URL is not set`. Restart the dev server.
- SvelteKit's default cookie is `Secure` on every host but `localhost`, and a browser drops it over plain http on `continuum.local`. Pass `secure: cookieSecure()` (`src/lib/server/auth/cookies.ts`) to every `cookies.set` and `cookies.delete`.
- Embedded Postgres chooses a free port and stores data under `scratch-workspace/`. Do not pin a port. `package.json` has no `engines` field, and `.npmrc` sets `engine-strict=true`.
- `.github/copilot-instructions.md` says `npm run lint` includes the design-token check and that `npm run lint -- --fix` adds the SPDX header. Neither is true: `lint` is only `eslint . && prettier --check .`, so `--fix` reaches Prettier (`Ignored unknown option --fix`) and ESLint never fixes. Run `npm run design:tokens:check` separately (a no-op without `design_system/`).
- With Node 26's npm 11, `npm ci` warns that `esbuild`, `tesseract.js`, and `@embedded-postgres/linux-x64` have install scripts not covered by `allowScripts` and skips them. Lint, check, the full test suite, and build still pass. Approving them writes `allowScripts` into `package.json`, so keep that out of unrelated commits.
- On Docker Desktop (Mac or Windows), `continuum.local` is not announced because the announcer sits in Docker Desktop's VM. Open `http://<computer name>.local` or `localhost`. Linux Docker hosts announce it. See `docs/install.md`.
