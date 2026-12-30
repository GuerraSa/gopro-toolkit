# Start here

Last updated: 2026-12-30. **Where we are:** v1.5.0 is the latest version, with every feature in the README. Phase 1 test coverage is complete.

**Next:**

1. The open items in `TODO.md`.
2. Confirm CI passes on a pull request to finish Phase 0 in `docs/ROADMAP.md`.
3. Phase 2 in `docs/ROADMAP.md` covers releases from a version tag.

How we got here, newest first: `docs/chats/history.md`, and each chat's report in `docs/chats/`.

## Waiting on the owner

- HiLight editing: with Dry run off, open the editor on a clip you don't mind experimenting with and press "Test editing on this clip". The code marks the add and remove requests as unverified (DECISIONS #13); note here whether it worked.

## Due

Nothing.

## Known problems

- v1.5.0: Add to Album saves the album's whole clip list. If GoPro's reply lacks that list, clips already in the album can be dropped from it (the clips themselves stay in the library). Fixed for the next version.
- The script uses GoPro's private web requests. A change at GoPro can break it, and `scripts/checks.sh` can't see that.
- v1.5.0: Dry run doesn't cover the HiLight Editor. Fixed for the next version.
