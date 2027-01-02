# Owned artwork and runtime manifest

The public [AK-RANDOM/zoot-artwork](https://github.com/AK-RANDOM/zoot-artwork) mirror contains app-referenced operator/default/skin art, account avatars, UI icons, and Integrated Strategies art. Its current manifest and browse index record the exact inventory. The mirror also archives 23 locally bundled app images; fonts remain in the application source. Source records retain upstream provenance.

Each operator has one exact-name folder, such as `operators/Kal'tsit Esperanta/`. Defaults use `portrait_e0.png` / `avatar_e0.png` and the available e1/e2 phases. Shared E0/E1 appearances resolve to one file. Skins use lowercase names separated by underscores. Explicitly declared second arts use `portrait_the_legend_seeker#2.png` (and matching avatars). Non-English skin names are preserved when English is unavailable. NPCs and unreferenced provider images are excluded. [BROWSE.md](https://github.com/AK-RANDOM/zoot-artwork/blob/main/BROWSE.md) links each collection and operator.

`current.json` selects the immutable Git revision containing a validated `manifest.json` and readable images. The manifest identity hashes its schema, inventory, and optional skin-variant mapping using deterministic key order. Per-image records include checksum, byte size, readable path, and producer-only provenance. Clients request that exact revision, so later changes to a readable filename cannot corrupt an older manifest's downloads. Image cache identities remain content hashes and are reused across snapshots. Conflicting filenames fail validation. Removed app references are pruned from the current inventory; Git snapshots retain historical images. Missing required images fail publication.

## Runtime

Windows reads an atomically persisted manifest from user data or the pinned bundled manifest, then checks the owned runtime feed. The renderer uses its saved or bundled manifest and caches verified image responses by content hash. Both reject malformed identities, untrusted image paths, oversized or corrupted PNGs, and retain the last valid manifest during failures. Normal image requests refresh the manifest at most hourly; manual data installation forces a manifest refresh. Already-downloaded content remains reusable when unrelated artwork changes.

Operator, skin, profile, and IS images resolve to the owned repository. UI icons are verified and bundled from the owned mirror during build preparation. Saved histories carrying old upstream IS URLs are matched against the manifest's provenance instead of loading those upstream URLs. The current client does not contact upstream artwork providers. Upstream metadata preparation remains separate and is not mirrored by this feature.

The initial application integration needs an approved client/workflow upgrade. Older installed clients continue using their compiled source until upgraded. After the upgrade, artwork-only publication supplies new images independently of application releases; metadata still controls which operators/skins are available in the UI. The pinned mirror revision is a build fallback and provenance selection, while the runtime manifest can advance independently.

## Daily publication

Both workflows retain their primary 12:00 Asia/Jakarta schedule and have a 12:17 catch-up trigger. The artwork repository first builds fresh validated metadata with the released main producer, then selects only referenced appearances, UI icons and IS assets. Source-declared alternate arts for known skins are mapped in the manifest; the appearance picker exposes them as #2 choices and both browser and Windows fetch them on demand. It validates all imported PNGs before publishing the manifest. The application job waits for a successful artwork sync, then prepares and validates metadata and artwork selections against both branches. A coverage check blocks publication if newer metadata requires an image not yet mirrored. Routine main/dev commits allow only the four metadata-pin values and the artwork revision value. Branches are never merged. Main's required CI runs against an isolated candidate before atomic active publication. See [daily refresh](../data/DAILY_DATA_REFRESH.md).

The mirror runs with its own repository token; the application only reads it. A failed mirror run prevents that day's automatic application selection update and retains existing data. Missing required source images fail the new publication while the previous snapshot remains active. GitHub outages still affect uncached downloads; a separate repository backup is useful for recovery.

## Initial validation

- Strict selection is rebuilt from validated metadata; all selected PNGs are checked for checksum, size, and CRC integrity.
- The mirror workflow completed successfully using its own token.
- Live owned-repository requests verified manifest identity and one PNG from each image category.
- A newer skin not referenced by the old bundled metadata resolved on demand from the owned mirror; a new cache instance reused it offline without an image request.
- Automated tests cover manifest corruption/path rejection, offline recovery, artwork-only manifest changes, preserved content cache identities, independent branch commits, concurrent writers, and the CI gate.

This document records implementation and initial checks, not approval to promote application source to main or a claim that existing production clients have upgraded.
