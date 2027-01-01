# Architecture

## Goals

- Windows-first Electron desktop application.
- Standard squad generation and Draft gameplay work completely offline once operator data/assets are present.
- Operator data and artwork have bundled fallbacks and can be updated independently from application releases.
- Draft behavior is defined by Rulebooks; Standard Draft is the simplest built-in Rulebook, not a separate execution engine.
- Persistent renderer state has one versioned migration boundary.
- The renderer never receives unrestricted Node.js or filesystem access.

## Process boundaries

### Main process

`src/main` owns native desktop capabilities:

- Electron window lifecycle.
- Filesystem/application-data access.
- Runtime operator-data activation, staging, and rollback.
- Operator avatar/portrait synchronization.
- Network-backed update checks and downloads.
- IPC handlers exposed to the renderer through preload.

Renderer-supplied IPC arguments are validated in the main process before service calls. External window requests are denied inside Electron; only explicit `http:` and `https:` URLs may be handed to `shell.openExternal()`.

### Preload

`src/preload/index.ts` is the only bridge between renderer code and Electron/native APIs. It exposes the narrow `DesktopApi` contract from `src/shared/platform/desktop.ts`.

IPC channel names are centralized in `src/shared/platform/desktopIpc.ts` and shared by main and preload instead of duplicating string literals.

### Renderer

The React shell in `src/renderer/src/app/App.tsx` composes feature pages. Electron provides the preload API. The website installs `platform/browser/browserApi.ts` at the same boundary. Browser components use this API and shared domain modules without importing native services.

| Directory under `src/renderer/src/features` | Responsibility                                                                |
| ------------------------------------------- | ----------------------------------------------------------------------------- |
| `dispatch/standard`                         | Standard and Chain generation, locks, rerolls, constraints and saved presets  |
| `dispatch/draft`                            | Rulebook selection, actions, confirmations, session state and finalization    |
| `dispatch/garrison`                         | Event stages, assignments, dispatch and saved working copies                  |
| `dispatch/is-starter`                       | Themes, vouchers, difficulty, Hope and recruitment                            |
| `daily-challenge`                           | Stage lookup, monthly feeds, calendar eligibility and completion              |
| `operators`                                 | Operator eligibility, filters and Curate                                      |
| `history`                                   | Recorded runs, including text and image sharing through the shared components |
| `settings`                                  | Account, gameplay, presentation, data updates and application information     |

`hooks/useOperatorDataset.ts` coordinates loading, update checks and installation. Shared components under `components` present cards, filters, account state and exports.

### Shared domain

`src/shared` contains framework-independent types and domain logic. It must remain usable by unit tests without Electron.

The shared owners include these modules.

- `draft/` owns session actions, economy, offers and configuration. `draft/draftRulebook.ts` exposes the schema APIs in `rulebook/`. `draft/draftRulebookExecution.ts` resolves the runtime inputs.
- `operators/`, `squad/`, `garrison/` and `is-starter/` own their respective models and algorithms. `stages/` maps regional event codes to stable identities.
- `data-pipeline/` produces metadata. `data-package/` owns the package contract, validation, distribution and client lifecycle.
- `platform/desktopIpc.ts` defines IPC channels and main-process validation. `artwork/` owns manifest and artwork identity rules.

## Draft execution

All Draft sessions use one execution path:

```text
Selected Draft Rulebook
        ↓
resolveDraftRulebookExecution()
        ↓
effective pool + configuration + interactions + identity
        ↓
useDraftSession()
        ↓
DraftSessionView
```

`STANDARD_DRAFT_RULEBOOK` goes through this same path. The picker exposes five built-ins. Old economy selections map to their 1.10.1 successors when loaded. History retains the original Rulebook and resolved prices. The three hidden Legacy definitions live in test fixtures. Older library entries keep their saved profile IDs. Execution copies linked prices into each configuration before applying operator overrides. Missing custom profiles produce a validation error.

The execution identity includes the Rulebook execution identity, effective operator pool, and target squad size. Changing any of those resets the Draft session rather than allowing stale state to cross configurations.

### Rulebook pool sources

Rulebooks support three pool sources:

- **Inherit Global Pool** — uses the already-resolved app-wide Global Pool.
- **Global Pool + Rulebook Restrictions** — can only restrict the current Global Pool.
- **Rulebook Pool** — resolves eligibility from the installed dataset and intentionally ignores Global Pool exclusions.

### Rulebook domain organization

`src/shared/rulebook/` separates the Rulebook domain into semantic modules:

```text
rulebook/
├─ types.ts
├─ defaults.ts
├─ validation.ts
├─ serialization.ts
├─ selectors.ts
├─ resolution.ts
└─ migrations.ts
```

`draftRulebook.ts` re-exports the stable public API so consumers do not depend on internal file layout.

Selector semantics are centralized in `rulebook/selectors.ts`. Runtime matching, editor selector catalogs/defaults, structural selector validation, and portability reference inspection use the same selector knowledge.

The current portable Rulebook schema is **v4**. `rulebook/migrations.ts` upgrades earlier documents. `draft/draftRulebookPortability.ts` inspects imports against the operator dataset and reports compatibility problems. Pricing CSV uses `operator_id,base_cost` and supports merge and replace after validation.

The current Dispatch UI selects Rulebooks and runs Draft sessions. File import, serialization and compatibility checks are domain APIs. The persisted library retains imported and local documents, including incomplete edits. Use the existing validation and migration functions when adding authoring controls.

## Renderer persistence

`src/renderer/src/persistence/rendererPersistence.ts` is the single versioned renderer persistence boundary. It owns normalization/default handling and migration from the earlier fragmented local-storage keys.

The root stores operator preferences and exclusions, presets, history, saved Garrisons, Daily completion, theme and appearance choices, warning dismissals, Draft confirmation settings, Rulebook selection, library entries and pricing profiles. Account snapshots have a separate schema and storage key.

Rulebook library metadata is stored beside each document:

```text
RulebookLibraryEntry
├─ document
├─ origin: built-in | local | imported
└─ editor metadata
```

Persistence accepts an editable Rulebook when its structure can be recovered. Validate the document before execution or export. Reject malformed entries individually so the remaining library stays usable.

Standard results are captured only after successful generation by `StandardSquadHistoryRecorder`. Full rolls start a new run; slot and batch rerolls replace that run's latest result and increment its reroll count. Clearing a squad or unmounting Standard ends tracking without deleting history. Keep controls do not write history. The current Standard UI has no manual replacement action; the recorder supports an explicit edit capture for a future caller without adding one here.

History v1 keeps the latest 20 entries per mode, ordered by run creation time. Each entry owns a JSON snapshot of ordered members with fallback names/class/rarity, effective pool IDs, setup name, app/data provenance, and account/Curate eligibility settings. Standard snapshots also retain user constraints and Keep protection. Chain entries include exhaustion and retain the chain's original data/eligibility context. Snapshots describe the latest result, not every earlier reroll, and do not promise deterministic replay.

`useDraftSession` sends successful starts and all terminal transitions to `DraftSquadHistoryRecorder`. The recorder freezes the Rulebook, resolved configuration, pool labels and provenance at start, then writes once at automatic completion or manual finalization. Resetting or abandoning an active Draft writes nothing. Finalized entries include partial/empty rosters, final economy/capacity/completion reason, and the complete offer/action log. Capture occurs in committed event handlers rather than state updater functions or render effects, so React rerenders do not duplicate entries.

`HistoryPage` is a separate tab with Standard, Draft and IS Starter filters. It shows a simple list of squad cards with a setup label, timestamp, operator thumbnails, and the existing text/PNG share button on each card. There is no selection/detail pane, constraints list, or action log in this browser. Stored names, classes and rarities override current labels; current metadata supplies artwork only, with synthetic fallback operators when IDs are missing. No browsing or sharing action mutates an active squad.

`ISOpeningSquadHistoryRecorder` in `isStarterHistory.ts` stores successful complete openings, including temporary recruits and the theme/squad/voucher/Hope share context. The difficulty label remains optional in stored snapshots for compatibility and is not displayed in history. IS history cards show the rolled squad icon, voucher-set card, then the three operators, and display starting Hope. History cards wrap at a compact width. Full rolls create entries; completed manual selections and slot rerolls update the current entry. Randomize All captures the newly chosen squad and vouchers directly rather than reading stale React state. Clear resets tracking without deleting entries. All four construction modes share the same toolbar Clear control. Draft reset never finalizes an unfinished run; Garrison preserves the stage table and supports undo.

