# Sideline School

A school for American football, made for a group of friends: from never having watched a game to calling plays for both sides of the ball. 13 courses, 122 lessons, 599 questions, 104 graded decisions, 50 small tools inside the lessons, 15 drills, exams, a placement test, 368 words, 21 number tables and ten films. Games against computer coaches with an NFL-like engine, a coach who grades every call, a play designer, a call-sheet builder, questions to Claude, a class with shared snaps, votes and a weekly challenge, a live game against a friend, a weekly plan, a log for charting real games, and at the end a job interview and a contract as coordinator. The look follows the Showtime design system (`site/showtime.css` is its stylesheet, unchanged).

It is a plain static site without a framework: open `site/index.html` in a browser, and the school works, also without internet. This is a hobby project for learning. It has nothing to do with the NFL or its teams.

## Get the Mac app

**[Download Sideline School](https://github.com/cnbville/sideline-school/releases/latest/download/Sideline-School.dmg)** (macOS 13 or newer, Apple silicon and Intel)

1. Open the file and drag Sideline School into Applications. If an older one is there, replace it. Your progress stays.
2. Open it. Apple has not checked this app, so macOS stops it the first time. Go to System Settings > Privacy & Security, scroll down and press **Open Anyway**. This is needed only once.

You only do this one time. From then on the app updates itself.

## Updates

Every push to `main` becomes a new version. GitHub tests it, builds it, tries it on a Mac and releases it, which takes about five minutes. The installed apps look for a new version when they start, when you come back to their window, and every 15 minutes while they are open. When nobody is in the middle of something, the new version is simply there. Otherwise an **Update** button shows up at the top, and the switch comes with the next page. Progress stays.

- **A fix is out, but not on your Mac yet?** Sideline School > Check for Updates…
- **A push went wrong?** Revert it with another push. Apps only move forward, so the reverted state goes out as a new version.
- **Did it go out?** The [Actions](https://github.com/cnbville/sideline-school/actions) page shows every step, and [Releases](https://github.com/cnbville/sideline-school/releases) every version. If a test fails, nothing is released.
- **Who can change the app?** Everybody who can push here, because the apps run what is released here. So keep two-factor login on for every account with access.

`VERSION` holds the first two numbers of the version, and the third one counts by itself. A change that only touches `.md` files makes no release. How the app works inside is in [mac/README.md](mac/README.md).

## Folders

| Folder | What is in it |
| --- | --- |
| `site/` | The finished site. `site/content/` is made from `content/`, everything else is changed here |
| `content/` | The lessons as text, one file per course, plus words, number tables, films and the interview |
| `tools/` | Format description, build step, tests, and in `data/` the scripts that computed the numbers from NFL play data |
| `mac/` | The Mac app, which updates itself |
| `.github/workflows/` | What GitHub does with a push: test, build, try on Macs, release (`release.yml`), more kinds of Mac (`macs.yml`), every page in the real Safari (`safari.yml`), every page of the app as it is painted on the screen (`painted.yml`), every rule of the look and every page in the Safari of October 2024, and the school used with mouse and keyboard in three engines of 2023 and 2024 (`old.yml`), films of buttons under the real pointer (`film.yml`), and after a release an installed app that has to pick it up by itself (`arrives.yml`) |

## What is where in `site/js/`

| File | What it does |
| --- | --- |
| `plays.js`, `tracks.js`, `fits.js` | Formations, plays, coverages; where everybody runs; what beats what, and why |
| `units.js` | Special teams: kickoffs, punts, field goals, blocks, fakes and onside kicks for all 22 players |
| `everyman.js` | What each of the 22 men does on any play against any defense, in words (the playbook, the defense pages and the tool `one-job` use it) |
| `data.js`, `drives.js`, `model.js`, `endgame.js` | Numbers from NFL plays; expected points, chance to win, the outcome of a play; the last two minutes |
| `game.js`, `coach.js` | Rules, clock, computer coaches; grades and reasons for every call |
| `league.js`, `season.js` | A season with the Geese: teams, schedule, film, scouting report, practice plan, table, playoffs; the pages of it (Ida's lines are in `content/season.js`) |
| `own.js`, `duel.js` | Plays the student draws; the rules of a game between two people |
| `field.js`, `snaps.js`, `signals.js`, `chart.js` | The drawn field, one snap told and reviewed, the referee, charts |
| `ui.js`, `store.js`, `paper.js` | Icons, messages, scoreboard; progress, plan and notebook, on the device and on claude.ai; PDFs and pictures |
| `lesson.js`, `drills.js`, `widgets*.js` | Lessons and exams, drills and today's five, the small tools. `lesson.js` also links the football words in everything that a page says to explain something (`SAYS` lists where) |
| `games.js`, `lobby.js` | The games with report and review, the Play page |
| `designer.js`, `sheet.js`, `tools.js` | Play designer, call sheet, the page with both |
| `cards.js` | Eight pages to print. Their tables are in `site/content/cards.js`, made by `tools/build-cards.js` |
| `scout.js` | The report on you: how often they guess your next call, what gives you away, your answers; and the team that calls what you call |
| `search.js`, `news.js` | Search across the school; the row "New in the school" on the home page (new cards go to the top, with the version they come with) |
| `class.js`, `live.js` | Shared snaps, plays and sheets, votes, weekly challenge; the game against a friend |
| `ask.js`, `voice.js`, `watch.js` | Questions to Claude, the voice, the films |
| `vocab.js` | The drill "Know the words", made from the glossary. The same file is in the poker school |
| `who.js` | Who is who: a tap on a player in a picture says who he is, and the first three courses list everybody under a picture |
| `listen.js` | Lessons read out loud: turns a lesson into passages, says downs, scores and times the way people do, waits at questions. The same file is in the poker school |
| `plan.js`, `gamelog.js` | Weekly plan, charting a real game on TV |
| `job.js` | The interview and the contract |
| `update.js`, `desk.js` | What the page shows about updates in the Mac app (the same file is in the poker school); installing the online school as an app from the Claude app |
| `app.js` | Pages, navigation, Home, Courses, Library, You |

The first five rows are the engine. Those files also run in Node, without a page: `require("./site/js/game.js")`.

## Change a lesson

1. Edit `content/<course>.txt`. The format is described in `tools/FORMAT.md`.
2. `npm run build` checks everything and writes `site/content/`. It needs Node and no packages.

## Where the numbers come from

NFL play-by-play 2021 to 2026 (nflverse), participation data 2023 to 2025, and charting by FTN Data via nflverse. The school's model reproduces expected points and the chance to win from those plays. The scripts are in `tools/data/`, with the results in `tools/data/NUMBERS.md`. Run them from this folder, for example `python3 tools/data/facts1.py`. They read the downloaded files from a folder `nfl-data/`, which is not included (get the files from github.com/nflverse/nflverse-data; `load.py` turns them into the form the others read). `calib.js` rewrites `site/js/data.js`, so run it only on purpose.

Simulated games come close to real ones: 46 to 51 points a game (NFL 46), 40 to 45% on third down (40). From every yard line inside the 20 a run scores as often as in 28,000 real runs, and each distance on third down is made within 3 points of the real rate. Drives of the computer coaches that reach the 20 end in a touchdown a little too often (about 64%, NFL 58%): they pick their plays well, and they go for it on 4th & 2 or 3 near the goal more often than real coaches.

## Tests

```
npm install && npx playwright install chromium   # once
npm test                                         # the quick part, about a minute
npm run test:all                                 # everything, about seven minutes
tools/test.sh 3                                  # one part of the list
```

The list is `tools/tests.txt`. A test that fails gets a second try on its own, because a busy computer can be too slow for one. To run a single one, start the school with `npm start` (http://localhost:8099) and call the test by hand:

```
node tools/t/pages.js                  # every page on computer, phone and small phone: errors, dead links, too wide, a text at the edge of the window (also --part=1/3)
node tools/t/rules.js site webkit      # every rule of the look, put to a browser: does it know it? PLAYWRIGHT=<folder of playwright@1.48.2> asks the Safari of October 2024
node tools/t/clicks.js 40 1 [phone]    # random clicks on the pages around the games and lessons, and whether the line of every slider ends at its knob
node tools/t/links.js                  # linked words open the meaning they have in that sentence
node tools/t/parts.js                  # code that asks a missing part of the page for its buttons, on every page
node tools/t/boxes.js air phone        # text that does not fit its box, is cut off or touches another one, on every page, in every drill and lesson check (also desk window tablet narrow small, --part=1/3)
node tools/t/buttons.js states         # every button on every page in every state (under the mouse, pressed, chosen, switched off) and on the way there, dark and light: can its text be read? clicks = the same after random clicks
node tools/t/answers.js --seed=1       # the next question comes onto the screen with all its answers, on a small phone and in the smallest window of the Mac app
node tools/t/online.js                 # the link of the online school, and that nothing private is in the source
node tools/t/update.js                 # updates in the Mac app: what the page shows, and when it switches
node tools/t/who.js                    # the help for somebody who has never seen a game
node tools/t/newcomer.js               # football words that explain themselves on every page, and today's five about nothing but what was learned
node tools/t/early.js                  # no question and no decision uses a football word before a lesson has mentioned it
node tools/t/new13.js                  # course 13, its four tools, search and the news row
node tools/t/habits.js                 # the report on you, and the game against yourself
node tools/t/cards.js                  # the printed cards as files, and whether their tables fit the engine
node tools/monkey.js full 40 [phone]   # random calls in a game: drive two off def full cup week any mirror
node tools/t/season.js all 1 [phone]   # whole seasons by clicking: off def both all, with reloads in between
node tools/t/scouting.js 20 1         # the scouting questions of 20 seasons: three answers each, and the habit really is what stands out
node tools/t/league.js 40 1            # computer coaches against each other, compared with the NFL
node tools/t/playbook.js               # draw a play, put it on a call sheet, call it in a game
node tools/t/ask.js                    # the coach, with a stand-in for Claude
node tools/t/class.js                  # three people: shared snaps, votes, weekly challenge, a slow connection and none
node tools/t/saves.js                  # hundreds of quick changes on bad connections: none is lost, none is there twice
node tools/t/live.js play              # game against a friend (also: look end away time one bad)
node tools/t/plan.js                   # weekly plan, also over New Year
node tools/t/paper.js                  # contract and call sheet as files (run with LC_ALL=C.UTF-8)
node tools/t/snaps.js 30               # the snaps of the job interview
node tools/t/listen.js site            # lessons read out loud, with stand-ins for the voices (tools/voices.js), also with: phone
node tools/t/odd.js 25 1               # odd situations by the hundred: rules, coach and computer teams (needs no server)
node tools/t/back.js site              # going back to the place you left, skip button, headings, also with: phone
node tools/t/press.js site             # type into a field, then press a button straight away: no press gets lost
node tools/t/desk.js                   # installing as an app, with a stand-in for the Claude app
node tools/t/webkit.js site out/safari 1280x900 [learn,draw,two,files,voice,pages]   # on a Mac, in the real Safari. On Linux: xvfb-run -a in front (needs webkit2gtk-driver)
tools/older.sh 2.44 xvfb-run -a node tools/t/webkit.js site   # the same on Linux with the WebKit of spring 2024. 2.40 is the one of August 2023, like macOS 13 with Safari 16.6, and 2.46 the one of December 2024
python3 mac/build.py && python3 mac/test.py   # on a Mac: build the app and try it. Your own progress is left alone
python3 mac/build.py && python3 mac/painted.py   # on a Mac: every page of the app, and whether each text is really painted. ENGINE=folder does it in an older web engine (npx playwright@1.48.2 install webkit, the one of October 2024)
python3 mac/build.py && python3 mac/film.py   # on a Mac: films of single buttons while the pointer comes, presses and goes (no test, somebody has to look)
```

GitHub runs the last four on its Macs: Safari and the pages after a change, the app with macOS 15 and 26, Apple silicon and Intel, and the films for a branch `film/...` or by hand. Its Macs are set to "Reduce motion", so the last two take that answer away from the school: most people see it move. `tools/pages.js` is the list of pages for the tests that open them all.

Not tried at all: an iPhone, a real screen reader, real answers from Claude, the real voice of the online school, and several real accounts in one class.

## Online version

The class, the live game on two screens and the answers from Claude need claude.ai, where the school runs as an artifact. That page is private, so its address is not in this repository, and it must stay out (`tools/t/online.js` looks for it). In the Mac app a student pastes the link once on the Class page, and it stays on that device.

The online page does not follow this repository by itself. To update it, publish every changed file of `site/` under its own path.

The page declares these capabilities. They stay set when files change:

- `db`: for each of `class`, `posts`, `votes`, `weekly`, `tables` and `live` the two rules `{"path":"X","read":"view","write":"owner"}` and `{"path":"X/{self}","write":"interact"}`. Everybody in the class reads, each person writes only their own document. Progress is at `data/users/<id>/progress`, the notebook at `data/users/<id>/notebook` and the season at `data/users/<id>/season`, which only that student can read.
- `user` with the scope `profile`: names and pictures in the class.
- `sample`: questions to Claude. Each person allows it once, and it counts toward their own Claude usage.
- `tts`: the voice of the films. Where it does not exist the captions run alone.
- `downloads`: saving the contract and the call sheet as a file.
- `desktop`: installing the page as an app from the Claude app on a computer.

Without them the school still works and keeps progress in the browser. To save online and to play with the others, a friend has to be invited as an editor. An editor can also change the school. In the live game the calls are sealed until both have called. The device that opens a game runs it, and the other one can take over when it goes silent.

## Sources and licenses

- NFL play-by-play 2021 to 2026: [nflverse](https://github.com/nflverse/nflverse-data), CC BY 4.0.
- Participation data 2023 to 2025 and charting: FTN Data via nflverse, CC BY-SA 4.0. The tables computed from it (in `site/js/data.js`, `content/numbers.js` and `tools/data/NUMBERS.md`) carry the same license.
- The history in course 13 names its sources in the school, under Library > Sources.
- The font Archivo: SIL Open Font License, see `mac/fonts/OFL.txt`.
- The Gulls, Hammers, Foxes, Moles, Herons, Goats, Drifters and Geese are invented, and so are their coaches.
