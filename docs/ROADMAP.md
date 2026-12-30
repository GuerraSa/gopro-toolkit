# Roadmap

Phases in order. Build only what the current phase needs. Tick an item when it's merged, with a sub-bullet saying when and where (pull request, DECISIONS numbers).

## Before the template (done)
- [x] Filters, stats, export, download, albums, HiLights and duplicates in one panel (v1.4.0)
  - 2026-11-20
- [x] README, MIT license, and updates from this repo's releases (v1.4.0)
  - 2026-11-20
- [x] Delete and the request recorder removed (v1.5.0)
  - 2026-11-20
- [x] HiLight times fixed, safer retries, album failures shown as errors (v1.5.0)
  - 2026-11-20
- [x] `test.js` for the duplicate and HiLight filters (v1.5.0)
  - 2026-11-20

## Phase 0 — Set up (2026-12-24)
- [x] `scripts/checks.sh` runs the project's checks (`node test.js`)
- [x] The branch `adopt-template` is merged into `main`
- [x] The ruleset is on (`scripts/setup-github.sh`, DECISIONS #2): `main` takes pull requests only
- [ ] CI passes on a pull request (`docs/CI.md`)

**Done when:** a pull request goes through both reviews and CI and is merged.

## Phase 1 — Tests for the actions
Today `test.js` covers the duplicate, HiLight, date, filename, size, resolution and duration filters, CSV export, downloads, Add to Album, HiLight time conversion and the HiLight Editor's Dry run and one-clip test rules.
- [x] Add to Album: skips clips already there, retries a failed save once without adding a clip twice, stops when GoPro's reply lacks a new clip
  - 2026-12-29: it also stops when a reply doesn't show what the album holds
- [x] Download: skips files downloaded earlier, and remembers new ones after Stop
  - #6
- [x] The other filters: date, filename, size, resolution, duration
  - 2026-12-30
- [x] The CSV export
  - 2026-12-30

**Done when:** `test.js` covers each with fake replies instead of GoPro's, and each test fails when its code is broken on purpose.

## Phase 2 — Releases from a version tag
The AliExpress and Facebook toolkits have a `release.yml`; this repo has none.
- [ ] A pushed tag `vX.Y.Z` checks `@version` and `VERSION`, runs `test.js` and publishes the release with the script attached
- [ ] The README's Development section says how to release

**Done when:** the owner has pushed a tag and Tampermonkey offers the update.
