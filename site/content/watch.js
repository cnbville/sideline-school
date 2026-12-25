/* A copy of content/watch.js. Change it there, not here. */
/* The films. A film: plays (the situation, what is drawn, what came out) and steps (one thought each).
   A step: p the play, to the moment it runs to (seconds, or "hand", "throw", "catch", "sack", "end"), from where it starts,
   say or ask + opts + right + why, f what the picture points at, s what changes on the scoreboard, fig big numbers, list short words. */
(function () {
"use strict";
// "1 9:12 0-0 1&10 @60 to 3-3": quarter, clock, score, down, yards to the end zone, timeouts
const sit = t => { const [q, c, sc, d, y, , to] = t.split(" "), n = x => x.split(/[-&:]/).map(Number), k = n(c), a = n(d); return { q: +q, clock: k[0] * 60 + k[1], score: n(sc), down: a[0], dist: a[1], yl: +y.slice(1), to: n(to) }; };
const run = (play, call, gain, o) => ({ play, call, out: { kind: "run", gain, ...(gain >= 90 ? { td: true } : {}) }, ...o }), pass = (play, call, to, gain, o) => ({ play, call, to, out: { kind: "complete", to, gain }, ...o }), miss = (play, call, to, o) => ({ play, call, to, out: { kind: "incomplete", to }, ...o });
const OL = ["LT", "LG", "C", "RG", "RT"], BARE = { hide: ["zones", "man"], norush: 1 };

window.School.watch = [
/* ------------------------------------------------------------------ 1 */
{ id: "first-drive", course: "zero", lesson: "zero-drive", title: "Your first drive", line: "From your own 40 to the end zone, one play at a time", art: "stick", min: 4, them: "Gulls",
  keep: ["Four tries for 10 yards, then four new ones", "Third down decides most drives", "An incomplete pass costs a try and stops the clock"],
  plays: [
    { s: sit("1 9:12 0-0 1&10 @60 to 3-3"), f: run("iz", "c3", 4, { ...BARE, view: "wide" }), r: "Run for 4 yards" },
    { s: sit("1 8:34 0-0 2&6 @56 to 3-3"), f: miss("slants", "c2", "X", BARE), r: "Incomplete pass" },
    { s: sit("1 8:29 0-0 3&6 @56 to 3-3"), f: pass("stick", "c3", "Y", 8, BARE), r: "Pass for 8 yards, first down" },
    { s: sit("1 7:51 0-0 1&10 @48 to 3-3"), f: pass("boot", "c3", "H", 29, BARE), r: "Fake run, pass for 29 yards" },
    { s: sit("1 7:08 0-0 1&10 @19 to 3-3"), f: pass("flood", "c3", "H", 19, BARE), r: "Touchdown" }
  ],
  steps: [
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "This is one whole drive, told slowly. The light circles are the offense. That is your team, and it wants to move up the picture." },
    { p: 0, f: { hide: ["zones", "man", "routes"], dim: ["o"] }, say: "The dark squares are the defense. They want to stop you long before you reach the top." },
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "The ball lies on the blue line. The yellow line is 10 yards farther. Get there within four tries, and you earn four new ones.", fig: [["4", "tries"], ["10", "yards"]] },
    { p: 0, to: "end", say: "First try. Everybody calls it first down. You run: the back takes the ball and follows his blockers for 4 yards." },
    { p: 1, f: { hide: ["zones", "man", "routes"] }, ask: "You needed 10 yards and got 4. What does the screen say now?", opts: ["1st & 6", "2nd & 6", "2nd & 10"], right: 1, why: "It is your second try, and 6 yards are still missing." },
    { p: 1, to: "end", say: "Second down, a quick pass. The ball falls to the ground, so nothing counts. No yards, and the clock stops." },
    { p: 2, f: { hide: ["zones", "man", "routes"] }, say: "Third and 6. This is the play that decides most drives. Make it, and you keep the ball. Miss it, and you will probably kick it away." },
    { p: 2, ask: "Where should the ball go?", opts: ["As deep as possible", "Short, just past the yellow line", "Straight up the middle on a run"], right: 1, why: "You need 6 yards, and the rushers are there in less than 3 seconds. A short pass past the line is enough." },
    { p: 2, to: "end", f: { mark: ["Y"], markSide: "o" }, say: "The quarterback throws early. Your tight end turns around, catches it and falls forward. 8 yards. First down, and four new tries." },
    { p: 3, to: 1, say: "Now a trick. The line moves sideways, and the quarterback holds the ball out to his back. It looks like a run.", v: .4 },
    { p: 3, to: "catch", say: "But he keeps it and turns the other way. The defenders ran forward to stop a run that never came. Behind them a receiver is alone." },
    { p: 3, to: "end", say: "29 yards. Coaches call that an explosive play. A drive without one scores only about 16 times in 100. With one it is 61." , fig: [["16%", "of drives score without a big play"], ["61%", "score with one"]] },
    { p: 4, f: { hide: ["zones", "man", "routes"] }, ask: "The ball is on their 19. What do people call this part of the field?", opts: ["The red zone", "The pocket", "The neutral zone"], right: 0, why: "The last 20 yards. The field gets short, so the defenders have less grass to guard." },
    { p: 4, to: "end", say: "One more pass, to the outside. He catches it, and he crosses the goal line. Touchdown, 6 points." },
    { p: 4, to: "end", s: { score: [6, 0] }, ask: "What happens next?", opts: ["The other team gets the ball right here", "You try for 1 or 2 extra points, then you kick off", "You keep the ball and go on"], right: 1, why: "After a touchdown you get one more snap: a kick for 1 point, or a play for 2. Then the other team gets its turn." },
    { p: 4, to: "end", s: { score: [7, 0] }, say: "The kick is good. 5 plays, 60 yards, 7 points. Every game you will ever watch is made of drives like this one, and of drives that ended on third down.", fig: [["5", "plays"], ["60", "yards"], ["7", "points"]] }
  ] },
/* ------------------------------------------------------------------ 2 */
{ id: "five-looks", course: "watch", lesson: "watch-where-to-look", title: "One play, five looks", line: "The same play again and again, with other eyes", art: "boot", min: 4, them: "Foxes",
  keep: ["Before the snap count the safeties and the men near the ball", "At the snap look at the linemen, then at the ball", "A good fake lies with the feet of the whole line"],
  plays: [{ s: sit("2 6:40 7-3 2&5 @54 to 3-3"), f: pass("boot", "c3", "H", 21, BARE), r: "Pass for 21 yards" }],
  steps: [
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "You will see one play five times. Nothing about it changes, only the place where you look." },
    { p: 0, to: "end", f: { hide: ["zones", "man", "routes"] }, v: .8, say: "The first time, do what everybody does: follow the ball." },
    { p: 0, to: "end", f: { hide: ["zones", "man", "routes"] }, ask: "What was that?", opts: ["A run that broke open", "A faked run, then a pass", "A pass from the running back"], right: 1, why: "The quarterback held the ball out to his back, kept it, and threw from the other side." },
    { p: 0, from: 0, to: 1.05, v: .3, f: { hide: ["zones", "man", "routes"], mark: OL, dim: ["d"] }, say: "Again. This time look only at the five linemen. They all step to the same side together. Every defender in the world is taught: that is a run." },
    { p: 0, from: 0, to: 1.05, v: .3, f: { hide: ["zones", "man", "routes"], mark: ["W", "M"], markSide: "d" }, say: "Third look: the two linebackers. They see the line move, and they run up and sideways to meet the ball carrier. They do exactly what they should." },
    { p: 0, ask: "The linebackers have come forward. Where is the open grass now?", f: { hide: ["zones", "man", "routes"], mark: ["W", "M"], markSide: "d" }, opts: ["In front of them", "Behind them", "Nowhere"], right: 1, why: "They left the middle of the field to stop a run. The space behind them is empty for about two seconds." },
    { p: 0, from: .2, to: "throw", v: .4, f: { hide: ["zones", "man", "routes"], mark: ["QB"] }, say: "Fourth look: the quarterback. He turns his back to the defense, hides the ball on his hip and comes out on the side that everybody has just left." },
    { p: 0, from: 0, to: "catch", v: .45, f: { mark: ["H"], markSide: "o" }, say: "Last look: the receivers. One runs deep and takes his cornerback with him. The slot receiver crosses the whole field behind the linebackers, right into that empty space." },
    { p: 0, f: { mark: ["FS"], markSide: "d" }, ask: "And the safety, all alone in the deep middle? Why does he not help?", opts: ["He is asleep", "Two receivers run deep past him", "He may not leave the middle"], right: 1, why: "If he comes down to help, somebody is alone behind him. Then it is 54 yards instead of 21." },
    { p: 0, from: 0, to: "end", v: .8, f: { hide: ["zones", "man", "routes"] }, say: "Now at full speed again. You will never see only the ball any more. That is the whole secret of the people who talk about football on television." },
    { p: 0, to: "end", f: { hide: ["zones", "man", "routes"] }, say: "On your next Sunday use this order: safeties, box, linemen, ball. Three seconds, four looks.", list: [["Safeties", 1], ["Box", 1], ["Linemen", 1], ["Ball", 1]] }
  ] },
