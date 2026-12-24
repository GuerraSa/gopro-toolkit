# GoPro Toolkit

## What it is

A Tampermonkey userscript (one JavaScript file that runs inside the browser on `gopro.com`) that adds a panel to the GoPro media library: load the list of clips, filter it, then act on everything that matches.

## Who uses it

- The owner, signed in at `gopro.com` in a browser with Tampermonkey.

## In scope

- Filters by type, camera, date, filename, size, resolution, duration, HiLight tags and duplicates. All filtering happens in the browser.
- Adding every match to an existing album.
- Listing HiLight times, and an editor that adds or removes them.
- Stats, metadata export (CSV, JSON), download links for aria2, and bulk download that skips files already downloaded.
- Dry run.

## Out of scope (for now)

Things an agent must not build without asking, even if they seem useful.

- Deleting clips from the GoPro cloud (DECISIONS #10).
- Recording GoPro's network requests (DECISIONS #11).
- Creating albums: the README sends the owner to gopro.com for that.
