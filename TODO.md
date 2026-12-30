# TODO

Small open items: bugs and requests that aren't in a phase of `docs/ROADMAP.md` yet, most important first. `aihub workflow --auto` does the first unchecked one, so each is a task an agent can finish alone: a short line, with where in the code and "Done when:" indented below it. What waits on the owner goes in `docs/chats/NEXT.md` instead.

- [ ] Leave the clip token out of the CSV and JSON exports, if it opens a clip
  Where: gopro-toolkit.user.js:901 (`CSV_HEADERS`) and the JSON export, which saves the raw item. Nothing else uses the token. If GoPro accepts it without a sign-in, a shared export opens private clips. Found by reading the code; whether the token works alone was not checked.
  Done when: the owner has checked one token in a signed-out browser; if it works, neither export has it and a test covers both.
- [x] Make the HiLight Editor respect Dry run
  Where: gopro-toolkit.user.js:1677, 1690 and 1702 (`hlAdd`, `hlRemove`, `hlTest`). Dry run is only read in `runAction` (line 1546), and the editor doesn't go through it. With Dry run ticked, adding, removing or testing a tag still changes the clip in the cloud, though the README says a dry run changes nothing. Read in the code, not reproduced.
  Done when: with Dry run ticked the editor can preview clips but sends no add or remove request, its status line says why, and a test covers the check.
- [ ] Warn when the library list comes back incomplete
  Where: gopro-toolkit.user.js:1036 (`fetchLibrary`). An empty page before the last one ends the loop, and the partial list is reported as "Library loaded". Exports, downloads and album adds then miss clips. Reproduced in Node with fake replies: page 2 of 5 empty gave a successful load with only page 1's clips.
  Done when: in a test, an empty page 2 of 5 logs a warning that names the page instead of the success line, and a normal load still logs success.
- [ ] Show when the library was really loaded
  Where: gopro-toolkit.user.js:1461 (`updateUI`). The "loaded" time is the current time, so it changes with every filter change. `core.loadedAt` is set at line 1022 but never shown. Read in the code, not reproduced.
  Done when: the status line shows `core.loadedAt`, and it stays the same when a filter changes.
- [ ] State the HiLight limits in the README
  Where: README.md, "Features". It says "List HiLights" covers every matching clip. The code reads the first 300 (gopro-toolkit.user.js:1289), and the editor lists the first 500 (line 1649).
  Done when: the README gives both limits.