/* ------------------------------------------------------------------ 3 */
{ id: "two-on-one", course: "offense", lesson: "off-pass-concepts", title: "Two against one", line: "How two routes make one good defender wrong", art: "curlflat", min: 4, them: "Hammers",
  keep: ["Find the one defender who has two jobs", "Throw where he is not", "A concept is good against something, never against everything"],
  plays: [
    { s: sit("1 6:20 0-0 2&8 @58 to 3-3"), f: pass("curlflat", "c3", "X", 12), r: "Curl to X for 12 yards" },
    { s: sit("2 11:05 7-0 2&9 @61 to 3-3"), f: { play: "curlflat", call: "c2", to: "X", out: { kind: "away", to: "X" } }, r: "Nobody open, thrown away" },
    { s: sit("2 10:58 7-0 3&9 @61 to 3-3"), f: pass("smash", "c2", "H", 19), r: "Corner route to H for 19 yards" }
  ],
  steps: [
    { p: 0, f: { hide: ["routes", "man"], norush: 1 }, say: "The colored areas show who guards what. This is Cover 3: three men share the deep field, four share the short one." },
    { p: 0, f: { hide: ["routes", "man"], norush: 1, mark: ["N"], markSide: "d" }, say: "Look at the marked man on the left. The short area near the sideline is his, all alone. Coaches call him the flat defender." },
    { p: 0, f: { hide: ["man"], norush: 1, mark: ["N"], markSide: "d" }, say: "So you send two receivers at him. X runs 12 yards and turns around. H runs flat to the sideline. One is behind him, one in front of him." },
    { p: 0, to: 1.5, f: { hide: ["man", "zones"], norush: 1, mark: ["N"], markSide: "d" }, v: .4, say: "The ball is snapped. The quarterback looks at nobody but him." },
    { p: 0, f: { hide: ["man", "zones"], norush: 1, mark: ["N"], markSide: "d" }, ask: "He runs out with the flat route. Where does the ball go?", opts: ["To the flat", "To the curl behind him", "Deep down the middle"], right: 1, why: "He chose the man in front of him, so the man behind him is free." },
    { p: 0, to: "end", f: { hide: ["man", "zones"], norush: 1, mark: ["X"], markSide: "o" }, say: "12 yards. The defender did nothing wrong. There were two of you, and he can only be in one place." },
    { p: 0, to: "end", f: { hide: ["man", "zones"], norush: 1, mark: ["N"], markSide: "d" }, ask: "Next time he stays back under the curl. What now?", opts: ["Throw the flat: 5 easy yards", "Throw the curl anyway", "Take a sack"], right: 0, why: "Then the short man is open. You do not need the big play, you need the free one." },
    { p: 1, f: { hide: ["routes", "man"], norush: 1 }, say: "One quarter later. The defense has learned, and it plays Cover 2. Now five men guard the short field, and the cornerbacks sit in the flats." },
    { p: 1, to: "throw", f: { hide: ["man"], norush: 1, mark: ["N", "CB"], markSide: "d" }, v: .45, say: "You call the same play. But now the cornerback takes the flat, and his neighbor stands under the curl. Two against two. Nobody is open." },
    { p: 1, to: "end", f: { hide: ["man"], norush: 1 }, say: "The quarterback throws it away. Smart. The play is not bad, it has met the wrong defense." },
    { p: 2, f: { hide: ["routes", "man"], norush: 1, mark: ["CB:L", "FS"], markSide: "d" }, ask: "Third and 9, Cover 2 again. The cornerback sits low, the safety is far inside. Who can hurt them?", opts: ["Short stop routes by everybody", "A short hitch, and a corner route behind it", "A run up the middle"], right: 1, why: "The hitch holds the cornerback down. The corner route flies over him, far away from the safety." },
    { p: 2, to: "throw", f: { hide: ["man", "zones"], norush: 1, mark: ["CB:L"], markSide: "d" }, v: .45, say: "This play is called smash. The cornerback has two jobs again: the hitch in front, the corner route behind. He stays low." },
    { p: 2, to: "end", f: { hide: ["man", "zones"], norush: 1, mark: ["H"], markSide: "o" }, say: "So the ball goes over him. 19 yards and a first down." },
    { p: 2, to: "end", f: { hide: ["man", "zones"], norush: 1 }, say: "Almost every pass play in football is this one idea in new clothes: find a man with two jobs, and make him choose.", fig: [["2", "receivers"], ["1", "defender who must choose"]] }
  ] },
