# Architecture

Continuum is a single SvelteKit (Svelte 5, TypeScript strict) application over
PostgreSQL via Drizzle, shipped as a docker-compose stack: the app, the
database, and an mDNS announcer run from the same image.
Money is integer minor units + a currency code everywhere; stored amounts are
never re-denominated. Aggregates convert each operand with the newest rate on
or before its effective date; a missing historical rate is an explicit
approximation, never a future rate or a silent one-to-one conversion.

## The two rules everything follows

1. **Nothing variable is hard-coded.** A constant is allowed only for facts
   about a file format or arithmetic. Anything a bank, household or taste
   could disagree with is either derived from data or a setting (day-count
   conventions per loan, currencies from the FX table, module toggles,
   calendar rules).
2. **Capabilities live behind seams.** Screens talk to interfaces; platforms
   and formats are pluggable implementations. Adding support for something
   new means writing an adapter, never editing screens.

## Extension seams

| Seam                   | Contract                                                                                                                                                                                                                                                                                        | Implementations                                                                                                                                                                                                               | Add one by                                                                                                                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bank statement formats | `ParsedStatement` via `detectAndParseAll` (`src/lib/server/import/detect.ts`), every reading gated by `proveStatement`/`decideImport` (`import/proof.ts`)                                                                                                                                       | delimited text, XLSX, PDF (page geometry and page rhythm), page images via OCR; CAMT.053, MT940, ABO/GPC, OFX/QFX read directly; Fio, Revolut, mBank, RB and ČS have fast-path adapters that nothing depends on               | a new **bank** needs no code — the generic reader works the layout out and the proof gate decides whether to trust it. A new **format** is a parser in `import/standards/` plus a rule in `import/format.ts` |
| Broker reports         | `src/lib/server/invest/xtb.ts` parse → idempotent ingest                                                                                                                                                                                                                                        | XTB XLSX                                                                                                                                                                                                                      | sibling parser + ingest wiring                                                                                                                                                                               |
| Smart-home platforms   | `HomeProvider` (`src/lib/server/home/provider.ts`): probe / snapshot / setDevice / energyHistory                                                                                                                                                                                                | Home Assistant (REST + WebSocket), Demo                                                                                                                                                                                       | `registerHomeProvider(id, label, factory)` — settings UI and the Home screen pick it up automatically                                                                                                        |
| Briefing strip         | `Source: () => Promise<BriefingItem[]>` (`src/lib/server/briefing/`)                                                                                                                                                                                                                            | nine, gathered with `Promise.allSettled`: unreviewed imports, Inbox backlog, lease expiry, fixation horizon, document expiry, extraction failures, overspend, calendar conflicts, calendar sync failures                      | append to `SOURCES`                                                                                                                                                                                          |
| Ledger calendar events | rule generators in `src/lib/server/calendar/`, individually switchable                                                                                                                                                                                                                          | import reminder, loan payments, property dates, quarterly report, expiry                                                                                                                                                      | new block in `generateEvents` + `CALENDAR_RULES` entry                                                                                                                                                       |
| Categorisation rules   | `Condition` types + pure `decideWithRules` (`src/lib/rules/match.ts`)                                                                                                                                                                                                                           | counterparty/description contains, counter-account, variable symbol, amount range                                                                                                                                             | new variant in `Condition` + a branch in `conditionHolds()`                                                                                                                                                  |
| API                    | `requireToken` + `json()` (`src/lib/server/api/respond.ts`) decides the token, its access and its areas (`src/lib/server/api/areas.ts`); curated endpoints reuse the screens' queries, `src/lib/server/api/tables.ts` derives the rest from the Drizzle schema and places each table in an area | accounts, transactions, categories, tags, networth, cashflow under `/api/v1`; every table but sign-in and settings under `/api/v1/tables` (writes need a read-write token); PDFs attached to any record under `/api/v1/files` | new `+server.ts` under `src/routes/api/v1/` calling the same server function its screen calls                                                                                                                |
| FX rates               | `src/lib/server/fx` (currently CNB daily fixing, CZK-anchored)                                                                                                                                                                                                                                  | CNB                                                                                                                                                                                                                           | replace `refreshRates`; the rate table and conversion API stay                                                                                                                                               |
| Modules / screens      | registry in `src/lib/modules/registry.ts`: `AREAS` drives the sidebar and sub-tabs, `pathDisabled` guards the routes                                                                                                                                                                            | 11 modules across 7 areas                                                                                                                                                                                                     | add a screen to an area + a module key; Settings toggle and sub-tab appear automatically                                                                                                                     |
| Overview panels        | registry in `src/lib/overview/panels.ts` (key, title, icon, one-line description, `href`, default and minimum size, required modules)                                                                                                                                                           | 18 panels                                                                                                                                                                                                                     | one registry entry + a component in `src/lib/overview/panels/` + a builder in `src/lib/server/overview/`                                                                                                     |
| Calendar providers     | `CalendarProvider` (`src/lib/server/calendar/sync/provider.ts`): probe / listCalendars / pull / push                                                                                                                                                                                            | iCloud (CalDAV), Google Calendar                                                                                                                                                                                              | `registerCalendarProvider(id, label, factory, fields, hint, oauth)` — the Settings panel renders itself from `fields`                                                                                        |

