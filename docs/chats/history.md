# History

What was merged or built, one paragraph each, newest first: pull request, DECISIONS numbers, and how it was checked. `NEXT.md` stays short by moving its finished items here.

**Phase 1 tests (2026-12-30).** `test.js` now covers the date, filename, size, resolution and duration filters, plus CSV column order, escaping and empty lists. The download test from #6 already covers skipping earlier downloads and remembering completed files after Stop. Exposing `itemsToCsv` to the tests leaves the script's browser behaviour unchanged.

**Dry run covers the HiLight Editor (2026-12-29, not released):** with Dry run ticked the editor previews clips but adds, removes and tests nothing, and says why. Adding a tag now needs the whole one-clip test to have passed, the removal too, as DECISIONS #13 asks. A removal counts when the tag is gone, even if GoPro's list is slow or its reply was lost. Done by aihub, with the last point from code-review. Checked in `test.js` with a fake page. Not tried on the live site.

**Add to Album can't drop clips already in the album (2026-12-29, not released):** a save replaces the album's whole clip list, so it now stops when GoPro's reply has no valid list or change time, when the check for clips already there gives no answer, when the reply to a save lacks any clip that was sent, or when it is for another album. A save GoPro accepted is never sent again. Started by aihub. Checked in `test.js` with fake replies: undoing each change makes a test fail. Not tried on the live site.

**Project template added (2026-12-24, #1):** added to an existing project: AGENTS.md, the agents, the docs, TODO.md, `scripts/checks.sh` (it runs `node test.js`) and `checks.yml` (DECISIONS #1 to #9). The GitLab and own-runner files were left out. No change to the userscript.

**Before the template (2026-11-20):** both versions in one day, pushed straight to `main`. v1.4.0: the script, README, license and updates from this repo's releases. v1.5.0: Delete and the request recorder removed, HiLight times always milliseconds, saves retried only on HTTP 429, album failures shown as errors, `test.js` added.