/* ------------------------------------------------------------------ 4 */
{ id: "the-lie", course: "defense", lesson: "def-disguise", title: "The lie before the snap", line: "Two safeties deep, and one of them is acting", art: "def:c3", min: 4, them: "Goats", side: "def",
  keep: ["A disguise turns the quarterback's knowledge against him", "Move with the snap, not before it", "Quick throws beat a lie, so do not lie on every down"],
  plays: [
    { s: sit("2 4:15 10-7 3&7 @57 to 3-3"), f: { play: "smash", call: "c3", show: "c2", to: "H", out: { kind: "int", to: "H" } }, r: "Intercepted" },
    { s: sit("3 9:30 13-7 2&7 @64 to 3-3"), f: pass("hitches", "c3", "X", 9, { show: "c2" }), r: "Hitch for 9 yards, first down" },
    { s: sit("3 7:45 13-7 3&6 @51 to 3-3"), f: miss("smash", "c2", "Y", { show: "c2" }), r: "Incomplete" }
  ],
  steps: [
    { p: 0, f: { hide: ["zones", "man", "routes"], norush: 1 }, say: "Today you call the defense. Third and 7. Your eleven are the dark squares, and the quarterback is studying them right now." },
    { p: 0, f: { hide: ["zones", "man", "routes"], norush: 1, mark: ["FS", "SS"], markSide: "d" }, ask: "He finds two safeties, both deep. What will he think?", opts: ["Cover 3", "Cover 2 or Quarters", "Everybody is coming"], right: 1, why: "Two men deep means two halves of the field, or four quarters. That is the first thing every quarterback learns." },
    { p: 0, f: { hide: ["zones", "man"], norush: 1 }, say: "So he changes the play to smash: a short hitch, and a corner route behind it. The best answer to Cover 2 that he knows." },
    { p: 0, to: 1.3, f: { hide: ["zones", "man", "routes"], norush: 1, mark: ["FS", "SS"], markSide: "d" }, v: .4, say: "But you lied. With the snap one safety runs down, and the other one slides to the middle. It was Cover 3 all the time. Coaches call this a rotation." },
    { p: 0, to: "throw", f: { hide: ["man", "routes"], norush: 1, mark: ["CB:L"], markSide: "d" }, v: .4, say: "Now look at your cornerback on the left. In Cover 2 he would sit in front. In Cover 3 he runs backward, and he is going exactly where the corner route is going." },
    { p: 0, f: { hide: ["zones", "man"], norush: 1, mark: ["CB:L"], markSide: "d" }, ask: "The ball is in the air. What will it meet?", opts: ["Open grass", "Your cornerback", "The strong safety"], right: 1, why: "The quarterback threw to the place that was open in his head." },
    { p: 0, to: "end", f: { hide: ["zones", "man", "routes"], norush: 1, mark: ["CB:L"], markSide: "d" }, say: "Interception. Nobody was faster or stronger. He was sure about something that was not true.", fig: [["−3.5", "points, the usual price of an interception"]] },
    { p: 1, f: { hide: ["zones", "man", "routes"], norush: 1, mark: ["SS"], markSide: "d" }, say: "Next half. It worked so well that you do it again, this time on second and 7. The other coach has seen your trick, and he has an answer." },
    { p: 1, to: "throw", f: { hide: ["zones", "man"], norush: 1, mark: ["SS"], markSide: "d" }, v: .4, say: "All four receivers stop after 5 or 6 yards, and the ball is gone in two seconds. Your safety is still running to his place." },
    { p: 1, to: "end", f: { hide: ["zones", "man"], norush: 1 }, say: "9 easy yards. The lie cost you more than it cost them." },
    { p: 1, to: "end", f: { hide: ["zones", "man"], norush: 1 }, ask: "So when is a disguise worth it?", opts: ["On every play", "On passing downs, now and then", "Only at the goal line"], right: 1, why: "It needs time to work. On 3rd and long the routes are deeper and the quarterback holds the ball longer." },
    { p: 2, f: { hide: ["man", "routes"], norush: 1 }, say: "Third and 6. The same two safeties deep. And now the best part: this time it is true. It is really Cover 2." },
    { p: 2, to: "end", f: { hide: ["zones", "man"], norush: 1 }, v: .5, say: "He hesitates. He looks for the rotation, he waits for the trick, and the throw comes late. Incomplete, and they punt." },
    { p: 2, to: "end", f: { hide: ["zones", "man", "routes"], norush: 1 }, say: "That is what you really win with a good lie. After it, even the truth looks suspicious." }
  ] },