## Correctness anchors

- **Import identity and dedup**: account resolution is exact across bank,
  currency and canonical account-number identity. The selected account, import
  record, transactions, counters, closing balance and deterministic
  post-processing commit in one database transaction. `transaction (accountId,
dedupFingerprint)` is unique; fingerprints prefer the bank's own reference,
  are versioned (`fingerprintVersion`), and aliases preserve dedup across
  repaired historical representations. Every original statement file is
  stored on the data volume — a parser change re-parses history instead of
  asking for seven years of exports again.
- **Transfers**: only hard evidence (the counter-account provably naming the
  other own account) pairs automatically; everything weaker is a held proposal
  that stays inside the figures until confirmed. Pairing takes a
  transaction-scoped advisory lock before transaction rows, and
  `transfer_pair_leg` gives each active leg one owner. Confirmed, filed or split
  movements are human-owned and automatic replay cannot overwrite them. A
  one-sided transfer — money sent to an own account whose statements are never
  imported — has no counterpart to pair with, so it is a person's assertion
  (`transaction.transfer_to_account_id`) rather than evidence. Both kinds are
  excluded from income and spending by one condition, `notOwnTransfer()`, applied
  at seven call sites; a site checking only one of them counts a transfer as
  spending.
- **Loans**: interest is booked per fixation period; rate, payment, day-count
  convention and accrual style are per-loan data, verified to the haléř
  against real Česká spořitelna statements.
- **Reconciliation is a gate, not a report**: a reading is graded on what the
  statement's own figures can demonstrate — a running balance carrying every
  movement, opening + rows = closing, stated credit/debit totals, a stated
  movement count — and a reading that proves nothing is refused rather than
  filed. Two properties do the work. Evidence that _contradicts_ the rows is
  fatal whatever else passed, because a failing check is information, not a
  missing one; and evidence must be independent of the rows to count, so a
  figure derived from the movements can never be used to check those same
  movements (that reduces the test to `closing === closing`, which is how OFX
  once passed a check that could not fail). A confirmed column mapping says the
  columns mean what we think and never waives the arithmetic: it lifts a
  reading whose endpoints agree but which nothing corroborates, and it cannot
  lift one nothing could check at all. The decision is taken per FILE — a
  region or sheet that read and then failed refuses the whole file, because
  filing the rest records the content hash and the corrected re-upload is then
  refused as a duplicate. `tests/acceptance/synthetic-corpus.test.ts` enforces
  reconciliation over a 294-file synthetic corpus across 24 locales and 20
  currencies, and runs in CI. The private real samples are measured by hand and
  have no suite — `docs/statement-import.md` says which figures came from where.
- **Account identity is the account's, not the document's**: a statement is
  imported into an account whose bank and currency the user stated, and that
  metadata is authoritative. A reading is labelled with the format it was read
  as whenever no adapter claimed it, so identity comes from the account number
  and from the issuer only when the file actually named one. Deriving it from
  the label refused correct account choices, merged unrelated banks sharing a
  currency, and split one account in two — importing everything twice, since
  dedup is scoped per account.
