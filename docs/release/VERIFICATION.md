# Release verification

## Local candidate

Use a clean `dev` checkout with Node 24. Keep the real account, artwork and portable profiles separate from smoke tests. Record the exact application commit, stage pin and artwork revision in the release evidence.

```sh
npm ci
npm run data:update
npm run data:validate
npm run lint
npm test
npm run benchmark
npm run build:web
node --experimental-transform-types scripts/verification/check-build.mts --web dist/web
```

Run `npm run stages:check` with the pinned stages and artwork checkouts available. Use `npm run preview:web -- --host 127.0.0.1` for review. On Windows, `npm run build:win` refreshes data, checks both TypeScript targets, builds Electron and packages the portable executable with publication disabled.

Use a new directory for each portable smoke test. Copy the executable into it, set `ELECTRON_SMOKE_TEST=1` and set `AKR_SMOKE_REPORT` to an absolute path for a new JSON file. For the raw build, also set `PORTABLE_EXECUTABLE_DIR` to the disposable directory. Launch the executable, wait for exit code zero and clear these variables before interactive testing.

Run the following from the matching application checkout, replacing the report path with the one from that launch.

```sh
node --experimental-transform-types scripts/verification/check-build.mts --windows path/to/report.json --web dist/web
```

The verifier compares both builds to the clean checkout and pinned package. It checks the website's revision files and installed data bytes, the Windows version, packaged status, bundled data origin, roster count, artwork identity and every region/locale event count. A clean `main` build must use production. Other branches must use preview. Regenerate the bundle after any commit change.

## Functional checks

- Use fresh and retained profiles on Windows and the website. Verify the ten Garrison catalogues, offline startup of the installed Windows app, valid saved packages and recovery from a corrupt update.
- Run Standard and Chain, reroll a slot and a batch, keep operators and reload History. Exercise a Draft with budget changes, a saved Garrison with conflicts and each IS Starter strategy. Compare the ordered benchmark outcomes on the same roster.
- Verify Curate, exclusions, account reconciliation with synthetic snapshots, Rulebook and price round trips, text sharing and PNG export. Verify per-tab changes and the native save, discard and cancel choices.
- Check Settings in Rhodes, ZOOT and Stronghold at desktop and mobile widths. Open a Daily Challenge, verify the server reset boundary and completion, then check the same month disconnected. Reject stale revisions and preserve a good download after a failed update.
- Check a cached portrait and a never-loaded stage map with the network disabled. A missing image must leave the rest of the page usable. Reconnect and verify the map and zoom. The browser still needs the application shell to load. An uncached first visit requires connectivity.

## Deployment order

1. Check both remote branch tips and the current artwork and data pins. Re-run checks if a scheduled refresh moved either branch. Verify the artwork importer supports both source layouts before the Dispatcher switch. Keep the coordinated branch update outside an active daily refresh. The previous flat-layout refresher cannot update a grouped checkout.
2. Verify the release version and the proposed commits with the project owner. A push to `dev` can publish a Windows prerelease. Include `[dev only]` in the tip commit message to run build checks without publishing that prerelease. A push to `main` can publish a stable Windows release. Obtain explicit approval for the exact promotion. Keep draft calendars and editor data out of public repositories.
3. Verify the Windows workflow and its `windows-build-provenance.json` against the approved application commit. Confirm the downloadable executable starts with an isolated profile and matches the report. If a version tag was already used, check the commit-specific build tag.
4. Dispatch the root Pages workflow for every approved release. This repository's website workflow validates the build and uploads a preview. The root Pages repository owns production deployment.

```sh
gh workflow run pages.yml --repo zoot-dispatcher/zoot-dispatcher.github.io --ref main
```

Wait for success. Check the [published revision](https://zoot-dispatcher.github.io/source-revision.txt) and [website build marker](https://zoot-dispatcher.github.io/operator-data/data-package-build.json). Match both application commits to Windows and verify the production channel, package ID, decoded artifact digest and artwork ID. Retain the legacy redirect and browser storage access.

## Worker and recovery boundaries

The root website uses the separately configured account endpoint. Check `VITE_WEB_ACCOUNT_API_ORIGIN` in the build environment and the allowed website origin in the Worker configuration. Verify both Wrangler configurations locally with `deploy --dry-run` after building the site. The API-only configuration is `wrangler.account.jsonc`. The combined hosting configuration is `wrangler.jsonc`. Deploying either is a separate operation.

If a source marker, channel or digest disagrees, retain the previous verified release and investigate the checkout and pins before retrying. Keep immutable packages and artwork available to installed clients. Use the [data delivery procedure](../data/DATA_PACKAGE_DELIVERY.md) for a separately approved channel change.