/* ------------------------------------------------------------------ 5 */
{ id: "his-eyes", course: "reading", lesson: "read-progression", title: "Through the quarterback's eyes", line: "Everything he sees in 3 seconds, stretched to 4 minutes", art: "dagger", min: 4, them: "Moles",
  keep: ["Before the snap you guess, after it you check", "Every look takes half a second, so the order matters", "The pass is thrown before the receiver looks open"],
  plays: [
    { s: sit("3 5:50 14-17 2&8 @62 to 3-3"), f: pass("dagger", "c3", "X", 18, { norush: 1 }), r: "Dig to X for 18 yards" },
    { s: sit("3 4:02 14-17 3&5 @39 to 3-3"), f: pass("dagger", "c1", "Y", 9, { norush: 1 }), r: "Drag to Y for 9 yards" }
  ],
  steps: [
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "You are the quarterback. Second and 8, and you walk to the line. Before you touch the ball, you ask three questions." },
    { p: 0, f: { hide: ["zones", "man", "routes"], mark: ["FS"], markSide: "d" }, ask: "First question: how many safeties are deep?", opts: ["None", "One", "Two"], right: 1, why: "One man alone in the deep middle. So it is Cover 3 or Cover 1. You have thrown away half of the book already." },
    { p: 0, f: { hide: ["zones", "man", "routes"], mark: ["CB"], markSide: "d" }, say: "Second question: the cornerbacks. They stand 7 yards off, and they look at you more than at their man. That smells like zone." },
    { p: 0, f: { hide: ["zones", "man"], mark: ["H", "X"], markSide: "o" }, say: "Your play is dagger. H runs straight up the field as fast as he can. X runs 15 yards behind him and cuts inside. H is the bait. X is the plan." },
    { p: 0, to: .5, f: { hide: ["zones", "man", "routes"], mark: ["FS"], markSide: "d" }, v: .15, say: "Snap. For the first third of a second you look at the safety again. Did he move? No. He goes straight back. Cover 3 it is.", fig: [["0.3 s", "check the safety"]] },
    { p: 0, to: 1.5, f: { hide: ["zones", "man", "routes"], mark: ["H", "FS"] }, v: .25, say: "Now H. He is running right at the safety, and the safety has to go with him. Every step he takes opens the middle behind him.", fig: [["1.5 s", "the bait"]] },
    { p: 0, ask: "The safety runs deep with H. Which part of the field is empty in a moment?", f: { hide: ["zones", "man"], mark: ["FS", "H"] }, opts: ["The deep middle", "The middle at 15 yards", "The flat"], right: 1, why: "In front of the safety, behind the linebackers. That is the hole X will run into." },
    { p: 0, to: "throw", f: { hide: ["zones", "man", "routes"], mark: ["X"], markSide: "o" }, v: .3, say: "And now you throw. Look closely: X has not even made his cut yet. If you wait until he is open, the window is closed." },
    { p: 0, to: "end", f: { hide: ["zones", "man", "routes"], mark: ["X"], markSide: "o" }, say: "The ball and the man arrive together. 18 yards. The whole thing took about 3 seconds." },
    { p: 1, f: { hide: ["zones", "man", "routes"], mark: ["CB"], markSide: "d" }, say: "Third and 5, the same play. But something is different. The cornerbacks stand tight, nose to nose with your receivers." },
    { p: 1, f: { hide: ["zones", "man", "routes"], mark: ["CB", "N"], markSide: "d" }, ask: "One safety deep, tight cornerbacks. What do you expect?", opts: ["Cover 1, man to man", "Cover 2", "Prevent"], right: 0, why: "Tight corners with one man deep usually means man coverage. The motion of a receiver would prove it." },
    { p: 1, to: 1.6, f: { hide: ["zones", "man", "routes"], mark: ["X"], markSide: "o" }, v: .3, say: "First read: X. His man runs right beside him. Not free. Do not fall in love with him. Move your feet, move your eyes." },
    { p: 1, to: "end", f: { hide: ["zones", "man", "routes"], mark: ["Y"], markSide: "o" }, say: "Second read: Y, running across the field. His defender has to chase him through all that traffic. Catch, turn, 9 yards, first down." },
    { p: 1, to: "end", f: { hide: ["zones", "man"] }, say: "Same play, two defenses, two different throws. You did not guess. You had an order, and you followed it.", list: [["Safety", 1], ["First read", 1], ["Second read", 1], ["Checkdown", 1]] }
  ] },