- **Import provenance**: every transaction records the method that read it, the
  proof class it was filed under and the checks that ran, so "how do we know
  this figure is right" is a query against a row rather than trust in a past
  import. A reading from pixels is recorded as such rather than as the
  assembler that shaped it, because that is the fact worth selecting on.
- **Import concurrency**: uploads are queued and read one at a time. A claim
  takes an advisory lock, a sweep joins an in-flight one instead of starting a
  second CPU-bound read, and a job orphaned by a restart is recovered. Reading
  the same file twice is the failure this prevents: the content hash is
  recorded on success, so a file wrongly recorded as imported cannot be
  re-uploaded to correct it.
- **Untrusted uploads**: an upload is checked for archive expansion and cell
  count before any parser sees it, on every path that reaches a parser — the
  column-mapping preview included, since it is reached precisely by the files
  the first check rejected.
- **Splits**: a transaction divided between categories keeps its lines summing
  exactly to the parent, same sign, at least two — enforced in one write path
  (`saveSplits`), which is one database transaction with the parent row locked
  for its duration. Lines are matched to the rows they came from by id rather
  than by position, so a split-level tag stays with its line when another line
  is removed. In-memory consumers resolve through `effectiveLines`
  (`src/lib/transactions/lines.ts`); register filtering/counting/totals use one
  equivalent database-side effective-line relation so they do not materialise
  the whole ledger. Splitting nulls the parent category, making an omitted split
  branch fail visibly as "unfiled" instead of silently using a stale category.
  A recorded loan payment nobody split by hand is two lines of that same
  relation — the interest under the transaction's own category, the principal
  under `loan-principal` — divided once at record time and read from
  `loan_event.interest_minor` by both the chart and the register, so a band and
  the list it opens cannot be two answers to one question.
- **The effective date**: a window is measured on the day the money moved, which
  is the value date where the bank printed one and the booking date otherwise.
  Cash flow, the month steppers and the register's `from`/`to`/`month` bounds,
  its ordering and its month rows all read that one expression, and it carries
  an expression index of its own; the plain booking-date index stays because
  import replay and deduplication still ask what the bank booked.
- **Rule confidence**: a rule's standing is the Wilson lower bound on its
  accepted/corrected record — conservative at low counts, never certain. A
  learned rule starts from a prior that clears the auto-file threshold and
  drops below it after a single correction; a unit test pins that pair so
  tuning either number cannot silently stop rules from filing. Only an explicit
  confirmation counts as acceptance — silence is not consent.
- **The category tree is data**: groups and categories are rows a household
  owns, keyed by a slug derived once at creation and never rewritten when a
  label is edited — rules and history point at the key, so renaming is free.
  Deleting is not: a category with dependants requires an explicit `reassignTo`,
  and transactions, split lines, suggestions and rules move to it inside one
  transaction rather than being orphaned. A catch-all sorts last in every
  ordering by definition, so it carries no sort position to disagree with.
  Every screen reads the groups from the database; nothing enumerates them in
  code.
- **Salary is one row per person per month**: a payslip states gross, a bank
  credit states net, and `salary_entry` carries both so neither has to win and a
  month evidenced twice is one row rather than two competing figures. Whichever
  arrives second fills the column the first left empty. A figure a person typed
  is flagged `overridden` and no later automatic reading overwrites it, which is
  what makes a derived entry editable at all. `salary_attribution` maps a
  counterparty key to the person it pays, by prefix with a minimum key length so
  one attribution cannot become a wildcard.
- **A property's value is a series**: `property_valuation` holds every reading
  with its date and source, and `property.value_minor` keeps meaning "the most
  recent" — every existing reader (net worth, the tiles, appreciation) is
  unchanged, and a valuation dated in the past therefore does not move today's
  figure. `property_opening` records what it cost to buy, so money-in is computed
  rather than reconstructed from transactions that predate the ledger.
- **Tax on realised gains is an estimate, and configured**: the rate is a
  setting and the holding-period exemption is a switch that is off unless a
  household turns it on. The three-year Czech time test is a fact about one
  country, not about investing, so it is data rather than arithmetic. The figure
  knows nothing about losses carried forward, other income or anything held
  outside this instance, and the screen says so.
