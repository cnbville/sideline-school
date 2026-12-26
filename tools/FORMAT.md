# How lessons are written

Every course is one text file in `content/`. `node tools/build-content.js` checks all of them and writes `site/content/*.js`. It stops with the file and line when something is wrong: an unknown play, a question without exactly one right answer, a lesson that does not exist.

## A course

```
# id | Title | Level
tagline: one line for the card
about: two or three sentences

## lesson-id | Title | minutes
sum: one sentence
goals: a | b | c
```

After the lesson head every line is one block. An empty line does nothing.

| Line | What it becomes |
| --- | --- |
| `L: text` | The opening paragraph, larger |
| `text` | A paragraph. `**bold**` works everywhere |
| `H: text` | A heading |
| `- text` | A list item |
| `1. Title :: text` | A numbered step |
| `T(tip) Title :: text` | A box: `tip`, `warn`, `rule` (Remember) or `ex` (Example) |
| `D: Term = meaning` | A word with its meaning. Words from `glossary.txt` are linked in the text by themselves |
| `TABLE: head \| head` | A table. Rows follow as `\| a \| b`, then `cap: text`. The last cell of a row must not be empty |
| `F: {field} :: caption` | A drawn play (see below) |
| `FF: {field} Label :: caption` | The same, small. Several in a row stand side by side |
| `W: widget-id {options}` | A small tool. The ids are in `site/js/widgets*.js`, some options below |
| `B: Title \| unit \| label=value;note \| ...` | A bar chart, then `cap: source` |
| `SIT: ... :: caption` | A scoreboard (see below) |
| `X: name = expression :: line ;; line` | A formula, worked out line by line. Write ×, ÷ and −, with a space on both sides |
| `Q: question \| wrong \| *right \| wrong :: why` | A question inside the lesson. A `[sit]` or `{field}` may stand before the question |
| `C: ...` | The same for the check at the end, 3 to 6 per lesson. The exam draws from these |
| `S: id \| Title \| off \| difficulty` | A graded decision of the course (`off`, `def` or `head`) |
| `SPOT: Title \| off` | A decision inside a lesson |

A decision goes on with these lines:

```
sit: 2 6:40 10-10 4&2 @44
field: {play:"mesh", call:"c1"}
story: what is going on
+ the best call :: why
~ a fine call :: why
- a mistake :: why
```

## A situation

`quarter clock you-them down&distance @yards to timeouts [def]`

- `2 8:15 7-3 1&10 @70 to 3-3`: second quarter, 8:15 left, you lead 7 to 3, first and ten, 70 yards to the end zone (your own 30), three timeouts each.
- `[def]` at the end: the other team has the ball, and the yards are theirs.
- `4 7:30 20-28 try to 3-3`: the try after a touchdown.

## Options of the tools

Most tools need none. These start with a choice of yours:

- `one-job {play:"power", call:"c3", man:"o:RB"}`: one of the 22 men and his job. `man` is `o:` for the offense or `d:` for the defense and the position (`o:RB`, `d:M`, `d:CBL`). `plays:[...]` and `calls:[...]` limit the choice.
- `matching {}`: the rule that turns quarters into man to man after the snap. Not the same as `match`, where one team sends players and the other one answers.
- `system {}`, `languages {}`, `argument {}`: build a system, one play in three languages, 30 ideas in turn (course 13).

Course 13 also uses formations and plays that are drawn but never called: `form:"singlewing"`, `"tform"`, `"split"`, `"bone"`; `play:"swpower"`, `"tdive"`, `"sweep"`, `"triple"`; and the fronts `call:"f62"`, `"f52"`, `"f46"`. They are in `OLDF`, `OLDP` and `OLDD` in `site/js/plays.js`.

## A kick

A picture with `unit` shows special teams instead of a play. The kicking team is always the light one and kicks up the screen.

`{unit:"punt", vs:"single", ret:"left", at:44, gain:12, hang:4.6}`

- `unit`: `kickoff`, `punt`, `fg` (field goal or extra point) or `onside`.
- `vs`: for a punt `return` (two men on each gunner), `single`, `block`, `safe`; for a field goal `block`, `safe`.
- `ret`: `mid`, `left`, `right`, `fair`, `touchback`, `down` (the kicking team stops the ball) or `none`. `gain`: yards of the return.
- `at`: where a punt comes down, in yards from the line; for a kickoff the yard line of the receiving team. `x`: yards to the side.
- `out`: `blocked`, `good`, `wide`, or a fake: `run`, `pass`. `roll:true`: the kick bounces first. `los`: the own yard line of the kick.
- `mark`, `tags`, `text`, `lines` and `hide` work as in a drawn play.

## A drawn play

`{play:"mesh", call:"c1", togo:7, los:62}`. Plays, formations and coverages are listed in `site/js/plays.js`.

| Key | Meaning |
| --- | --- |
| `play` or `form` | A play, or only the formation |
| `call`, `show` | The coverage, and the one they pretend to play |
| `los`, `togo` | Yards from the offense's own goal line, yards to go |
| `base`, `press`, `odd` | Bigger men in the box, corners up close, three-man line |
| `flip` | Mirrored |
| `to`, `at`, `routes`, `alt`, `late` | Who gets the ball, where men stand, other routes |
| `out` | How it ends: `{kind:"complete", to:"Y", gain:8}` |
| `mark`, `markSide`, `dim`, `names`, `text`, `lines` | Circles, quiet players, labels, words and lines on the field |
| `view` | `"wide"`, `"near"`, `"box"` or `{x0,x1,y0,y1}` |
| `hide` | Any of `"zones"`, `"man"`, `"routes"`, `"keep"` |
| `nooff`, `nodef`, `norush`, `nolos`, `even`, `quiz`, `still` | Leave something out, or show it without giving the answer away |

Defenders: `DE NT DT CB N W M S J FS SS LB DB`. Offense: `X H Y Z RB FB QB`.

## Other files in `content/`

- `glossary.txt`: `Term = meaning`, one per line, or `Term | other name = meaning`. A line with `# group` starts a new group of words. The box with a meaning also names the lesson that teaches the word: the first one that has it in a list of words, in bold or as its title. Where that is the wrong one, end the line with `@lesson-id`.
- `numbers.js`: the tables of the Library, each with its source.
- `watch.js`: the ten films. Each scene is a play with words, a question or a picture.
- `interview.js`: questions, answers and the contract.

## House rules

- Success on a play: 40% of the yards on first down, 60% on second, all of them on third and fourth.
- Every number is published (with its source), computed from NFL play data, or marked as the school's own model. Do not write numbers from memory.
- Rules are those of the 2026 season.
- Coaches, officials and readers are "they". Short sentences, no slogans.