History uses the existing renderer root with its own nested schema version. Older roots default to empty history; malformed entries are rejected individually without checking against the currently installed operator dataset. There is no active-run restoration. Storage failure follows the existing best-effort persistence behavior and cannot prevent squad generation. Browser and Windows storage remain independent.

## Operator data lifecycle

One source-selected, validated package contains the roster and ten CN/Global × EN/JP/KR/TW/CN Garrison catalogs. Windows and website builds embed the exact package selected in `dataPackagePin.ts`, plus application/data provenance. `npm run data:update` installs that immutable selection and prepares UI icons; it does not rebuild metadata from moving upstream sources.

At runtime, `dataPackageClient.ts` owns the roster and catalogs together. It reads valid local data without source-table requests, checks a preview or production pointer on request, and validates the complete gzip artifact before saving/activating it. Shared pure validation plus WebCrypto checks identity, compatibility, every payload hash and content. Failed updates retain the active package; corrupt current caches can recover from the previous package or the bundle.

Windows `dataPackageRepository.ts` stages/flushes/renames a complete current/previous record on the configured user-data volume. Browser `browserDataPackage.ts` commits that record atomically in a separate IndexedDB database. Newer legacy Windows metadata stays a labelled read-only bridge until a complete package replaces it; user preferences, account snapshots, Rulebooks and saved Garrisons are untouched. `operatorDataService.ts` and `garrisonEventCatalogService.ts` delegate metadata reads to the same client. Artwork remains independently cached/downloaded.

`dataPackageProducer.ts` alone fetches and normalizes metadata using pinned shared inputs from `dataPackageInputs.ts`. It reuses `operatorDataPipeline.ts`, existing localization/catalog helpers and the maintained `dataCorrections.ts` registry. `build-data-package.mts` supports live capture and network-forbidden replay from frozen evidence. Producer inputs are separate from the small client artifact.

`dataPackageDistribution.ts` validates immutable artifact publication and channel advancement/rollback. The build installer consumes an exact source pin; application readers follow their build-selected channel only for manual updates. Source evidence stays archived with each immutable version. Metadata identity has no artwork-provider revision dependency.

See [DATA_PACKAGE.md](../data/DATA_PACKAGE.md), [DATA_PACKAGE_PRODUCER.md](../data/DATA_PACKAGE_PRODUCER.md), [DATA_PACKAGE_DELIVERY.md](../data/DATA_PACKAGE_DELIVERY.md) and [DATA_PACKAGE_READERS.md](../data/DATA_PACKAGE_READERS.md) for contracts and verification. See the [release checklist](../release/VERIFICATION.md) for build and channel verification.

## Styling organization

Renderer styles are organized by semantic responsibility rather than implementation iteration:

- `styles.css` — base renderer/application styles.
- `DraftPage.css` — Draft session presentation.
- `OperatorsPage.css` — release/source/global-pool controls.
- `StandardPage.css` — Standard Squad/preset/slot editor controls.
- `PresentationPreferences.css` — portrait presentation and display-option styling.
- `RendererTheme.css` — shared rarity/theme and final layout refinements.
- `OperatorFilters.css` — subclass/race/faction filter UI.
- Component-specific styles remain with their corresponding feature where appropriate.

New styling should be added to the semantic feature/component owner rather than creating chronology-based `iteration*.css` files.

## Security baseline

The Electron window keeps these settings intact:

- `contextIsolation: true`
- `nodeIntegration: false`
- `sandbox: true`

Additional boundary rules:

- Main/preload use the shared IPC channel contract.
- Main-process IPC handlers validate renderer-supplied identifiers/enums before service calls.
- Renderer code has no arbitrary filesystem access.
- Renderer-created windows are denied.
- `shell.openExternal()` is limited to `http:` and `https:` URLs.

## Testing and change boundaries

Pure domain logic belongs under `src/shared` so it can be exercised without Electron. Refactors should preserve public facades and behavior while moving ownership boundaries; schema or gameplay behavior changes should be deliberate, separately reviewed changes rather than incidental consequences of file movement.