- **No starter rules**: an install begins with the category taxonomy and
  nothing else. Every rule is earned from a correction someone made, which is
  what the confidence score claims to measure. A curated list of Czech/Polish
  merchant patterns would be wrong in both directions — dead
  weight for a household that shops elsewhere, and, because seeding would run on
  every boot, a deleted one would come back at the next restart.
- **Money over the wire**: `/api/v1` sends every amount as integer minor units
  plus a currency code, through one `money()` helper that throws on the safe
  integer boundary instead of rounding. Never floats, never formatted strings.
- **Minor units**: how many a currency has comes from the runtime's own CLDR
  data (`minorDigits`), not a table — HUF, JPY, KRW and ISK have none, KWD and
  BHD have three. Every crossing between minor units and a plain number goes
  through `toMajor` / `fromMajor`; a hardcoded hundred anywhere is a bug waiting
  for the first household that keeps money in one of those currencies.
- **Exchange rates**: a missing rate is never silently treated as one-to-one.
  One preloaded rate table selects the latest fixing on or before the value
  date. Conversion returns null for "unknown", callers preserve the major-unit
  magnitude through a named helper, and the app layout names every source or
  target currency being shown that way — the figure is allowed to be
  approximate, never quietly wrong. Legacy monetary settings store their
  authored currency so changing the household base cannot reinterpret them.
- **Rules and tags**: amount rules carry their authored currency and compare
  only like-dimensional transaction values. A rule definition, its tags and
  replay are one transaction. Tag replacement locks the owning record; totals
  use direct and split scope without duplication and omit paired own-account
  transfers just like the register they link to.
- **Broker freshness**: `broker_import_state` records the newest accepted
  report independently of current holdings. A newer zero-holding report is
  still authoritative, and a stale or partial report cannot regress holdings,
  snapshots or aggregated closed positions.
- **Revisioned settings**: high-frequency autosave data stores a global
  optimistic version and a per-page-writer revision. The first prevents a stale
  browser tab overwriting another tab; the second orders an ordinary request
  against its page-exit keepalive and makes exact retries idempotent.
- **Entity links**: every record that can be tagged, filed a document against
  or linked to a contact carries a row in the `entity` supertype, and the three
  link tables (`document_link`, `tag_link`, `contact_link`) point at that rather
  than at a table per pair. Registration is a BEFORE INSERT trigger on each
  table `ENTITY_KINDS` names, and each concrete table carries a generated
  `entity_kind` column plus a composite foreign key into `(id, kind)`, which is
  what makes a mismatched kind unrepresentable rather than merely discouraged —
  none of which Drizzle models, so `drizzle-kit push` would build a database
  without it. `DOCUMENT_TARGET_KINDS` (`src/lib/server/documents/targets.ts`) is
  the one list of the kinds a document may be filed against — people,
  properties, accounts and transactions, organisations and tax statements,
  trips, ideas, bottles and recipes among them — and every picker, filter and "what is filed here" query reads it instead of
  repeating four of them. There is no free-text subject anywhere, so a rename
  follows every document and a typo cannot mint a phantom column; catch-all
  subjects are case-insensitively unique.
- **Calendar identity**: every event has a stable key on both sides. Authored
  events keep a UUID; generated events derive one from what produced them
  (`gen:{rule}:{table}:{row}:{field}:{month}`), because they have no row and are
  recomputed each request. The remote id is a deterministic encoding of that
  key, so `calendar_sync_link` is a cache rather than the source of truth —
  losing it triggers a reconcile that re-attaches, instead of a second copy of
  every event on someone's phone. The published `.ics` feed uses the same
  keys, which are stable identifiers rather than array positions, so adding a
  loan does not renumber later events on that day.
- **Calendar merge**: the three-way merge is a pure function of
  `(base, local, remote)` with no network, database or clock, where `base` is
  the content we last successfully sent. Everything genuinely risky about
  two-way sync is decided there and is exhaustively table-tested offline. The
  content hash strips the marker and source tag we add on the way out —
  decoration reaching the hash makes every event compare as changed on every
  pass, and the resulting push loop is silent, surfacing as rate-limit
  exhaustion rather than an error. It does _not_ strip an emoji the author
  typed: that is content, and stripping it would make a rename hash identically
  and never sync.
