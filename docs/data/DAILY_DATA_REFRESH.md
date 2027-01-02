# Daily metadata refresh

The refresh compares the released producer's complete source fingerprint as well as the pipeline version. Preparation and refresh share `scripts/lib/dataProducerInventory.ts`, so a normalization change cannot be skipped solely because repository heads are unchanged. Target branches resolve their own pin, artwork, reader and validator paths. The relocated and legacy layouts are supported independently. Missing or duplicate candidate files fail closed. Each commit uses the exact target branch's pin paths in its allowlist and preserves that branch's surrounding source and channel settings.

Artwork sync starts at 12:00 and 12:17 Asia/Jakarta (05:00 and 05:17 UTC). The daily metadata workflow runs at 12:07 and 12:27. Each attempt waits up to an hour for a successful [artwork sync](https://github.com/AK-RANDOM/zoot-artwork/actions/workflows/sync.yml) on main started at or after the corresponding artwork slot. A queued or running sync holds the refresh. A failed latest sync or timeout leaves the previous data active. After the check, the released main producer reads both metadata repository heads, all PRTS release-date pages, and the mirror's main head. Unchanged metadata and artwork selections skip generation and publication. An operator-normalization version change also forces preparation when upstream revisions are unchanged. Changed metadata inputs prepare the existing complete operator/Garrison package. Artwork-only changes reuse that package. No image files are downloaded by the application refresh script.

GitHub can delay or drop scheduled runs, particularly at the start of an hour; the catch-up trigger reduces that risk without changing the noon primary schedule. It is still a best-effort schedule. [GitHub schedule behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

Both the metadata producer and artwork-head lookups authenticate GitHub API requests using the job's built-in token. Credentials are restricted to the exact GitHub API origin and are never forwarded to raw game tables or PRTS. The artwork metadata-preparation step also receives that token.

When the secondary release-date feed has not yet recorded a Global launch, the producer fills the missing date from the official EN activity table using the operator's exact mapped event ID. It excludes reruns and preserves confirmed dates and maintained corrections. Availability still comes from the playable EN character table; the fallback does not enable CN-only operators.

## Updated content

- Operator roster and existing operator metadata: names, rarity, class/subclass, faction, race, gender, CN/Global availability and release dates/year groups, acquisition classification, collaboration/alter/exclusivity groups, and appearance references, as supported by the existing producer and maintained corrections.
- Default appearances and cosmetic skin records: native IDs, avatar/portrait references, localized names/brands, and source-provided skin release timestamps.
- Operator release-event records, including regional dates, event names/categories, and operator membership.
- Garrison main-story and supported side-story/Intermezzi catalogs: event names, release times, grouped stage codes (Standard/H/EX/S), limited-banner operator IDs, and helper representatives. These are the existing quick-add catalogs, not a complete database of every game mode or stage's enemies/map/mechanics.
- Existing game-data localization for EN/JP/KR/TW/CN, including operator, class, subclass, faction, race, skin, and supported event display strings.
- Package manifest, source snapshots, checksums, and branch package selections.
- The owned artwork mirror revision, covering operator/skin avatars and portraits, account avatars, UI icons, and IS squad/voucher/temporary-recruit art. The application job requires a forward revision from both branch selections and verifies the readable collections and snapshot pointer. The mirror importer validates PNG chunk CRCs, hashes, and sizes. Missing required images stop the new publication while the previous published snapshot remains available.

Image binaries stay in the separate artwork repository; application features, UI translations, hand-maintained correction rules, and user/account data are outside routine commits. The one-time client integration adds a runtime manifest reader. After that upgrade, clients check the owned manifest on image use (at most hourly), verify manifest identity and per-image hashes, and cache by image content. New mirrored images do not need another executable. Manual metadata installation also refreshes the artwork manifest. Persisted and bundled validated manifests provide offline recovery; invalid manifests or images cannot replace valid cached data. The pinned mirror revision still makes bundled build data reproducible. Older clients need that one-time application upgrade.

The mirror first prepares fresh validated metadata before selecting operator images. Before application publication, a coverage guard verifies that every required operator/default/skin image is already in the selected owned snapshot. If upstream changes between the two jobs, missing coverage blocks activation until a later successful sync. NPC images and unused provider files are excluded; operator folders and second-art names follow [the artwork conventions](../artwork/OWNED_ARTWORK.md).

Before publication, both `main` and `dev` read the candidate with their own current readers and validate it against their own selected roster. Older candidates, missing known operators/dates, incompatible packages, dirty checkouts, and mismatched feed configurations stop the run. A newer or incompatible dev dataset is never silently replaced.

The refresh running on main also reads dev. Both branches share stable pin paths and the two Node entry points `src/shared/dataPackageReader.ts` and `src/shared/dataPackageValidationNode.ts`. The implementations remain in `src/shared/data-package/`.

The generated application commits may change only four data-selection literals in `src/shared/dataPackagePin.ts` (package ID, artifact checksum, artifact size, and input-snapshot checksum), and the revision literal in `src/shared/artworkSources.ts`. The artwork repository and URL-building functions are retained from each branch. Each branch keeps its own surrounding source, configuration, and commit parent. No branch is merged or cherry-picked. The generated-artifact branch may change only the candidate's two immutable package files and preview/production channel pointers. Artwork-only updates leave the metadata pin and generated-artifact branch unchanged. Manual and automatic publication share a concurrency group.

The repository's active **Protect main** ruleset requires a successful `validate` check. For metadata changes the job first uploads only the candidate's immutable archive/snapshot to the data branch, leaving both active channels unchanged. It creates a unique temporary `codex/daily-data-*` branch from the main data-selection commit, explicitly dispatches the existing `ci.yml`, and requires a successful `validate` job for that exact commit. This runs the existing Windows CI checks only when a data selection needs changing. GitHub excludes workflow-dispatch job checks from required branch checks. After verifying the exact candidate SHA, branch, successful workflow and successful validate job, the publisher reports that verified result as a commit status named `validate`, linked to the real CI run. No status is posted for failed or skipped validation, and a status-write failure stops publication. This retains the protected branch's required check and uses neither a bypass nor an unchecked success. See [GitHub's required-check restrictions and commit-status guidance](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks).

After CI succeeds, the main pin, dev pin, and active channel commits are pushed together with `git push --atomic`, without forcing any application/data branch. If another writer advances any target branch, all active updates fail together. Previously uploaded immutable archives can remain, but active channels and application branches stay unchanged. A fresh run retries from the new heads. The unique temporary candidate branch is deleted using a lease tied to the exact candidate commit; it is retained if another writer changed it. Valid unchanged pointers are retained without timestamp-only commits. Reports are retained for seven days; large captured inputs are not uploaded as Actions artifacts.

Each repository writes only itself using its built-in `GITHUB_TOKEN`; no separately expiring personal token or cross-repository write secret is needed. The application workflow also needs `actions: write` for its existing CI dispatch and `statuses: write` to attest the verified CI result for the exact candidate commit. Its pushes do not trigger the push-based Windows release or Pages workflows. This is a data publication, not an application release or website deployment. Metadata installation still uses current manual controls; artwork manifests refresh independently. See [GitHub's token-trigger rules](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#triggering-a-workflow-from-a-workflow).

## Installation and validation

The workflow and scripts must first be reviewed and promoted to `main`; the workflow runs only from `main`. This setup is a one-time source change, separate from subsequent data-only commits. The existing ruleset's required CI check is honored; additional future branch rules could block publication. Future scheduled production data publication must be explicitly approved as part of installing this workflow, replacing per-package confirmation for this bounded automation only. The manual publisher retains its exact-package confirmation.

For manual daily refreshes, first run the artwork workflow on main. Both manual workflow modes and CLI publication require a successful main sync started within the hour before the refresh or while it waits. If the sync fails, retry it before restarting the refresh. Local read-only rehearsals remain independent.

Manual dispatch defaults to **dry run**: it checks and validates live inputs and writes an ignored report, but creates no commits and changes no remote data. Run a successful dry run before enabling normal scheduled publication. The CLI also defaults to dry run:

```text
node --experimental-transform-types scripts/daily-data-refresh.mts --dev <isolated dev checkout> --store <isolated data-feed checkout>
```

The script must reside in an isolated clean `main` checkout. Add `--push` only for approved publication. Never run it from a working checkout containing unrelated changes.

Before the one-time source upgrade lands, the existing CI workflow also provides an opt-in GitHub-hosted rehearsal:

```text
gh workflow run ci.yml --repo AK-RANDOM/zoot-dispatcher-arknights --ref dev -f daily_preflight=true
```

Its `daily-preflight` job checks out the exact candidate commit twice, names those isolated local branches main/dev, and reads the live data-feed branch. It runs the real daily script without `--push`, using a read-only repository token with checkout credentials removed. It verifies that both application HEADs and all three tracked working trees remain unchanged, then uploads `daily-check-preflight` for seven days. This rehearses the upgraded code and live dependencies; the separate branch-isolation tests verify preservation of different main/dev source. It does not prove permission to publish through branch protection; the first real scheduled publication must still pass its exact-commit CI gate.

The opt-in input defaults to false, so ordinary CI and the daily job's candidate CI do not run this additional rehearsal. The daily script reports `up-to-date`, `updates-available`, or `failed`, including unchanged and failed checks; unchanged days do not create timestamp-only commits.

Real data commits on `main` supply regular source activity under the expected monthly upstream cadence. GitHub's 60-day inactivity rule still applies if successful publication stops; upstream changes alone do not reset it. Schedules can also be delayed or dropped. Inspect failed Actions notifications and the last successful data commit if updates stop. No dummy keepalive commits are generated.