/* ------------------------------------------------------------------ 6 */
{ id: "ninety-four", course: "situations", lesson: "sit-two-minute", title: "Ninety-four seconds", line: "One point behind, 73 yards to go, two timeouts", art: "outs", min: 5, them: "Herons",
  keep: ["Know what each play costs in seconds", "Big gains in the middle, short ones to the sideline", "Kick with the clock at zero, not with time for them"],
  plays: [
    { s: sit("4 1:34 23-24 1&10 @73 to 2-1"), f: pass("ycross", "c4", "Y", 19, BARE), r: "Cross for 19 yards, in bounds" },
    { s: sit("4 1:10 23-24 1&10 @54 to 2-1"), f: pass("outs", "c4", "X", 7, BARE), r: "Quick out for 7, out of bounds" },
    { s: sit("4 1:04 23-24 2&3 @47 to 2-1"), f: miss("verts", "c4", "H", BARE), r: "Deep ball, incomplete" },
    { s: sit("4 0:57 23-24 3&3 @47 to 2-1"), f: pass("stick", "c2", "Y", 6, BARE), r: "Stick for 6 yards, in bounds" },
    { s: sit("4 0:36 23-24 1&10 @41 to 2-1"), f: pass("dagger", "c4", "Y", 9, BARE), r: "Drag for 9 yards, timeout" },
    { s: sit("4 0:28 23-24 2&1 @32 to 1-1"), f: run("iz", "c2", 4, { ...BARE, view: "near" }), r: "Run for 4 yards, timeout at 0:03" }
  ],
  steps: [
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "You trail by 1. There are 94 seconds left, the ball is on your own 27, and you have two timeouts. Do you need a touchdown? No. A field goal wins this game." },
    { p: 0, f: { hide: ["zones", "man", "routes"] }, ask: "How far do you have to go?", opts: ["To the end zone", "To about their 35", "To midfield"], right: 1, why: "From there a kick is about 52 yards long. That is 38 yards of work, not 73. It sounds different at once.", fig: [["38", "yards to a real chance"]] },
    { p: 0, to: "end", say: "First play. They protect the sidelines and the deep ball, so you take the middle. 19 yards. It will cost you time, and it is worth it." },
    { p: 0, to: "end", s: { clock: 87 }, ask: "The clock is running, 1:27 left, everybody is 19 yards down the field. What do you do?", opts: ["Timeout", "Hurry to the line and call the next play there", "Spike the ball"], right: 1, why: "Hurrying costs about 15 to 20 seconds. You can afford that now. The timeouts are for later, when you cannot." },
    { p: 1, to: "end", say: "1:10. Now a short one to the sideline: 7 yards and one step out of bounds. The whole play took 6 seconds, and the clock stands still.", fig: [["6 s", "out of bounds"], ["20 s", "in bounds, if you hurry"]] },
    { p: 2, to: "end", say: "Second and 3 with the clock stopped. This is a free shot, so you take it: four receivers go deep. The ball falls to the ground. It cost you 7 seconds and a down, nothing else." },
    { p: 3, f: { hide: ["zones", "man", "routes"] }, ask: "Third and 3 on their 47, 0:57 left. What do you want?", opts: ["Another deep ball", "The first down, somehow", "A field goal from here"], right: 1, why: "From here the kick would be 64 yards. Without a new first down there is no game to win. Three yards are the whole job." },
    { p: 3, to: "end", say: "Stick, to the tight end. 6 yards, first down. But he is tackled in bounds, and the clock runs. You hurry to the line again." },
    { p: 4, to: "end", say: "0:36. Another short one, and the tight end turns up the field for 9. Now they expect you to panic." },
    { p: 4, to: "end", s: { clock: 28, to: [1, 1] }, say: "Now you use a timeout. The clock stops at 0:28. You are on their 32. From here the kick is 49 yards, good about 3 times in 4." , fig: [["49", "yards"], ["75%", "made in the NFL"]] },
    { p: 5, f: { hide: ["zones", "man", "routes"] }, ask: "0:28 left, second and 1, one timeout. What now?", opts: ["Kick right away", "One more safe play, then let the clock run down", "Throw into the end zone"], right: 1, why: "A kick now leaves them almost 25 seconds, and they need only a field goal too. A run gives you yards and takes their time." },
    { p: 5, to: "end", say: "So you run it, straight ahead, both hands on the ball. 4 yards. A fumble is the only thing that could hurt you now." },
    { p: 5, to: "end", s: { clock: 3, to: [0, 1] }, say: "And then the hardest part for the fans: you stand there and do nothing. 0:15. 0:10. 0:05. At 0:03 you take the last timeout." },
    { p: 5, to: "end", s: { clock: 0, score: [26, 24], to: [0, 1] }, say: "The kick from 45 yards is good. The clock says zero. You win by 2, and they never touched the ball again.", fig: [["6", "plays"], ["45", "yards"], ["0:00", "left for them"]] }
  ] },
