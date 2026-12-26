# The Mac app, and how it updates itself

The app is a window with the Mac's own web engine around the site, and an updater. It works without internet. The only thing it ever asks for on the network is whether there is a newer release here on GitHub; it sends nothing about the person who uses it.

| File | What it is |
| --- | --- |
| `school.json` | Everything that belongs to this school: name, id, address, repository, the menu "Go". And the level of the app, see below |
| `main.m` | The app. `main.m`, `build.py`, `test.py`, `arrive.py`, the workflows `release.yml`, `macs.yml` and `arrives.yml`, and `site/js/update.js` are the same files in the poker school (cnbville/showdown-poker). Change them in both |
| `build.py` | Builds the app, the .dmg, the .zip, `school.pack` and `update.json` |
| `test.py` | Tries the finished app on a real Mac, with a small server in the place of GitHub |
| `arrive.py` | After a release: installs the version before it on one of GitHub's Macs and waits until it shows the new one |
| `painted.py` | A walk through every page in the finished app on a real Mac: each text has to be on the screen. The web engine of a Mac can leave out parts of a page without an error. GitHub does it whenever a stylesheet changes (`painted.yml`). Started by hand, it also does it in an engine of October 2024, the time of Safari 18.2 (`ENGINE`, see `test.py`), and `tools/pictures.py` takes the pictures out of its log. It comes from the blackjack school (cnbville/showdown-21) |
| `film.py` | Films single buttons with normal movement while the real pointer comes, presses and goes. GitHub's Macs are set to "Reduce motion", so no other test sees that a text turns soft or jumps. Push a branch `film/...` or start `film.yml` by hand, then `tools/pictures.py` and `tools/reel.py` make one picture of all frames. The idea comes from the blackjack school |
| `icon.html`, `icon.js`, `icon.png` | The icon. `node mac/icon.js` draws the page as the picture |
| `DS_Store`, `dsstore.py` | How the window of the disk image looks |
| `fonts/` | Archivo, so that the school looks right without internet. SIL Open Font License, see `fonts/OFL.txt` |

## How an update travels

1. A push to `main` starts `.github/workflows/release.yml`. It tests the site, builds the app on a Mac, tries it there (`test.py`) and makes a release with four files whose names never change: `Sideline-School.dmg`, `Sideline-School.zip`, `school.pack` and `update.json`.
2. The app reads `https://github.com/<repository>/releases/latest/download/update.json`. It holds the number of the newest version, and the size and SHA-256 of the files.
3. When that version is newer, the app fetches `school.pack`: the whole site in one compressed file, under a megabyte. It checks size and SHA-256, keeps it in `~/Library/Application Support/<id>/` and shows it, at once when nobody has touched the page, otherwise with the next page (`site/js/update.js`).
4. A version has 20 seconds to show its first page once it is in the window. If it does not, the app goes back to the last good one and leaves the bad one alone. When a page changes its address in the very moment of the switch, the web engine can forget the new version without a word. So the page waits until its address has been still for a moment, and the app asks again until the new version is there.
5. Changes to the app itself are rare. Whoever downloads the .dmg from then on has them. For the apps that are already installed, raise "level" in `school.json` by one, but only when they need the change: then the app fetches the .zip as well, checks its signature and puts it in its own place. The new app runs from the next start on. Where that is not possible, for example when it was started from the disk image, the You page offers the download. An app that could not be put in its place is not tried again.

Progress belongs to the `id` and the `address` in `school.json`, so those two must never change. The web engine saves it, and the app keeps a second copy (`progress.json` in the folder above), because on macOS 15 the web engine can lose the last session when the app is quit and opened again right away.

The site must keep working in an older app: a school gets new pages within minutes, and the app around them perhaps only at the next start. So a page has to ask whether something in the app is there before it uses it.

There is no signing key. The apps trust what GitHub serves for this repository over https. A key would have to be kept in the same GitHub account, so it would add nothing. The app is signed "ad hoc", without an account at Apple, so the first start needs "Open Anyway".

## What the page and the app say to each other

| From the page | Meaning |
| --- | --- |
| `webkit.messageHandlers.update.postMessage("started")` | The first page is up, so this version works |
| `"look"`, `"use"`, `"download"` | Look for a new version, switch to the one that is ready, open the download in the browser |
| `"note …"` | A line for the log |
| `webkit.messageHandlers.keep.postMessage({ name, data })` | Save a file, with the data in base64. The app asks where, and answers `Paper.kept("kept")`, `"declined"` or `"no"` |

The app calls `Update.show({ version, date, ready, busy, looked, failed, skipped, app, updated })` whenever something changes.

## Look into a problem

`open -n --stderr /tmp/school.txt "/Applications/Sideline School.app"` writes down what the app does: which version it shows, what it finds on GitHub, and errors on the page.

`python3 mac/build.py && python3 mac/test.py` builds and tries everything on your own Mac (it needs Apple's command line tools). The test uses a copy with an id of its own and leaves your progress alone.