- **Calendar convergence**: two invariants hold under any interleaving of local
  and remote edits — nothing is duplicated, and nothing deleted ever comes back.
  Both are pinned by a randomised convergence test against an in-memory
  provider. Deletions are tombstones rather than removed rows, because sync must
  tell "deleted here, push it" from "never existed"; tombstones are reaped once
  no link references them. A generated event deleted remotely is _suppressed_
  rather than re-created — the ledger does not overrule a deliberate act.
- **Calendar write-back**: a remote date move may write exactly four ledger
  fields — `loan.paymentDay`, `tenancy.endDate`, `tenancy.renewalNoticeDate`,
  `document.expiresOn` — and nothing else. `loanFixationPeriod.endDate` has a
  row and is deliberately excluded: moving it re-cuts the interest schedule,
  which is not what dragging a calendar event means. `paymentDay` is a
  day-of-month, so moving one month moves every month; that is applied and
  announced rather than silently done. Every write-back is recorded and
  surfaced in the briefing.

## Write boundaries

Page-server actions parse and validate transport data, then delegate coherent
multi-row changes to modules under `src/lib/server/<domain>/` (every domain is a
directory with an `index.ts`; there are no loose files at that level, and a test
says so). The domain function owns the
transaction, locks its parent/owner before reading dependent state, and accepts
an injectable database handle so rollback and interleaving behavior can be
tested directly. Rules, tags, splits, loans, documents, property and import all
follow this boundary.

Global locks are acquired before owner rows, and owner rows before dependent
rows. The transfer-pairing advisory lock is the outermost lock for any mutation
that replays categorisation, preventing a filer and a rule edit from taking the
same locks in opposite order. Database constraints remain the final guard for
one-owner invariants such as active transfer legs and a property's meter bill.

Filesystem uploads cannot join a PostgreSQL transaction. Routes therefore save
the file first and perform all database links in one transaction, so rollback
can leave an unreferenced file but never a partly linked financial record.
Replaceable property media removes a rejected new file; statement import
deliberately retains and logs its original when preserving the only uploaded
copy is safer than deleting it.

## Authentication

One way in, a password, granting a generation-conditional session. Sign-in
captures `person.authGeneration`; the session row is created only if that
generation is still current and the person remains active. Everything
downstream — the session cookie, `validateSession`, `locals.person` — sees
only the session.

- **Passwords** are Argon2 hashes on `person`. The column is nullable: a person
  created by an administrator has no password until they open their enrollment
  link and choose one, and `verifyPassword` returns false on a null hash rather
  than throwing.
- **Authentication generations** invalidate a sign-in that began before a
  password change or deactivation. Session writes compare the captured
  generation and active state in the same SQL statement. Enrollment consumes
  its token, writes the password and creates the session in one transaction.
- **Enrollment tokens**, **sessions** and **API tokens** all store only a
  sha256 of the value; the raw token is shown once and never persisted.
- **Changing a password ends every other session**, so a password somebody
  else learned cannot keep a session they already opened.
- **Rate limiting** is per scope and per subject, not per address alone
  (`auth/ratelimit.ts`). Sign-in attempts combine account and address budgets;
  unknown identifiers share bounded state. API tokens and enrollment keep
  separate budgets — behind a reverse proxy the whole household may share one
  address, so an address-only
  budget lets any caller shut everyone out. Set `ADDRESS_HEADER`/`XFF_DEPTH`
  only where a trusted proxy chain is the only way in.
- **API authentication** is applied once by the SvelteKit hook to the complete
  `/api` boundary — not `/api/v1`, since the sign-in redirect exempts the whole
  `/api` tree — and so is each token's access and areas. A newly added
  endpoint therefore fails closed before its handler runs — refused to a
  read-only token if it writes, and to a token limited to some areas until it is
  placed in one; endpoint files only format domain results. `/api` is exempt from
  the form-origin check because nothing under it reads a cookie: the hook does
  not look the session up for it at all.
