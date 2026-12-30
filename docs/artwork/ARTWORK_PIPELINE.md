# Shared operator artwork handling

The [owned mirror](OWNED_ARTWORK.md) supplies operator artwork through a validated manifest. Browser and Windows clients share promotion order, outfit keys, variant selection and filenames. Storage is platform-specific. Build preparation is separate from developer image downloads.

## Inventory and identities

`artwork.ts` enumerates normal avatars, E1/E2 portraits, default appearance avatars, outfit portraits and outfit avatars. A source key contains repository, exact artwork revision, source directory and filename. All references to that same source share one cache/download operation, including Medic Amiya's existing filename override. Legacy filenames and promotion fallbacks remain supported.

`artworkInventory.ts` creates an `artwork-inventory.json` with its own identity, policy version, source revision, references and metadata-package linkage. The metadata-package ID is excluded from artwork identity; generated timestamps and unrelated metadata revisions do not change it. Changing only `artworkSources.ts` does not change the metadata build selection. Build preparation writes the inventory and artwork identity beside the metadata/build markers; web outputs also include `artwork-revision.txt`.

The logical image reference resolves to a readable path in the manifest snapshot. The app and developer commands key downloaded bytes by content digest. Legacy PNGs can satisfy a request when their digest matches. Bulk downloads also include declared variants of referenced outfits.

## One download/cache policy

`ArtworkCache` serves native individual and bulk requests. The shared downloader bounds responses to 24 MiB, checks complete PNG chunk structure and CRCs, retries transient/invalid responses up to three times, and distinguishes unavailable HTTP 404/410 responses from failures. It writes a unique temporary file, flushes/closes it and renames it only after validation and a cancellation check. Failed writes/downloads leave existing valid images available.

Concurrent requests for the same source share a job. Cancellation removes only the requesting subscriber; an on-screen request can finish while a bulk subscriber cancels. Bulk downloading uses at most six jobs at once and reports completed, downloaded, reused, unavailable and failed counts. Resume checks saved files before downloading. The memory cache is bounded separately from the durable disk cache.

New downloaded files live under `operator-data/shared-artwork/<source-key-hash>.png`. Existing `images`, `portraits`, `appearance-avatars`, `skin-portraits` and `skin-avatars` folders are consulted without moving, overwriting or deleting their files. Cached fallback portraits are checked before attempting a network request. The native data URL cache holds at most 32 entries and 32 MiB of estimated string storage. Concurrent icon requests share a read by bundled path. Only successful reads remain cached.

Browsers store validated PNG responses in Cache Storage under `zoot-artwork-v1`. The renderer shares pending reads by SHA-256. Use `watchArtwork` for each consumer and return its cleanup from the effect. Unmounted or suspended views release their claims. Only idle URLs are eligible for eviction, with a limit of 32 entries and 32 MiB of encoded blobs. The bounds exclude visible images, decoded pixels, pending reads and persistent storage. Eviction runs after awaiting consumers can claim a URL. Browser storage quotas and clearing site data can affect offline availability.

Full downloads run only when explicitly requested. Clearing artwork removes the five old artwork categories and the new shared category, after application-level active-download/display guards; metadata, preferences, account snapshots, Rulebooks and saved Garrisons stay outside that deletion boundary. Windows packaging excludes all operator image categories.

## Developer commands

```powershell
npm run data:artwork
npm run data:images
npm run data:portraits
node --experimental-transform-types scripts/validate-portrait-coverage.mts
node --experimental-transform-types scripts/artwork/download-artwork.mts --cache .tmp/artwork --kind avatar
```

The commands read the prepared package and validated snapshot. The checker accepts the same `--cache <directory>` argument and checks local E1 and E2 availability using runtime fallback order without fetching images. An absent E2 candidate can be normal for an operator with a single promotion image. The old portrait script delegates to the same downloader.

## Verification boundary

Automated checks cover source-identity deduplication, legacy/Amiya aliases, PNG corruption/truncation, missing assets versus failures, concurrent individual/bulk calls, subscriber cancellation, bulk cancellation/resume, disk-write failure and cache reuse after restart. The existing metadata/data-reader checks remain separate.