/* ------------------------------------------------------------------ 7 */
{ id: "fourth-and-two", course: "numbers", lesson: "num-fourth-down", title: "Fourth and two", line: "A decision that was right and went wrong", art: "duo", min: 4, them: "Drifters",
  keep: ["Compare all options, also the one that feels safe", "Ask how often it must work, then ask how often it does", "Judge the decision before you see the result"],
  plays: [
    { s: sit("2 8:20 7-7 4&2 @48 to 3-3"), f: run("duo", "c1", 1, { ...BARE, view: "near" }), r: "Stopped after 1 yard" },
    { s: sit("3 8:05 10-14 4&9 @48 to 3-3"), f: { form: "gun22", call: "c2", ...BARE }, r: "Punt to their 11" }
  ],
  steps: [
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "Second quarter, the score is level. Fourth and 2 on their 48. The kicker shakes his head: that would be 65 yards. The punter puts on his helmet. The stadium expects a punt." },
    { p: 0, f: { hide: ["zones", "man", "routes"] }, ask: "Before we do the math: what does your stomach say?", opts: ["Punt. It is safe", "Go for it"], right: 1, why: "Your stomach may have said punt. Most stomachs do, and so do many coaches. Let us look at the prices." },
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "Option one, the punt. They will start around their own 12. That is good, but it is their ball. All in all this is worth about minus 0.4 points for you.", fig: [["−0.4", "points for a punt"]] },
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "Option two, you go. If it works, you have a first down on their 46 or better. That is worth about 2.3 points. If it fails, they have the ball right here. That is minus 2.1.", fig: [["+2.3", "if it works"], ["−2.1", "if it fails"]] },
    { p: 0, f: { hide: ["zones", "man", "routes"] }, ask: "How often must it work to be better than the punt?", opts: ["More than 80 of 100", "About 38 of 100", "Every time"], right: 1, why: "The gain is bigger than the loss compared with the punt. So you do not even need a coin flip." },
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "And how often does it work? NFL teams make fourth and 2 about 60 times in 100. You need 38, you get 60. This is not a close call.", fig: [["38%", "needed"], ["60%", "made in the NFL"]] },
    { p: 0, to: "end", say: "So you go. Duo, straight ahead, two double teams in the middle. And one defender throws his man aside. Stopped after 1 yard." },
    { p: 0, to: "end", ask: "The crowd boos. Was it the wrong decision?", opts: ["Yes, it failed", "No. It was right, and it failed"], right: 1, why: "It fails 40 times in 100, and this was one of them. You will make the same call tomorrow, and you will win with it over a season." },
    { p: 1, f: { hide: ["zones", "man", "routes"], nodef: 0 }, say: "Third quarter, the same spot. This time it is fourth and 9. Does the math say go again?" },
    { p: 1, f: { hide: ["zones", "man", "routes"] }, ask: "What do you think?", opts: ["Go, we are brave now", "It is close, a punt is fine", "Kick the field goal"], right: 1, why: "With 9 yards to go an average offense makes it only about 3 times in 10. Going and punting are nearly the same now. Then you may listen to your stomach.", fig: [["29%", "made in the NFL with 8 to 10 yards to go"]] },
    { p: 1, f: { hide: ["zones", "man", "routes"] }, say: "You punt, and nobody writes about it. That is the strange thing about this job. The brave decision needs an explanation, and the habit never does." },
    { p: 1, f: { hide: ["zones", "man", "routes"] }, say: "The numbers here come from our own model, for an average offense. They change with the score and the clock. The way of thinking does not change." }
  ] },
/* ------------------------------------------------------------------ 8 */
{ id: "three-plays", course: "offcoach", lesson: "co-sequencing", title: "The lie takes three plays", line: "Why a good coordinator is happy with 3 yards", art: "yankee", min: 4, them: "Hammers",
  keep: ["Call plays in families that start alike", "Watch the defender you want to fool, not the ball", "Spend the big one where it can hurt"],
  plays: [
    { s: sit("1 11:40 0-0 1&10 @68 to 3-3"), f: run("oz", "c3", 3, { form: "single", ...BARE }), r: "Outside zone, 3 yards" },
    { s: sit("2 13:10 0-3 1&10 @59 to 3-3"), f: run("oz", "c3", 6, { form: "single", ...BARE }), r: "Outside zone, 6 yards" },
    { s: sit("2 12:31 0-3 2&4 @53 to 3-3"), f: pass("boot", "c3", "H", 44, { form: "single", ...BARE }), r: "Bootleg, 44 yards" },
    { s: sit("3 14:20 7-3 1&10 @70 to 3-3"), f: run("oz", "c3", 11, { form: "single", ...BARE }), r: "Outside zone, 11 yards" }
  ],
  steps: [
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "You are the coordinator, up in the booth with your sheet. First drive of the game. You call outside zone, and to be honest, you do not expect much." },
    { p: 0, to: "end", f: { mark: ["W", "M"], markSide: "d" }, say: "3 yards. The fans yawn. But you did not look at the runner. You looked at the two linebackers." },
    { p: 0, to: "end", f: { mark: ["W", "M"], markSide: "d" }, ask: "What did you want to know?", opts: ["Whether they are tired", "How fast they run sideways when your line moves", "Whether they know the snap count"], right: 1, why: "Every step they take toward the run is a step away from a pass. You are collecting." },
    { p: 1, to: "end", f: { mark: ["W", "M"], markSide: "d" }, say: "Second quarter, the same play. 6 yards. This time they left even earlier, and the end on the left chased the runner from behind. Nobody stayed at home." },
    { p: 1, to: "end", f: { mark: ["DE:L"], markSide: "d" }, say: "Your assistant says it in one sentence: the backside end is running after the ball. You write a small cross on your sheet." },
    { p: 2, f: { hide: ["zones", "man", "routes"] }, ask: "Second and 4 on your own 47. What do you call?", opts: ["Outside zone, once more", "The bootleg", "A quarterback sneak"], right: 1, why: "You are ahead of the chains, so an incomplete pass would not hurt. This is the moment for the expensive one." },
    { p: 2, to: 1.05, v: .3, f: { hide: ["zones", "man", "routes"], mark: ["W", "M", "DE:L"], markSide: "d" }, say: "The same formation. The same first step. And there they go again, all of them." },
    { p: 2, to: "throw", v: .4, f: { hide: ["zones", "man"], mark: ["QB"] }, say: "Only the ball stayed behind. Your quarterback comes out on the other side, and he has all the time in the world." },
    { p: 2, to: "end", say: "44 yards. The newspaper will write that the bootleg was a great call. You know that it was the third part of one long call." },
    { p: 3, f: { hide: ["zones", "man", "routes"], mark: ["W", "M"], markSide: "d" }, ask: "Second half. You line up the same way again. What are the linebackers thinking now?", opts: ["Run!", "Run, or that bootleg again?", "Nothing"], right: 1, why: "They have to wait and see. Half a second is enough." },
    { p: 3, to: "end", f: { mark: ["W", "M"], markSide: "d" }, say: "So the plain old run gains 11. The pass has paid the run back. This is how play calls talk to each other." },
    { p: 3, to: "end", say: "Three calls that look the same, and three different ends. If somebody asks why you ran for 3 yards on the first play, smile and say nothing.", list: [["Show it", 1], ["Watch them", 1], ["Strike", 1], ["Go back", 1]] }
  ] },