- **Initial setup** is guarded by a singleton row claimed in the same
  transaction that creates the household. Losing concurrent requests do no
  password hashing, and one request can initialise at most twenty people.
- **Permissions** live in `auth/policy.ts` as pure functions, so the
  last-administrator invariant is tested without a database and cannot drift
  between call sites. `person.role` is exactly `admin` or `member`.
- **Deactivation** sets `deactivated_at` and drops live sessions, leaving
  credentials and password intact so reactivation is an undo. People are never
  deleted — six tables reference them.

## Where things live

- `src/lib/server/` — everything with database or network access. Directories
  only: a domain per directory, and `system/` for the plumbing none of them owns
- `src/lib/` (rest) — pure, client-safe logic (money, charts, retirement
  model, rule matching, split resolution, tax arithmetic, the Overview grid),
  unit-testable without a database
- `src/lib/icons.ts` — the icon set as SVG primitives, rendered by
  `Icon.svelte`. Authored data rather than a library or a font: nothing here
  may require a network fetch to draw. Screens and areas name their icon in the
  module registry, so no page passes one
- `src/lib/overview/` — the Overview board: `layout.ts` holds every spatial
  rule as pure functions, `panels.ts` is the registry, and the components know
  nothing about the grid they sit on. Each person's arrangement is a jsonb
  column on `person`, saved on discrete gestures and re-validated server-side
- `src/lib/errors/` — what each error screen says, as data. `states.ts` maps a
  status to a screen and falls back by class, so a status nobody wrote a page
  for still renders something a person can act on; `artwork.ts` points each one
  at its drawing in `static/error-pages/`, used as a luminance mask over the
  state's own colour so one file serves both themes.
  One `+error.svelte` at the route root catches everything, including failures
  in a layout's own load, which cannot be rendered inside that layout.
  `handleError` in `hooks.server.ts` is the boundary between the two: the stack
  goes to the log, the browser gets a reference to it and nothing more — a stack
  can name file paths and, in a query, real figures
- `src/routes/api/v1/` — the JSON API, bearer-token authed, read or read-write
  and limited by area per token, versioned in the path so a v2 can exist beside it
- `drizzle/` — ONE file, describing the schema as it is now rather than how it
  got here, run automatically at boot. Continuum has no users, so there is
  nothing to migrate from: a schema change is folded into the baseline and any
  live instance is migrated by hand from the `Upgrading` block in the
  changelog. `tests/integration/baseline-migration` enforces that there is
  exactly one file, and is where that decision gets revisited the day somebody
  else is running this.
  **`0000_baseline.sql` is generated — never edit it.** `npm run db:baseline`
  writes it from `src/lib/server/db/schema/`: drizzle-kit's tables, columns,
  indexes and foreign keys, plus everything it cannot model — triggers,
  generated columns, CHECKs, expression indexes, the `net_worth_component` view
  and seed rows — exported from the schema module that owns the tables each one
  constrains and assembled by `schema/baseline.ts`.
  `tests/unit/baseline-composition` fails when the file and the modules drift
  apart, and `assertSchemaIsCurrent` refuses at boot to serve a database missing
  any column the Drizzle schema declares
- `src/lib/scan/` — the document scanner, and the one part of this repository
  written to be lifted into another app: `core/` is pure and runs under node
  (edge detection, EXIF, HEIC, PDF assembly), `client/` is the camera, the
  capture surface and the review flow. It reaches for `Icon` and the tokens in
  `app.css` and for nothing else — no database, no server, no `$app` module —
  and `tests/unit/scan-boundaries` is what holds that
- `src/lib/server/jobs/` — the background runner both statement import and text
  extraction sit on: one worker, one advisory lock, work taken in the order it
  arrived
- `src/lib/server/documents/extract/` — reading the words out of a filed
  document so they can be searched, per page rather than per file, behind an
  OCR provider seam. It writes text into chunks and never touches a record's
  own fields
- `src/lib/server/ocr/` — what both readers need to recognise pixels at all:
  where the models are, which are on disk, and how a PDF page becomes an image.
  The statement reader and document extraction want different things back —
  word boxes and prose — and share everything before that
