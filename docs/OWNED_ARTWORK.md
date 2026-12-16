# Owned artwork and runtime manifest

The public [AK-RANDOM/zoot-artwork](https://github.com/AK-RANDOM/zoot-artwork) mirror contains 4,248 validated images at the initial import: 2,294 operator/skin avatars, 1,446 portraits, 205 account avatars, 134 UI icons, 89 IS squad images, 54 IS voucher images, six IS voucher-set images, and 20 temporary-recruit images. Application-owned bundled images and fonts remain in the application source. The mirror README and per-image records retain provenance for upstream game artwork.

The mirror is human-browsable: `operators/` uses operator names, `skins/` groups images by operator and skin name, `integrated-strategies/` contains named themes/squads/vouchers, and account avatars and UI icons have their own collections. [BROWSE.md](https://github.com/AK-RANDOM/zoot-artwork/blob/main/BROWSE.md) links the collections. Only colliding source variants receive a short filename suffix; SHA-256 values belong in the inventory/cache rather than every filename.

`current.json` selects the immutable Git revision containing a validated `manifest.json` and readable images. The manifest identity hashes its schema and inventory using deterministic key order. Per-image records include checksum, byte size, readable path, and producer-only provenance. Clients request that exact revision, so later changes to a readable filename cannot corrupt an older manifest's downloads. Image cache identities remain content hashes and are reused across snapshots. Conflicting source filenames are disambiguated. Existing entries remain when upstream stops providing them; Git snapshots retain historical image versions.

## Runtime

Windows reads an atomically persisted manifest from user data or the pinned bundled manifest, then checks the owned runtime feed. The renderer uses its saved or bundled manifest and caches verified image responses by content hash. Both reject malformed identities, untrusted image paths, oversized or corrupted PNGs, and retain the last valid manifest during failures. Normal image requests refresh the manifest at most hourly; manual data installation forces a manifest refresh. Already-downloaded content remains reusable when unrelated artwork changes.

Operator, skin, profile, and IS images resolve to the owned repository. UI icons are verified and bundled from the owned mirror during build preparation. Saved histories carrying old upstream IS URLs are matched against the manifest's provenance instead of loading those upstream URLs. The current client does not contact upstream artwork providers. Upstream metadata preparation remains separate and is not mirrored by this feature.

The initial application integration needs an approved client/workflow upgrade. Older installed clients continue using their compiled source until upgraded. After the upgrade, artwork-only publication supplies new images independently of application releases; metadata still controls which operators/skins are available in the UI. The pinned mirror revision is a build fallback and provenance selection, while the runtime manifest can advance independently.

## Daily publication

Both workflows are scheduled for 12:00 Asia/Jakarta. The artwork repository's own importer checks its input sources and the released application's IS catalog. It validates all imported PNGs before publishing the manifest. The application job waits for a successful artwork sync, then prepares and validates metadata and artwork selections against both branches. Routine main/dev commits allow only the four metadata-pin values and the artwork revision value. Branches are never merged. Main's required CI runs against an isolated candidate before atomic active publication. See [daily refresh](DAILY_DATA_REFRESH.md).

The mirror runs with its own repository token; the application only reads it. A failed mirror run prevents that day's automatic application selection update and retains existing data. New sources that temporarily omit an image do not remove the owned copy. GitHub outages still affect uncached downloads; a separate repository backup is useful for recovery.

## Initial validation

- All 4,248 initial images downloaded and validated; none unavailable.
- The mirror workflow completed successfully using its own token.
- Live owned-repository requests verified manifest identity and one PNG from each image category.
- A newer skin not referenced by the old bundled metadata resolved on demand from the owned mirror; a new cache instance reused it offline without an image request.
- Automated tests cover manifest corruption/path rejection, offline recovery, artwork-only manifest changes, preserved content cache identities, independent branch commits, concurrent writers, and the CI gate.

This document records implementation and initial checks, not approval to promote application source to main or a claim that existing production clients have upgraded.
