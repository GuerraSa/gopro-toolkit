# Start here

Last updated: 2026-12-24. **Where we are:** v1.5.0 is the latest version, with every feature in the README. The project template was added on branch `adopt-template`; it is not merged yet.

**Next:**

1. The owner reviews and merges the `adopt-template` branch, then runs `scripts/setup-github.sh`.
2. The first item in `TODO.md`: Dry run in the HiLight Editor.
3. Phase 1 in `docs/ROADMAP.md`.

How we got here, newest first: `docs/chats/history.md`, and each chat's report in `docs/chats/`.

## Waiting on the owner

- HiLight editing: open the editor on a clip you don't mind experimenting with and press "Test editing on this clip". The code marks the add and remove requests as unverified (DECISIONS #13); note here whether it worked.

## Due

Nothing.

## Known problems

- The script uses GoPro's private web requests. A change at GoPro can break it, and `scripts/checks.sh` can't see that.
- Until the first `TODO.md` item is fixed, Dry run doesn't cover the HiLight Editor.