## Renderer state ownership

Feature pages compose presentation components and session hooks. Standard separates configuration, presets, reroll planning and Chain pool presentation. Garrison separates the working copy, saved library, event selection and stage actions. IS Starter separates configuration, roster state and recruitment actions. The session hooks coordinate those modules and retain their state across page navigation.

`app/useDispatcherApp.tsx` coordinates the dataset, filters and feature inputs. `app/useAppNavigation.tsx` owns route handling and the guards for unfinished work. The existing retained-page boundaries control visibility and suspended effects.

`persistence/rendererPersistence.ts` remains the public persistence interface. Its implementation has four owners.

| Module                            | Responsibility                                                               |
| --------------------------------- | ---------------------------------------------------------------------------- |
| `rendererPersistenceTypes.ts`     | Shared types, storage key and schema version                                 |
| `rendererPersistenceMigration.ts` | Normalization and legacy migration                                           |
| `rendererPersistenceStorage.ts`   | Storage access, cached snapshots, external storage events and rebased writes |
| `rendererPersistenceSelectors.ts` | Field reads and updates                                                      |

Keep the single migration boundary and detached public reads when adding stored fields. Cross-tab updates rebase against the latest serialized state before writing.

Draft projection and committed actions share `src/shared/draft/actionUsage.ts` for action counts and round resets. Economy, offer generation and continuation decisions remain with their existing domain owners. `ConfirmationActions` shares confirmation and cancellation controls used by named-input and Draft confirmation dialogs, including disabled confirmation and focus behavior.

## Regression checks and solver budgets

Run `npm run data:update` and `npm run data:validate` to prepare and check the pinned package before a clean build. Run `npm run lint`, `npm test` and `npm run benchmark` before packaging. The Electron build runs both TypeScript targets and the web build runs the renderer check. The standalone `npm run typecheck` remains available. CI runs benchmarks after the tests. Windows release packaging uses the checked Electron build.

The benchmark runs 100 deterministic seeds per case. Five synthetic pools exercise static/random and dynamic/deficit search, including contradictory exclusivity and narrow slots. The prepared roster exercises the actual Standard and Chain entry points with broad, bounded, final-twelve and eleven-operator pools. Successful draws must satisfy size, uniqueness, membership, bounds where configured, and ordered replay. An undersized pool must return a specific infeasibility error. A timeout fails the test.

Draft imports each built-in Rulebook and resolves it against a Global roster with deterministic ownership exclusions. Each timed sample starts a session and commits four actions, including a first reroll where enabled. Check the offers, preflight decisions, projected balances, picks and pity through replay. Premium offer counts use the 142 signed 1.10.1 Strict overrides and rarity defaults and a base price of at least 40 across all Rulebooks. The counts describe this fixture and action policy. They are not target probabilities.

Garrison tests dispatch with 36 operators across two stages and 360 across twenty. Stage restrictions overlap with previously assigned operators. Each sample manually adds a duplicate, changes stage order and verifies that conflict resolution keeps the first assignment without modifying the original.

IS Starter times Randomize All with each strategy, alternating regions and cycling themes and difficulty breakpoints. Replay verifies the complete opening. Check voucher classes, conflicts and Hope accounting, then keep two operators and generate the third outside the timed interval.

Each line reports nearest-rank P1/P10/P25/P50/P75/P90/P99 in milliseconds and a short digest of ordered outcomes. Timings exclude verification and replay. P90 must stay below 125 ms and P99 below 750 ms, using the interactive search retry and overall deadlines as regression budgets. Compare digests on the same prepared roster. Investigate changes before accepting a new baseline, especially changes in seed consumption, operator ordering, eligibility or exclusivity. Avoid competing builds while comparing latency.

Use Node 24 and a clean `npm ci` for packaging. The scoped overrides in `package.json` pin the affected archive, matching and version utilities used by electron-builder and node-gyp. When updating those tools, review each parent dependency range and remove pins that are no longer needed. Check `npm ls --all` and `npm audit`, then build the website and the Windows portable executable. Launch the packaged app with a disposable profile and verify the bundled data and native window behavior.
