# Sideline School

A school for American football: a static site in `site/`, the lesson texts in `content/`, and a Mac app that updates itself from the releases of this repository. Start with `README.md`. Before you write lessons, read `tools/FORMAT.md`.

## How a change reaches people
1. Change the texts in `content/`, the rest in `site/`.
2. `npm run build`, then `npm test`. After larger changes `npm run test:all`.
3. Push to `main`. GitHub tests it, builds the Mac app, tries it on a Mac and makes a release. Every installed app fetches it by itself. To try something on GitHub's Macs without a release, push it to a branch `try/...`.
4. The online school on claude.ai does not follow by itself. Publish the changed files of `site/` there too.

## Rules
- This repository is public. No names of real students, no link of the online school, no keys. `tools/t/online.js` looks for that.
- Never rename what progress hangs on: the storage keys that start with `sideline-`, the address `sideline://localhost/` and the app's id `school.sideline.mac`. People would lose their progress.
- The installed app can be older than the pages in it. A page has to ask whether something in the app is there before it uses it (`mac/README.md`).
- No CSS columns with glass cards in them: Safari does not draw the second column.
- No blur behind anything (`backdrop-filter`). A Mac with macOS 15.2 painted every glass button on a glass panel solid white, with light text on it (it fits bugs.webkit.org 282581). GitHub's Macs never show that, so no test there can prove it gone. `site/school.css` takes the blur of the Showtime parts away, `tools/t/pages.js` looks for a new one.
- The Mac app uses the web engine of the Mac it runs on, and a Mac without updates keeps an old one. Use nothing that is newer than Safari 18.2 without a second way. A browser leaves out what it does not know without a word: `tools/t/rules.js` puts every rule of the look to the Safari of October 2024 (`old.yml`).
- No color with a channel of `00` or `ff` in a `color-mix` (`#ffd60a` was one). The Safari of spring 2024 never finishes mixing it, and the page is dead. `tools/t/rules.js` looks at the colors that get mixed, `tools/older.sh 2.44` runs the school in such an engine.
- No `var()` in a `::backdrop`: before Safari 17.4 it does nothing there. Write the color itself, for both looks.
- Sliders are drawn by the school (`school.css`), because an older Safari shows next to nothing. A script that draws one calls `UI.along(input)`, one that moves it uses `UI.slideTo(input, value)`.
- A canvas that becomes a file needs `willReadFrequently: true`. Without it the file is empty on a Mac without a graphics chip.
- The look follows the Showtime design system. `site/showtime.css` is its stylesheet: use its parts, do not edit it.
- One class name, one use. Put new style rules under the page they belong to. A name that was used twice once squeezed every drill into a narrow strip, and one that was changed in the page but not in the code let a tool take over all buttons. `tools/t/boxes.js` and `tools/t/parts.js` find both.
- Texts: short friendly sentences, digits for numbers, no dashes between thoughts, no hype. Coaches, officials and readers are "they".
- Never invent a statistic. Every number is computed from NFL plays or has a source, and says so. Rules are those of the 2026 season: check the kickoff, the clock and the dates every spring.
- A call is graded by how it does against the likely defenses, not by its result.