- `src/lib/documents/` — the archive's client-side logic and its wallet layout,
  beside `shelf-profiles.ts`, which is the registry of what each shelf is for
  and where its type list starts
- `src/routes/(app)/files/` — the one route that serves a filed document's
  bytes, behind the same read rule as everything else in the archive
- `src/lib/life/` — the part of the household that is not money: trips, the
  map, the cookbook and the shelves. `map/` is the only place in the repository
  that draws geometry, and it keeps the arithmetic out of the components —
  `projection.ts`, `labels.ts` and `foil.ts` are pure and unit-tested, so the
  Svelte files are markup over them
- `src/lib/life/reach/` — how far a car gets from a pin in a given time, opened
  from Trips. A routing server answers for points, not areas, so `grid.ts`
  chooses a grid of them, `survey.ts` asks in two passes and `contour.ts` draws
  the bands between the answers; `ev.ts` adds an electric car's charging time
  and says in its header that it is an estimate. All of it is pure and takes the
  network as an argument. The one outside question — the pin and the grid round
  it, never a name — is asked by `src/lib/server/life/drive.ts`, which paces
  every request from the instance and reads its address from
  `CONTINUUM_ROUTING_URL`, OSRM's public demo by default. The map under the
  bands is drawn from `geodata/drive.json.gz`, never from a tile server
- `geodata/` and `assets/place-icons/` — what the map is drawn from, neither of them
  source. `scripts/fetch-geodata.mjs` builds the first at image-build time from
  Natural Earth and GeoNames: country and province outlines, time-zone bands,
  continent membership, and `places.json.gz`, in which every curated place has
  already been resolved to the region the map actually draws. The second is
  committed rather than fetched, because the engravings have no upstream; it is
  the Dockerfile's last layer so a release that adds none re-pushes nothing
- `src/lib/server/life/` — the same domains server-side. Two tables answer two
  different questions and never each other's: `visit` is the only answer to
  where the household has been, and `sight_visit` the only answer to what it
  has seen. A rubbed coin over an uncoloured country is correct. A trip or an
  idea is removed by setting `removed_at`, which every read there skips and
  every write that files paper refuses, and deleted — with the documents
  attached to it alone — by the `trip-removals` boot task a minute later; that
  minute is what undo restores from, so undo brings back the same row rather
  than a copy. A payslip, or a document another record cites (a salary month,
  an import, a bill), is never deleted with it: it only loses the link
- `src/lib/health/` — the health record's pure half: the test catalogue
  (`catalogue.ts`, names in five languages, canonical units), typical ranges by
  sex and age with their sources (`reference.ts`), unit conversion (`units.ts`), name matching (`names.ts`), reading a
  report's lines into rows (`parse.ts`) and putting a row into its test's unit
  against a range (`canonical.ts`). `trend.ts` is the chart's geometry.
  `patterns.ts` runs the rules in `pattern-data.ts` (derived values,
  combinations of results, medicines and what they move) over a person's
  readings, written in the small expression language of `expr.ts`. None of
  it touches the database, so a reading can be tested from a string
- `src/lib/server/health/` — the same server-side. `labs.ts` reads a filed
  report — its text layer, or the archive's OCR chunks once that job finishes —
  and holds every row as a draft until a person confirms it; only confirmed
  rows reach a chart. Confirming is also where a name chosen by hand becomes a
  learned alias for that lab. The paper itself is an ordinary document on the
  Health shelf; `imaging.ts` keeps pictures beside it, with a PNG preview for
  the formats a browser cannot draw. `patterns.ts` feeds a person's confirmed
  readings, medicines and profile to the pattern rules on every load; nothing
  it finds is stored
- `tests/unit` — pure logic; `tests/acceptance` — the committed synthetic
  statement corpus; `tests/integration` — isolated embedded-PostgreSQL rollback
  and concurrency cases. A handful of unit tests live beside the module they
  cover as `src/**/*.test.ts`, which `vite.config.ts` also runs. There is no
  browser suite: the interface is verified by looking at it, so everything
  automation is asked to hold has to be reachable without a page — which is what
  keeps behaviour in domain modules rather than in a component