/* ------------------------------------------------------------------ 9 */
{ id: "third-and-eight", course: "defcoach", lesson: "cd-third-down", title: "Third and eight, three times", line: "You call the defense, and they learn as well", art: "def:sim", min: 4, them: "Foxes", side: "def",
  keep: ["Defend the marker, not every blade of grass", "More rushers do not mean more stops on 3rd and long", "Never show the same answer three times"],
  plays: [
    { s: sit("1 5:10 0-0 3&8 @63 to 3-3"), f: pass("mesh", "c1", "H", 13, { hide: ["zones"], norush: 1 }), r: "Mesh for 13 yards, first down" },
    { s: sit("2 7:35 3-7 3&8 @55 to 3-3"), f: { play: "dagger", call: "sim", show: "c0", out: { kind: "sack", gain: -8 }, hide: ["man", "routes"] }, r: "Sack, 8 yards lost" },
    { s: sit("4 6:20 17-14 3&8 @66 to 3-2"), f: pass("mesh", "c2", "H", 5, { hide: ["man"], norush: 1 }), r: "Mesh for 5 yards, they punt" }
  ],
  steps: [
    { p: 0, f: { hide: ["zones", "routes"], norush: 1 }, say: "Third and 8, your first big call of the day. You trust your cornerbacks, so you play Cover 1. Every man has his own receiver, and one safety helps deep." },
    { p: 0, to: "throw", v: .45, f: { hide: ["zones", "man"], norush: 1, mark: ["H", "Y"], markSide: "o" }, say: "They call mesh. Two receivers cross in the middle, so close that they could shake hands. Your two defenders have to get through the same door at the same time." },
    { p: 0, to: "end", f: { hide: ["zones", "man"], norush: 1, mark: ["H"], markSide: "o" }, say: "One of them is late. 13 yards, first down." },
    { p: 0, to: "end", f: { hide: ["zones", "man"], norush: 1 }, ask: "Was Cover 1 a stupid call?", opts: ["Yes, never on third down", "No, but they had the right answer to it", "Yes, you needed six rushers"], right: 1, why: "Man coverage does fine on 3rd and long over a season. Crossing routes are its natural enemy, and they knew you liked it." },
    { p: 1, f: { hide: ["zones", "man", "routes"], norush: 1 }, say: "Second quarter, third and 8 again. Now you put six men on the line. The quarterback counts, and his heart goes a little faster." },
    { p: 1, f: { hide: ["zones", "man", "routes"], norush: 1 }, ask: "He expects six rushers. How many do you really send?", opts: ["Six", "Four", "Eight"], right: 1, why: "The look does the work. He has to protect against all six, and you still have seven men in coverage." },
    { p: 1, to: 1.6, v: .35, f: { hide: ["man", "routes"] }, say: "At the snap two of them drop back, right into the quick throws he was hoping for. A linebacker comes through a gap that nobody looked at. This is a simulated pressure." },
    { p: 1, to: "end", f: { hide: ["man", "routes", "zones"], norush: 1 }, say: "He looks for his first receiver, then for his second one. He has no third look. Sack.", fig: [["4", "rushers"], ["7", "in coverage"]] },
    { p: 1, to: "end", f: { hide: ["man", "routes", "zones"], norush: 1 }, ask: "Many fans would now shout: blitz every time! What do the numbers say about 3rd and 7 to 10?", opts: ["Six rushers stop far more drives", "The number of rushers changes very little", "Blitzing is forbidden there"], right: 1, why: "They make it 31% of the time against three rushers, 32 against four, 35 against five and 31 against six.", fig: [["32%", "against 4 rushers"], ["31%", "against 6 rushers"]] },
    { p: 2, f: { hide: ["zones", "man", "routes"], norush: 1 }, say: "Fourth quarter, you lead by 3. Third and 8 once more. Your two best tricks are on their film by now. So you do something boring." },
    { p: 2, f: { hide: ["man", "routes"], norush: 1 }, say: "Cover 2. Four rush, five men stand underneath, and every one of them knows where the yellow line is. You tell them one thing: let him catch it, and be there." },
    { p: 2, to: "end", f: { hide: ["man", "routes"], norush: 1, mark: ["H"], markSide: "o" }, say: "They call mesh again. H is open at once. He catches it, he turns, and three men are waiting for him. 5 yards." },
    { p: 2, to: "end", f: { hide: ["man", "routes", "zones"], norush: 1 }, ask: "A pass was completed. Who won this play?", opts: ["The offense", "The defense", "Nobody"], right: 1, why: "They needed 8 and got 5. The punter comes on the field, and you get the ball back with a lead." },
    { p: 2, to: "end", f: { hide: ["man", "routes", "zones"], norush: 1 }, say: "Three times the same down, three different answers. The best one was the least exciting. Good defense often looks like that." }
  ] },
/* ------------------------------------------------------------------ 10 */
{ id: "three-treasures", course: "gameday", lesson: "run-timeouts", title: "Three little treasures", line: "Down by 3, they have the ball, and the clock is their friend", art: "power", min: 4, them: "Gulls", side: "def",
  keep: ["On defense a timeout is worth about 40 seconds", "The two-minute warning is a free timeout, so plan around it", "Time beats timeouts for your own drive"],
  plays: [
    { s: sit("4 2:40 20-23 1&10 @65 to 3-3"), f: run("iz", "load", 3, { ...BARE, view: "near" }), r: "Run for 3, timeout" },
    { s: sit("4 2:35 20-23 2&7 @62 to 2-3"), f: run("duo", "load", 2, { ...BARE, view: "near" }), r: "Run for 2, timeout" },
    { s: sit("4 2:30 20-23 3&5 @60 to 1-3"), f: run("oz", "load", 1, { ...BARE, view: "near" }), r: "Run for 1, stopped" },
    { s: sit("4 1:50 20-23 1&10 @79 to 1-3"), f: pass("ycross", "c2", "Y", 22, BARE), r: "Your ball: cross for 22 yards" }
  ],
  steps: [
    { p: 0, f: { hide: ["zones", "man", "routes"] }, say: "You are the head coach. You trail by 3. They have a first down with 2:40 left, and you have all three timeouts. If they make one more first down, the game is as good as over." },
    { p: 0, f: { hide: ["zones", "man", "routes"] }, ask: "What will they do now?", opts: ["Throw deep", "Run, and stay in bounds", "Kick a field goal"], right: 1, why: "An incomplete pass stops the clock. A run in bounds lets it burn for 40 seconds. Time is what they want." },
    { p: 0, to: "end", f: { mark: ["W", "M", "SS"], markSide: "d" }, say: "So you put eight men near the line. A run for 3 yards, tackled in bounds. The clock is running: 2:35." },
    { p: 0, to: "end", s: { clock: 155 }, ask: "Timeout now, or save it for your own drive?", opts: ["Save it, I will need it later", "Timeout, right now"], right: 1, why: "Here it saves about 40 seconds. On your own drive it saves about 15, because there you can also hurry or step out of bounds.", fig: [["40 s", "on defense"], ["15 s", "on your own drive"]] },
    { p: 1, to: "end", f: { mark: ["W", "M", "SS"], markSide: "d" }, say: "Second down, another run, 2 yards. 2:30. You call the second timeout before the runner has stood up again." },
    { p: 2, to: "end", f: { mark: ["W", "M", "SS"], markSide: "d" }, say: "Third and 5. They could throw to end the game. They do not dare. A run to the outside, and your linebacker is there. Fourth down is coming." },
    { p: 2, to: "end", s: { clock: 145, down: 4, dist: 4, yl: 59 }, ask: "2:25 on the clock, one timeout left, and the two-minute warning is coming. Use the timeout?", opts: ["Yes, or the game is lost", "It hardly matters, the warning stops the clock too", "No, timeouts are only for the offense"], right: 1, why: "If you save it, the clock runs to 2:00 and stops there for free. You lose 25 seconds and keep the timeout." },
    { p: 2, to: "end", s: { clock: 145, down: 4, dist: 4, yl: 59 }, say: "Compare the two. Use it, and you get the ball with about 2:15 and no timeout. Save it, and it is about 1:50 with one timeout. In our model that is nearly the same: 26 wins out of 100, or 27.", fig: [["26%", "2:15, no timeout"], ["27%", "1:50, one timeout"]] },
    { p: 3, f: { hide: ["zones", "man", "routes"] }, say: "In this film you saved it. They punt, and it is your ball on your own 21 with 1:50 left. You need about 45 yards for a kick that ties the game." },
    { p: 3, to: "end", f: { mark: ["Y"], markSide: "o" }, say: "The first throw goes to the middle for 22 yards. In bounds, but that is worth the seconds. Now you hurry to the line." },
    { p: 3, to: "end", ask: "And if you had kept all three timeouts in your pocket?", opts: ["Nothing would be different", "You would have the ball with about 20 seconds left", "They would have scored"], right: 1, why: "Three runs burn the clock down to almost nothing. Your chance falls from 27 to 9 out of 100, and you still have three beautiful timeouts.", fig: [["27%", "two timeouts used on defense"], ["9%", "none used"]] },
    { p: 3, to: "end", say: "So remember this evening. The timeouts did not win the game. They bought you the chance to win it. That is all a head coach can buy." }
  ] }
];
})();
