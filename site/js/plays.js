/* The playbook of the school as geometry. Formations, routes, passing and running concepts, fronts and coverages.
   One unit is one yard. x runs from the left sideline (-26.65) to the right one, y is the distance beyond the line of scrimmage.
   Everything is drawn with the strength to the right; flip mirrors it. No page code in here, so node can test it. */
(function (root) {
"use strict";
const HALF = 26.65, EDGE = 25.4, OL = { LT: -3.9, LG: -1.95, C: 0, RG: 1.95, RT: 3.9 }, LINE = Object.keys(OL);
const clampX = x => Math.max(-EDGE, Math.min(EDGE, x));

/* ---------- formations: who stands where. "on" lists the receivers on the line of scrimmage ---------- */
const GUN = [0, -5.4], UNDER = [0, -2.8], ON = -1.1, OFF = -2.5;
const FORMS = {
  gun22: { name: "Shotgun doubles", pers: "11", qb: "gun", on: ["X", "Y"], say: "Two receivers on each side", at: { X: [-21, ON], H: [-12, OFF], Y: [6.1, ON], Z: [20.5, OFF], QB: GUN, RB: [-2.3, -5.6] } },
  gun31: { name: "Shotgun trips", pers: "11", qb: "gun", on: ["X", "Y"], say: "Three receivers on one side, one on the other", at: { X: [-20.5, ON], Y: [6.1, ON], H: [13, OFF], Z: [21, OFF], QB: GUN, RB: [-2.3, -5.6] } },
  bunch: { name: "Shotgun bunch", pers: "11", qb: "gun", on: ["X", "Y"], say: "Three receivers packed together on one side", at: { X: [-20.5, ON], Y: [11, ON], H: [9, OFF], Z: [13, OFF], QB: GUN, RB: [-2.3, -5.6] } },
  empty: { name: "Empty", pers: "11", qb: "gun", on: ["X", "Z"], say: "Five receivers out wide, nobody beside the quarterback", at: { X: [-21.5, ON], RB: [-13, OFF], Y: [7.5, OFF], H: [14, OFF], Z: [21.5, ON], QB: GUN } },
  spread: { name: "Four wide", pers: "10", qb: "gun", on: ["X", "Z"], say: "Four wide receivers and no tight end", at: { X: [-21.5, ON], H: [-12.5, OFF], Y: [12.5, OFF], Z: [21.5, ON], QB: GUN, RB: [2.3, -5.6] } },
  stack: { name: "Stacks", pers: "10", qb: "gun", on: ["X", "Z"], say: "Receivers lined up behind each other", at: { X: [-17, ON], H: [-17, -3.4], Z: [17, ON], Y: [17, -3.4], QB: GUN, RB: [-2.3, -5.6] } },
  single: { name: "Singleback", pers: "11", qb: "under", on: ["X", "Y"], say: "Quarterback under center, one back behind", at: { X: [-18.5, ON], H: [-11, OFF], Y: [6.1, ON], Z: [16, OFF], QB: UNDER, RB: [0, -7.2] } },
  ace: { name: "Ace, two tight ends", pers: "12", qb: "under", on: ["U", "Y"], say: "A tight end on each side", at: { X: [-17.5, OFF], U: [-6.1, ON], Y: [6.1, ON], Z: [17.5, OFF], QB: UNDER, RB: [0, -7.2] } },
  wing: { name: "Shotgun wing", pers: "12", qb: "gun", on: ["X", "Y"], say: "Two tight ends side by side", at: { X: [-20, ON], Y: [6.1, ON], U: [8.1, OFF], Z: [19.5, OFF], QB: GUN, RB: [-2.3, -5.6] } },
  iform: { name: "I formation", pers: "21", qb: "under", on: ["X", "Y"], say: "Fullback and running back in a line behind the quarterback", at: { X: [-18.5, ON], Y: [6.1, ON], Z: [17.5, OFF], QB: UNDER, FB: [0, -4.8], RB: [0, -7.6] } },
  offset: { name: "Offset I", pers: "21", qb: "under", on: ["X", "Y"], say: "The fullback cheats to one side", at: { X: [-18.5, ON], Y: [6.1, ON], Z: [17.5, OFF], QB: UNDER, FB: [2.6, -4.6], RB: [0, -7.6] } },
  pistol: { name: "Pistol", pers: "11", qb: "pistol", on: ["X", "Y"], say: "Short shotgun with the back straight behind", at: { X: [-20.5, ON], H: [-11.5, OFF], Y: [6.1, ON], Z: [19.5, OFF], QB: [0, -4.2], RB: [0, -7.4] } },
  goal: { name: "Goal line", pers: "22", qb: "under", on: ["U", "Y"], say: "Two tight ends, two backs, one receiver", at: { U: [-6.1, ON], Y: [6.1, ON], Z: [16, OFF], QB: UNDER, FB: [1.6, -4.6], RB: [0, -7.2] } },
  victory: { name: "Victory", pers: "22", qb: "under", on: ["U", "Y"], say: "Everyone tight, the quarterback kneels", at: { U: [-5.9, ON], Y: [5.9, ON], H: [0, -11], QB: UNDER, FB: [-2.4, -4.2], RB: [2.4, -4.2] } }
};
// personnel groups: running backs first, tight ends second; the rest of the five are wide receivers
const PERS = { "11": "1 back, 1 tight end, 3 receivers", "12": "1 back, 2 tight ends, 2 receivers", "21": "2 backs, 1 tight end, 2 receivers", "22": "2 backs, 2 tight ends, 1 receiver", "10": "1 back, 4 receivers", "13": "1 back, 3 tight ends, 1 receiver", "00": "5 receivers" };
// every play in a few words, for somebody who does not know its name yet
const PLAIN = {
  iz: "Run up the middle", oz: "Run to the outside", duo: "Run straight ahead", power: "Run with an escort", counter: "Fake step, then run", draw: "Fake pass, then run", toss: "Toss it wide and run", jet: "A receiver runs", read: "Hand off or keep it", sneak: "Dive for one yard", trap: "Surprise run inside", kneel: "Let the clock run",
  slants: "Quick throw inside", stick: "Quick throw, 6 yards", hitches: "Short, anywhere", outs: "Quick to the sideline", snag: "Short, three choices", fade: "High ball, one on one", curlflat: "Medium, outside", mesh: "Two men cross, short", smash: "Short or deep outside", flood: "Three men, one side", levels: "Short or medium inside", dagger: "Medium, inside", ycross: "Tight end runs across", mills: "Deep down the middle", verts: "Four men go deep", texas: "Short to the runner", hail: "Long throw and hope",
  boot: "Fake run, then throw", yankee: "Fake run, go deep", leak: "Fake run, hidden man", papop: "Fake run, short throw", glance: "Run or quick throw", slip: "Throw over the rush", bubble: "Quick throw sideways"
};
const ROLE = { X: "Split end", Z: "Flanker", H: "Slot receiver", Y: "Tight end", U: "Second tight end", FB: "Fullback", RB: "Running back", QB: "Quarterback", LT: "Left tackle", LG: "Left guard", C: "Center", RG: "Right guard", RT: "Right tackle" };

/* ---------- routes. Each gives the points to run through, and "c": how far along the path the ball arrives (yards run) ---------- */
// s: the outside direction for this receiver, d: depth of the break
const R = {
  go: (x, y, s) => ({ p: [[x + s * .8, 9], [x + s * 1.4, 34]], c: 25 }),
  fade: (x, y, s) => ({ p: [[x + s * 1.2, 5], [clampX(x + s * 4), 17], [clampX(x + s * 4.6), 30]], c: 20 }),
  seam: (x, y, s) => ({ p: [[x, 6], [x * .82, 33]], c: 21 }),
  slant: (x, y, s, d = 3) => ({ p: [[x, d], [x - s * 14, d + 9]], c: d + 6.5 }),
  hitch: (x, y, s, d = 6) => ({ p: [[x, d + .6], [x - s * .7, d - .6]], c: d + 2, stop: 1 }),
  curl: (x, y, s, d = 12) => ({ p: [[x, d + 1.5], [x - s * 1.8, d - .6]], c: d + 3, stop: 1 }),
  comeback: (x, y, s, d = 15) => ({ p: [[x, d + 1], [clampX(x + s * 3), d - 2]], c: d + 3.6, stop: 1 }),
  stick: (x, y, s, d = 6) => ({ p: [[x + s * .3, d], [x + s * 1.6, d - .3]], c: d + 1.6, stop: 1 }),
  sit: (x, y, s, d = 7) => ({ p: [[x * .55, d - 2], [x * .1, d]], c: 0, stop: 1 }),
  snag: (x, y, s, d = 5) => ({ p: [[x - s * 1, 1.5], [x - s * 5.5, d]], c: 0, stop: 1 }),
  out: (x, y, s, d = 5) => ({ p: [[x, d], [clampX(x + s * 11), d + .2]], c: d + 6 }),
  sail: (x, y, s, d = 13) => ({ p: [[x + s * .5, d - 2], [clampX(x + s * 13), d + 2]], c: d + 6.5 }),
  dig: (x, y, s, d = 12) => ({ p: [[x, d], [x - s * 24, d + .6]], c: d + 8 }),
  post: (x, y, s, d = 12) => ({ p: [[x, d], [x - s * 11, d + 22]], c: d + 11 }),
  glance: (x, y, s, d = 6) => ({ p: [[x, d], [x - s * 8, d + 16]], c: d + 6 }),
  corner: (x, y, s, d = 11) => ({ p: [[x - s * .6, d], [clampX(x + s * 13), d + 13]], c: d + 11 }),
  drag: (x, y, s, d = 4) => ({ p: [[x - s * 3, d - 1.4], [x - s * 30, d + 1]], c: Math.abs(x) + 6 }),
  cross: (x, y, s, d = 15) => ({ p: [[x - s * 1.5, 5], [x - s * 12, d - 3], [x - s * 34, d + 2]], c: Math.abs(x) + d + 3 }),
  whip: (x, y, s, d = 4) => ({ p: [[x - s * 3.2, d], [x + s * 6, d + .4]], c: d + 7 }),
  flat: (x, y, s, d = 3) => ({ p: [[x + s * 1.2, 1], [clampX(x + s * 11), d]], c: 8 }),
  arrow: (x, y, s, d = 3) => ({ p: [[clampX(x + s * 9), d]], c: 7 }),
  swing: (x, y, s) => ({ p: [[x + s * 3, y - .7], [s * 9.5, y + 1.4], [s * 14.5, .8]], c: 11 }),
  wheel: (x, y, s) => ({ p: [[x + s * 5, Math.max(y, -1)], [clampX(x + s * 10), 3], [clampX(x + s * 11.5), 28]], c: 26 }),
  angle: (x, y, s) => ({ p: [[x + s * 4.6, 1.6], [x + s * 5.2, 3], [x - s * 5, 10]], c: 12.5 }),
  check: (x, y, s) => ({ p: [[x + s * 1.5, -2.6], [x + s * 2.4, 3.6]], c: 9, wait: .9, stop: 1 }),
  leak: (x, y, s) => ({ p: [[x - s * 6, .8], [x - s * 17, 5], [x - s * 21, 26]], c: 30, wait: .5 }),
  bubble: (x, y, s) => ({ p: [[x + s * .5, y - 1.2], [clampX(x + s * 6.5), y - .7], [clampX(x + s * 7.5), 6]], c: 5 }),
  slip: (x, y, s) => ({ p: [[x, y + .6], [s * 7.5, -3.6]], c: 5.5, wait: .75, stop: 1 }),
  stalk: (x, y, s) => ({ p: [[x, 4]], c: 0, block: 1 }),
  protect: (x, y, s) => ({ p: [[x * .8 + s * .3, y + 1.7]], c: 0, block: 1 })
};
const ROUTE_NAMES = { go: "Go", fade: "Fade", seam: "Seam", slant: "Slant", hitch: "Hitch", curl: "Curl", comeback: "Comeback", stick: "Stick", sit: "Sit", snag: "Snag", out: "Out", sail: "Deep out", dig: "Dig", post: "Post", glance: "Glance", corner: "Corner", drag: "Drag", cross: "Deep cross", whip: "Whip", flat: "Flat", arrow: "Flat", swing: "Swing", wheel: "Wheel", angle: "Angle", check: "Check down", leak: "Leak", bubble: "Bubble screen", slip: "Slip screen", stalk: "Block", protect: "Block" };
// the kind of throw each route is in the numbers from real games
const ROUTE_STAT = { go: "go", fade: "go", seam: "go", slant: "slant", hitch: "hitch", curl: "hitch", comeback: "deepout", stick: "hitch", sit: "hitch", snag: "hitch", out: "out", sail: "deepout", dig: "dig", post: "post", glance: "slant", corner: "corner", drag: "drag", cross: "dig", whip: "out", flat: "out", arrow: "out", swing: "swing", wheel: "wheel", angle: "angle", check: "hitch", leak: "wheel", bubble: "screen", slip: "screen" };

// "dig@12", "angle:R" or "flat:L@2" for the receiver at (x, y)
function route(text, x, y) {
  const [, name, side, depth] = text.match(/^([a-z]+)(?::([LR]))?(?:@([\d.]+))?$/) || []; if (!R[name]) throw new Error("unknown route " + text);
  const s = side ? (side === "R" ? 1 : -1) : x < 0 ? -1 : 1, r = R[name](x, y, s, depth ? +depth : undefined);
  return { name, side: s, depth: depth ? +depth : null, pts: [[x, y], ...r.p], c: r.c, stop: !!r.stop, wait: r.wait || 0, block: !!r.block };
}

/* ---------- passing concepts ---------- */
// routes by receiver; look: the order in which the quarterback looks; tt: seconds until the ball should be gone; pro: blockers
const PASS = {
  slants: { name: "Slant flat", type: "quick", form: "gun22", tt: 1.9, pro: 6, routes: { X: "slant@3", H: "arrow@2", Y: "flat@3", Z: "slant@3", RB: "protect" }, look: ["X", "H", "Z", "Y"], say: "A slant with a flat route underneath. The flat defender cannot take both." },
  stick: { name: "Stick", type: "quick", form: "gun31", tt: 2.1, pro: 6, routes: { Z: "go", H: "out@4", Y: "stick@6", X: "slant@4", RB: "check" }, look: ["Y", "H", "X", "RB"], say: "The tight end turns at 6 yards while a teammate runs to the flat." },
  hitches: { name: "All hitches", type: "quick", form: "gun22", tt: 2.1, pro: 6, routes: { X: "hitch@6", H: "hitch@5", Y: "hitch@5", Z: "hitch@6", RB: "check" }, look: ["Z", "X", "H", "Y"], say: "Everybody stops at 5 or 6 yards. Throw where a defender plays far off." },
  outs: { name: "Quick outs", type: "quick", form: "gun22", tt: 2.0, pro: 6, routes: { X: "out@5", H: "seam", Y: "seam", Z: "out@5", RB: "check" }, look: ["X", "Z", "H", "RB"], say: "Short throws to the sideline. They also stop the clock." },
  snag: { name: "Snag", type: "quick", form: "bunch", tt: 2.2, pro: 5, routes: { Y: "corner@8", Z: "snag@5", H: "arrow@2", X: "slant@4", RB: "check" }, look: ["Z", "Y", "H", "X"], say: "A triangle: one deep to the corner, one in the flat, one sitting in the hole." },
  fade: { name: "Fade", type: "quick", form: "gun22", tt: 2.0, pro: 6, routes: { X: "slant@2", H: "arrow@1", Y: "protect", Z: "fade", RB: "protect" }, look: ["Z", "X", "H"], say: "One receiver, one cornerback, a high ball to the sideline." },
  curlflat: { name: "Curl flat", type: "drop", form: "gun22", tt: 2.6, pro: 6, routes: { X: "curl@12", H: "flat@3", Y: "flat@3", Z: "curl@12", RB: "check" }, look: ["X", "H", "Z", "Y", "RB"], say: "Curl behind the flat defender, flat in front of him." },
  mesh: { name: "Mesh", type: "drop", form: "gun22", tt: 2.5, pro: 5, routes: { H: "drag@5", Y: "drag@6", X: "corner@12", Z: "dig@11", RB: "wheel:R" }, look: ["H", "Y", "Z", "RB", "X"], say: "Two receivers cross so close that their defenders run into each other." },
  smash: { name: "Smash", type: "drop", form: "gun22", tt: 2.7, pro: 6, routes: { X: "hitch@5", H: "corner@11", Y: "corner@11", Z: "hitch@5", RB: "check" }, look: ["H", "X", "Y", "Z", "RB"], say: "A corner route over a short hitch. The cornerback has to pick one." },
  flood: { name: "Flood", type: "drop", form: "gun31", tt: 2.8, pro: 6, routes: { Z: "go", H: "sail@12", Y: "flat@3", X: "dig@13", RB: "protect" }, look: ["H", "Y", "Z", "X"], say: "Three receivers on one side at three depths." },
  levels: { name: "Levels", type: "drop", form: "gun31", tt: 2.6, pro: 6, routes: { Z: "drag@5", H: "dig@12", Y: "seam", X: "curl@13", RB: "swing:L" }, look: ["H", "Z", "X", "RB"], say: "A short in route in front of the linebackers, a deeper one behind them." },
  dagger: { name: "Dagger", type: "drop", form: "gun22", tt: 3.0, pro: 6, routes: { H: "seam", X: "dig@15", Y: "drag@4", Z: "comeback@15", RB: "check" }, look: ["X", "Y", "Z", "RB"], say: "The slot runs the safety off, and the dig comes in behind." },
  ycross: { name: "Y cross", type: "drop", form: "gun22", tt: 2.9, pro: 5, routes: { Y: "cross@16", X: "go", H: "out@6", Z: "dig@14", RB: "swing:R" }, look: ["Y", "H", "Z", "RB"], say: "The tight end crosses the whole field behind the linebackers." },
  mills: { name: "Mills", type: "drop", form: "gun22", tt: 3.1, pro: 6, routes: { Z: "post@14", Y: "dig@12", X: "comeback@15", H: "drag@4", RB: "check" }, look: ["Z", "Y", "H", "RB"], say: "A dig to tempt the safety, a post over his head." },
  verts: { name: "Four verticals", type: "drop", form: "gun22", tt: 3.0, pro: 6, routes: { X: "go", H: "seam", Y: "seam", Z: "go", RB: "check" }, look: ["H", "Y", "Z", "RB"], say: "Four receivers go deep. Three deep defenders cannot cover four." },
  texas: { name: "Texas", type: "drop", form: "gun22", tt: 2.5, pro: 5, routes: { RB: "angle:R", Y: "corner@10", Z: "go", X: "dig@12", H: "stick@6" }, look: ["RB", "Y", "X", "H"], say: "The back runs at the sideline, then cuts back inside his linebacker." },
  hail: { name: "Hail Mary", type: "deep", form: "gun31", tt: 3.8, pro: 6, routes: { Z: "go", H: "go", Y: "seam", X: "post@20", RB: "protect" }, look: ["H", "Z", "Y"], say: "Everybody to the end zone and hope." },
  boot: { name: "Bootleg", type: "pa", form: "single", tt: 3.0, pro: 6, fake: "oz", boot: 1, routes: { Y: "flat@4", H: "cross@13", Z: "go", X: "post@14", RB: "protect" }, look: ["H", "Y", "Z"], say: "Fake the run one way, roll out the other way with three targets in front of you." },
  yankee: { name: "Play-action shot", type: "pa", form: "ace", tt: 3.3, pro: 8, fake: "iz", routes: { X: "cross@19", Z: "post@15", Y: "protect", U: "protect", RB: "protect" }, look: ["Z", "X"], say: "Eight block, two run deep: a post and a crosser under it." },
  leak: { name: "Leak", type: "pa", form: "single", tt: 3.4, pro: 6, fake: "oz", routes: { Y: "leak", H: "cross@11", Z: "post@15", X: "go", RB: "protect" }, look: ["Y", "H", "Z"], say: "The tight end blocks, then sneaks out the other side while everyone looks away." },
  papop: { name: "Goal-line pass", type: "pa", form: "goal", tt: 2.2, pro: 6, fake: "iz", routes: { Y: "corner@5", U: "drag@4", FB: "arrow:R@2", Z: "slant@3", RB: "protect" }, look: ["FB", "Y", "U"], say: "It looks like a run up the middle, then the tight end is alone." },
  glance: { name: "Run-pass option", type: "rpo", form: "pistol", tt: 1.9, pro: 6, fake: "iz", routes: { X: "glance@6", H: "bubble", Y: "protect", Z: "stalk", RB: "protect" }, look: ["X", "H"], say: "Hand off, or throw behind the linebacker who steps up. The quarterback decides after the snap." },
  slip: { name: "Running back screen", type: "screen", form: "gun22", tt: 2.4, pro: 5, screen: "L", routes: { RB: "slip:L", X: "go", H: "seam", Y: "drag@8", Z: "dig@12" }, look: ["RB"], say: "Let the rush come, then throw over it to the back behind three linemen." },
  bubble: { name: "Bubble screen", type: "screen", form: "gun31", tt: 1.4, pro: 5, routes: { H: "bubble", Z: "stalk", Y: "stalk", X: "slant@4", RB: "protect" }, look: ["H"], say: "A quick throw to the slot with two blockers in front of him." }
};

/* ---------- running concepts. path: the ball after the handoff; ol: how the linemen step; pull: who leaves his place ---------- */
const RUN = {
  iz: { name: "Inside zone", type: "in", form: "gun22", stat: "guard", path: { gun: [[.6, -4], [1.4, -1], [2.2, 2]], under: [[.6, -4], [1.2, -1], [2, 2]] }, step: 1, say: "The whole line steps the same way and the back picks the hole." },
  oz: { name: "Outside zone", type: "out", form: "single", stat: "end", path: { gun: [[2.4, -4.4], [5.6, -1.6], [7.2, 2]], under: [[2.4, -5], [5.4, -2], [7, 2]] }, step: 2, say: "The line runs sideways and stretches the defense until a lane opens." },
  duo: { name: "Duo", type: "in", form: "ace", stat: "mid", path: { gun: [[.4, -4], [.8, -1], [1.2, 2]], under: [[.2, -4], [.8, -1], [1.2, 2]] }, step: 0, say: "Two double teams push straight ahead and the back reads one linebacker." },
  power: { name: "Power", type: "off", form: "offset", stat: "tackle", path: { gun: [[1.4, -4.4], [4, -1.2], [5, 2.4]], under: [[1.6, -4.8], [4, -1.4], [5, 2.4]] }, step: -.5, pull: { LG: [[-1.6, -2.4], [3.4, -2.2], [4.9, 2]] }, kick: { FB: [7, .6] }, say: "The backside guard pulls and leads through the hole." },
  counter: { name: "Counter", type: "off", form: "gun22", stat: "tackle", path: { gun: [[-3.2, -5], [0, -4.4], [4.2, -1], [5, 2.4]], under: [[-1.6, -5.6], [1.8, -4.4], [4.2, -1], [5, 2.4]] }, step: -.5, pull: { LG: [[-1.6, -2.4], [6.2, -.4]], LT: [[-3.4, -2.6], [3.6, -2], [4.8, 2.2]] }, say: "The back steps one way, then follows two pulling linemen the other way." },
  draw: { name: "Draw", type: "in", form: "gun22", stat: "mid", path: { gun: [[-1.6, -5.2], [-.6, -3.4], [.6, .4], [1.2, 3]], under: [[0, -6], [0, -4], [.4, 0], [1, 3]] }, step: 0, wait: .8, say: "It looks like a pass. The rushers run past the ball." },
  toss: { name: "Toss", type: "out", form: "single", stat: "end", path: { gun: [[5, -5.4], [9, -3], [10.5, 2]], under: [[4, -6.8], [8.5, -4.2], [10.8, 1.5]] }, step: 2, pull: { RT: [[5.6, -1.6], [10, .8]] }, say: "A pitch to the edge with a lineman out in front." },
  jet: { name: "Jet sweep", type: "out", form: "gun22", stat: "end", who: "H", path: { gun: [[-5, -3.4], [1, -4.2], [8, -2.6], [11.5, 2]], under: [[-5, -3], [1, -3.4], [8, -2], [11.5, 2]] }, step: 2, say: "A receiver takes the ball at full speed on his way across." },
  read: { name: "Zone read", type: "opt", form: "gun22", stat: "guard", path: { gun: [[.6, -4], [1.4, -1], [2.2, 2]], under: [[.6, -4], [1.4, -1], [2.2, 2]] }, step: 1, keep: [[-2.3, -6.7], [-6.2, -3.7], [-8, 2.5]], say: "One defender is left unblocked. The quarterback reads him and hands off or keeps." },
  sneak: { name: "Quarterback sneak", type: "sneak", form: "goal", stat: "mid", who: "QB", path: { gun: [[0, -1], [.7, 1.4]], under: [[.2, -1], [.7, 1.4]] }, step: 0, say: "The quarterback follows his center for one yard." },
  trap: { name: "Trap", type: "in", form: "iform", stat: "guard", path: { gun: [[.3, -4], [.6, -.6], [.6, 3]], under: [[.2, -4.6], [.6, -.6], [.6, 3]] }, step: 0, pull: { LG: [[-1.2, -2], [2.6, .6]] }, say: "Let one tackle through, then hit him from the side." },
  kneel: { name: "Kneel down", type: "kneel", form: "victory", stat: "mid", who: "QB", path: { gun: [[0, -3]], under: [[0, -3]] }, step: 0, say: "Take a knee and let the clock run." }
};

/* ---------- defenses ---------- */
// rush: how many go after the quarterback; deep: safeties high; box: men near the line. For the pictures and for the play engine alike
const DEF = {
  c3: { name: "Cover 3", family: "C3", kind: "zone", rush: 4, high: 1, box: 7, say: "Three deep, four underneath, four rush." },
  c1: { name: "Cover 1", family: "C1", kind: "man", rush: 4, high: 1, box: 7, say: "Man to man with one safety deep." },
  c2: { name: "Cover 2", family: "C2", kind: "zone", rush: 4, high: 2, box: 6, say: "Two safeties split the deep field, five defend underneath." },
  t2: { name: "Tampa 2", family: "C2", kind: "zone", rush: 4, high: 2, box: 6, say: "Cover 2 with the middle linebacker running deep." },
  c4: { name: "Quarters", family: "C4", kind: "zone", rush: 4, high: 2, box: 6, say: "Four defenders share the deep field." },
  c6: { name: "Cover 6", family: "C6", kind: "zone", rush: 4, high: 2, box: 6, say: "Quarters on one half of the field, Cover 2 on the other." },
  m2: { name: "2-Man", family: "2M", kind: "man", rush: 4, high: 2, box: 6, say: "Man to man underneath with two safeties deep." },
  blitz1: { name: "Man blitz", family: "C1", kind: "man", rush: 5, high: 1, box: 7, blitz: 1, say: "Five rush, one safety deep, everyone else in man." },
  c0: { name: "Zero blitz", family: "C0", kind: "man", rush: 6, high: 0, box: 8, blitz: 1, say: "Six rush and nobody is deep." },
  fire: { name: "Fire zone", family: "C3", kind: "zone", rush: 5, high: 1, box: 7, blitz: 1, say: "Five rush, three deep and three underneath in zone." },
  sim: { name: "Simulated pressure", family: "C2", kind: "zone", rush: 4, high: 2, box: 6, sim: 1, say: "A linebacker rushes, a lineman drops out. Still only four." },
  load: { name: "Loaded box", family: "C3", kind: "zone", rush: 4, high: 1, box: 8, runs: 1, say: "Eight near the line to stop the run, three deep behind them." },
  drop8: { name: "Drop eight", family: "C3", kind: "zone", rush: 3, high: 2, box: 5, say: "Three rush, eight cover." },
  goal: { name: "Goal-line front", family: "C0", kind: "man", rush: 6, high: 0, box: 9, runs: 1, goal: 1, say: "Big bodies on the line, man to man behind." },
  prevent: { name: "Prevent", family: "C4", kind: "zone", rush: 3, high: 4, box: 4, say: "Give up short passes, never the long one." }
};
/* From the history books: formations, plays and fronts of the course about the great systems. They are drawn and run like all the others,
   but the games, the drills and the library do not know them. ol: a lineman who stands somewhere else; go: men who run without the ball;
   men: [id, x, y, what he does], where "r" is a rush, "m:X" is man to man on X, and [x, depth, half width, 1 for deep] is a zone */
const OLDF = {
  singlewing: { name: "Single wing", pers: "21", qb: "gun", on: ["X", "Y"], ol: { LT: 5.85 }, say: "Four backs, a long snap, and one more lineman on the strong side", at: { X: [-3.9, -1.1], Y: [7.8, -1.1], Z: [9.7, -2.7], FB: [3.2, -2.9], RB: [-1.7, -4.6], QB: [.6, -5.5] } },
  tform: { name: "T formation", pers: "21", qb: "under", on: ["X", "Y"], say: "The quarterback under center, three backs in a row behind him", at: { X: [-5.9, -1.1], Y: [5.9, -1.1], QB: [0, -2.4], FB: [0, -5.2], RB: [-3, -5], Z: [3, -5] } },
  split: { name: "Split backs", pers: "21", qb: "under", on: ["X", "Y"], say: "Two backs side by side, ready to block, run or catch", at: { X: [-20.5, -1.1], Y: [6.1, -1.1], Z: [17.5, -2.5], QB: [0, -2.4], RB: [-2.8, -5.4], FB: [2.8, -5.4] } },
  bone: { name: "Wishbone", pers: "21", qb: "under", on: ["X", "Y"], say: "A fullback right behind the quarterback, two halfbacks behind him", at: { X: [-17, -1.1], Y: [6.1, -1.1], QB: [0, -2.4], FB: [0, -4.4], RB: [-2.7, -6.2], Z: [2.7, -6.2] } }
};
const OLDP = {
  swpower: { name: "Single wing off tackle", type: "off", form: "singlewing", who: "QB", path: { gun: [[2.6, -5], [5.9, -2.4], [6.9, 1.4], [7.3, 5]] }, step: .5, pull: { LG: [[-1.2, -2.9], [5.2, -2.7], [7.4, 2.6]] }, kick: { FB: [8.9, .7], RB: [4.9, 1.2], Z: [8.5, 3.4] }, say: "The snap goes straight to the man who runs. Everybody else is a blocker." },
  tdive: { name: "Quick dive from the T", type: "in", form: "tform", who: "RB", path: { under: [[-2.6, -1.8], [-2.5, 1.4], [-2, 5]] }, step: 0, go: { FB: [[1.6, -2.4], [2.4, .6]], Z: [[6.6, -5], [10.5, -2.6]] }, say: "The halfback is through the line before the defense knows who has the ball." },
  sweep: { name: "Power sweep", type: "out", form: "split", who: "RB", path: { under: [[1.4, -6], [6.8, -4.9], [9, -1.2], [9.4, 4]] }, step: .3, pull: { LG: [[-1.6, -3.4], [8, -3], [10.6, 3]], RG: [[2.9, -3], [9.4, -2.6], [13, 1.2]] }, kick: { FB: [5.4, -.1] }, say: "Both guards pull. The back follows them and runs where he sees grass." },
  triple: { name: "Triple option", type: "in", form: "bone", who: "FB", path: { under: [[.9, -1.7], [1.7, 1.6], [2.1, 5]] }, step: -.5, keep: [[2, -3], [5.4, -2.2], [6.4, 1.6], [6.8, 5]], go: { RB: [[2.4, -6.4], [10.5, -5.6], [13.4, -2], [14.4, 3]] }, kick: { Z: [11, 2.4] }, say: "One play, three runners. The quarterback decides twice, each time by looking at one unblocked man." }
};
const OLDD = {
  f62: { name: "6-2 front", family: "C3", kind: "zone", rush: 6, high: 1, box: 8, runs: 1, say: "Six on the line, two behind them. Made for a game without passes.", men: [["DE", -7, 1.1, "r"], ["DT", -4.2, 1.1, "r"], ["NT", -1.3, 1.1, "r"], ["NT", 1.5, 1.1, "r"], ["DT", 4.8, 1.1, "r"], ["DE", 9.2, 1.1, "r"], ["LB", -2.6, 4.2, [-5, 7, 5]], ["LB", 3.8, 4.2, [6, 7, 5]], ["CB", -11, 6.5, [-15, 13, 9, 1]], ["CB", 13.4, 6.5, [16, 13, 9, 1]], ["FS", 1, 12.5, [0, 17, 9, 1]]] },
  f52: { name: "5-2 front", family: "C2", kind: "zone", rush: 5, high: 2, box: 7, say: "Five on the line, two linebackers over the ends, four men deep.", men: [["DE", -5.9, 1.1, "r"], ["DT", -3, 1.1, "r"], ["NT", 0, 1.1, "r"], ["DT", 3, 1.1, "r"], ["DE", 7.6, 1.1, "r"], ["LB", -4.2, 4.3, [-8, 7, 7]], ["LB", 4.9, 4.3, [8, 7, 7]], ["CB", -18, 6.5, [-19, 13, 7, 1]], ["CB", 17, 6.5, [19, 13, 7, 1]], ["FS", -6.5, 11, [-6.5, 16, 7, 1]], ["SS", 6.5, 11, [6.5, 16, 7, 1]]] },
  f46: { name: "46 front", family: "C1", kind: "man", rush: 6, high: 1, box: 8, blitz: 1, runs: 1, say: "All three inside linemen are covered, six men stand on the line, and nobody knows who comes.", men: [["DE", -6.4, 1.1, "r"], ["DT", -2.2, 1.1, "r"], ["NT", 0, 1.1, "r"], ["DT", 2.2, 1.1, "r"], ["J", 5.4, 1.1, "m:Y"], ["W", 7.6, 1.1, "r"], ["M", 1.6, 4.4, "m:FB"], ["SS", -3.8, 4.4, "r"], ["CB", -19.6, 1.8, "m:X"], ["CB", 16.6, 1.8, "m:Z"], ["FS", 0, 12.5, [0, 17, 9, 1]]] }
};
// OWN: plays the student drew (own.js puts them here)
const OWN = {}, isPass = id => !!(PASS[id] || OWN[id]), isRun = id => !!RUN[id], play = id => PASS[id] || RUN[id] || OWN[id];
// for drawings only: these know the old ones too
const drawn = id => play(id) || OLDP[id], formOf = id => FORMS[id] || OLDF[id], frontOf = id => DEF[id] || OLDD[id];

/* ---------- lining up ---------- */
// the eleven of the offense, with their job on this play
function offense(o) {
  const P = o.play ? drawn(o.play) : null, F = formOf(o.form || P && P.form || "gun22"), at = { ...F.at, ...(o.at || {}) }, out = [];
  if (o.play && !P) throw new Error("unknown play " + o.play); const pass = P && P.routes, routes = { ...(pass ? P.routes : {}), ...(o.routes || {}) }, gun = F.qb !== "under";
  LINE.forEach(k => { const x = F.ol && F.ol[k] || OL[k], y = k === "C" ? -1 : -1.3; let pts = null, block = null; if (P && !pass) { if (P.pull && P.pull[k]) { pts = [[x, y], ...P.pull[k]]; block = 1; } else { pts = [[x, y], [x + P.step * .75, y + (Math.abs(P.step) > 1.5 ? 1.7 : 2.1)]]; block = 1; } } else if (P && P.screen && (k === "LG" || k === "C" || k === "LT")) { pts = [[x, y], [x - .4, y - 1], [x - (k === "LT" ? 5.6 : 6.4) - (k === "C" ? -1.2 : 0), k === "C" ? 1.8 : .6]]; block = 1; } out.push({ id: k, x, y, ol: 1, pts, block, pull: !!(P && P.pull && P.pull[k]) }); });
  Object.keys(at).forEach(k => {
    const [x, y] = at[k], q = { id: k, x, y }; out.push(q);
    if (k === "QB") { if (P && !pass && P.who === "QB") { q.pts = [[x, y], ...P.path[gun ? "gun" : "under"]]; q.ball = 1; } else if (pass) q.pts = P.boot ? [[x, y], [-1.4, -4.6], [3, -7.4], [9.5, -6.2]] : gun ? [[x, y], [x, y - (P.tt > 2.4 ? 2.2 : 1)]] : [[x, y], [x, -(P.tt > 2.8 ? 8.4 : P.tt > 2.3 ? 7 : 5)]]; else if (P && P.keep) q.keep = [[x, y], ...P.keep]; return; }
    if (P && !pass) {
      const who = P.who || "RB"; if (k === who) { q.pts = [[x, y], ...P.path[gun ? "gun" : "under"]]; q.ball = 1; q.wait = P.wait || 0; return; }
      if (P.go && P.go[k]) { q.pts = [[x, y], ...P.go[k]]; q.fake = 1; return; }
      if (P.kick && P.kick[k]) { q.pts = [[x, y], P.kick[k]]; q.block = 1; return; }
      if (k === "FB") { const g = P.path[gun ? "gun" : "under"], m = g[g.length - 1]; q.pts = [[x, y], [m[0] * .9, m[1] + 1.4]]; q.block = 1; return; }
      if (k === "RB") { q.pts = [[x, y], [x < 0 ? 2.2 : -2.2, -4]]; q.block = 1; return; }
      if (Math.abs(x) < 9) { q.pts = [[x, y], [x + P.step * .5, y + 2.2]]; q.block = 1; return; } q.pts = [[x, y], [x - Math.sign(x) * (P.type === "out" && x > 0 ? 4 : .6), 4.6]]; q.block = 1; return;
    }
    if (routes[k]) { const r = route(routes[k], x, y); q.pts = r.pts; q.route = r; q.block = r.block ? 1 : null; }
    // the back sells the faked run: to the same side as the line, away from a bootleg
    if (k === "RB" && P && P.fake && q.block && RUN[P.fake]) { const d = P.boot ? -1 : 1; q.pts = [[x, y], ...RUN[P.fake].path[gun ? "gun" : "under"].slice(0, 2).map(p => [p[0] * d, p[1]])]; q.fake = 1; }
  });
  if (o.flip) out.forEach(q => mirror(q)); return out;
}
const flipX = p => [-p[0], p[1]];
function mirror(q) { q.x = -q.x; if (q.pts) q.pts = q.pts.map(flipX); if (q.keep) q.keep = q.keep.map(flipX); if (q.route) q.route = { ...q.route, side: -q.route.side, pts: q.pts }; if (q.zone) q.zone = { ...q.zone, x: -q.zone.x }; if (q.show) q.show = flipX(q.show); return q; }

// receivers of one side, from the outside in
function sides(off) { const e = off.filter(q => !q.ol && q.id !== "QB" && !(Math.abs(q.x) < 4.5 && q.y < -3)), by = s => e.filter(q => Math.sign(q.x) === s).sort((a, b) => Math.abs(b.x) - Math.abs(a.x)); return { L: by(-1), R: by(1), back: off.filter(q => !q.ol && q.id !== "QB" && Math.abs(q.x) < 4.5 && q.y < -3) }; }
const DEEP = { c3: [[-17, 17, 10.5], [0, 18, 10], [17, 17, 10.5]], c2: [[-13, 17, 13], [13, 17, 13]], c4: [[-19, 16, 7.6], [-6.5, 15, 7], [6.5, 15, 7], [19, 16, 7.6]], c6: [[-13, 17, 13], [6, 15, 7], [19, 16, 7.6]] };
// the zones underneath: x, depth, half width
const UNDER4 = [[-17, 5.5, 6.6], [-5.6, 8, 5.6], [5.6, 8, 5.6], [17, 5.5, 6.6]], UNDER5 = [[-20.5, 5, 5.6], [-10, 8.5, 5.6], [0, 9, 5], [10, 8.5, 5.6], [20.5, 5, 5.6]], UNDER3 = [[-13, 6.5, 9], [0, 8, 6], [13, 6.5, 9]];
/* The eleven of the defense for a call against this offense. o: { call, show (the call they pretend to play), base ("nickel", "base", "dime"), press }.
   Each gets x, y and one of: rush (a path to the quarterback), zone {x, y, w}, man (id of the receiver) */
function defense(o, off) {
  const D = frontOf(o.call); if (!D) throw new Error("unknown defense " + o.call);
  if (D.men) { const out = D.men.map(([id, x, y, job]) => ({ id, x, y, d: 1, ...(/^(DE|DT|NT)$/.test(id) ? { dl: 1 } : {}), ...(job === "r" ? { rush: 1, late: 0 } : typeof job === "string" ? { man: job.slice(2) } : { zone: { x: job[0], y: job[1], w: job[2], ...(job[3] ? { deep: 1 } : { under: 1 }) } }) })); if (o.flip) out.forEach(mirror); return out; }
  const S = sides(off), wide = S.L.length + S.R.length, te = off.find(q => q.x > 4.5 && q.x < 7.5 && q.y > -2), teL = off.find(q => q.x < -4.5 && q.x > -7.5 && q.y > -2);
  const heavy = off.filter(q => !q.ol).filter(q => ["FB", "U"].includes(q.id)).length, base = o.base || (D.goal ? "goal" : heavy || o.call === "load" ? "base" : o.call === "drop8" || o.call === "prevent" ? "dime" : "nickel"), out = [], add = (id, x, y, more) => { const q = { id, x, y, d: 1, ...more }; out.push(q); return q; };
  // the front: strength toward the tight end. Techniques: 1 beside the center, 3 outside the guard, 5 outside the tackle, 9 outside the tight end
  const eR = te ? 7 : 5.1, eL = teL ? -7 : -5.1, front = D.goal ? [["DE", eL, 1.2], ["DT", -2.9, 1.1], ["NT", -.9, 1.1], ["NT", .9, 1.1], ["DT", 2.9, 1.1], ["DE", eR, 1.2]] : o.odd ? [["DE", -4.4, 1.2], ["NT", 0, 1.1], ["DE", 4.4, 1.2]] : [["DE", eL, 1.2], ["NT", -.95, 1.1], ["DT", 2.85, 1.1], ["DE", eR, 1.2]];
  front.forEach(([id, x, y]) => add(id, x, y, { dl: 1 }));
  const cb = (s, list) => { const w = list[0], man = D.kind === "man", y = o.press || D.kind === "man" && !["m2"].includes(o.call) || D.goal ? 1.8 : o.call === "c2" || o.call === "t2" || o.call === "c6" && s < 0 ? 5 : o.call === "prevent" ? 12 : 7, tight = w && Math.abs(w.x) < 8, x = !w ? s * 12 : tight ? w.x + s * 4.4 : w.x - s * (man ? .9 : -.6); return add("CB", x, tight ? Math.max(3, Math.min(y, 4.6)) : y, { side: s, on: w && w.id }); };
  const cL = cb(-1, S.L), cR = cb(1, S.R), many = S.R.length >= S.L.length ? 1 : -1; const slot = (S.L.length > 1 && S.L[1].x < -7.5 ? S.L[1] : null) || (S.R.length > 1 && S.R[1].x > 7.5 ? S.R[1] : null) || S.R[1] || S.L[1];
  const need = 11 - out.length, backs = []; let N = null, M, W, B, F, SS;
  const high = o.show ? DEF[o.show].high : D.high;
  if (base === "nickel" || base === "dime") { const stacked = slot && [S.L, S.R].some(g => g.includes(slot) && g[0] !== slot && Math.abs(g[0].x - slot.x) < 2.5); N = add("N", slot ? slot.x - Math.sign(slot.x) * (stacked ? 3.2 : .5) : 8, stacked ? 5.4 : slot && Math.abs(slot.x) > 7.5 ? 4.6 : 4.4); backs.push(N); }
  if (base === "dime") { const s2 = [...S.L.slice(1), ...S.R.slice(1)].find(q => q !== slot); B = add("DB", s2 ? s2.x : -4, 7); backs.push(B); }
  if (base === "goal") { M = add("M", 1.4, 4); W = add("W", -1.8, 4); backs.push(W, M); } else { W = base === "dime" ? null : add("W", -2.6, 4.6); if (W) backs.push(W); M = add("M", W ? 2 : 0, 4.6); backs.push(M); if (base === "base" && !o.odd) { B = add("S", te ? 8.2 : 6.4, 3.6); backs.push(B); } if (o.odd) { const j = add("J", -6.4, 1.6), k = add("S", te ? 8 : 6.4, 1.6); backs.push(j, k); } }
  // safeties
  const left = 11 - out.length, spots = high >= 2 ? [[-8.5, 12.5], [8.5, 12.5]] : high === 1 ? [[0, 13.5], D.box >= 8 && !o.show && B && base !== "dime" ? [-7, 4.6] : D.box >= 8 && !o.show ? [te ? 8.8 : 6.5, 3.8] : B && base !== "dime" ? [te ? 5.1 : 4.4, 5.5] : [te ? 8.2 : 6.5, 5.4]] : [[-4.6, 5.4], B && base !== "dime" ? [te ? 5.1 : 4.4, 5.5] : [te ? 8.2 : 5.8, 4.4]];
  if (left > 0) { F = add("FS", spots[0][0], spots[0][1]); if (left > 1) SS = add("SS", spots[1][0], spots[1][1]); if (left > 2) { const j = add("LB", -5, 4.4); backs.push(j); } }
  const DL = out.filter(q => q.dl), rushTo = (q, late) => { q.rush = 1; q.late = late || 0; };
  /* who does what */
  const call = o.call, under = (zones, men) => { const z = zones.slice().sort((a, b) => a[0] - b[0]), m = men.filter(Boolean).slice().sort((a, b) => a.x - b.x); m.forEach((q, i) => { const k = m.length <= z.length ? z[i + Math.floor((z.length - m.length) / 2)] : z[Math.min(i, z.length - 1)]; if (k) q.zone = { x: k[0], y: k[1], w: k[2], under: 1 }; }); }, deep = (zones, men) => { men.filter(Boolean).slice().sort((a, b) => a.x - b.x).forEach((q, i) => { const k = zones[i]; if (k) q.zone = { x: k[0], y: k[1], w: k[2], deep: 1 }; }); };
  const manUp = (men, extra) => { // pair defenders with receivers so that nobody runs far
    const rec = [...S.L, ...S.R, ...S.back].filter(q => q.id !== cL.on && q.id !== cR.on); cL.man = cL.on; cR.man = cR.on; const free = men.filter(Boolean).slice(); rec.sort((a, b) => Math.abs(b.x) - Math.abs(a.x)).forEach(r => { if (!free.length) return; let best = 0, bd = 1e9; free.forEach((q, i) => { const c = Math.abs(q.x - r.x) + (S.back.includes(r) && !["M", "W", "LB", "S"].includes(q.id) ? 9 : 0) + (!S.back.includes(r) && Math.abs(r.x) > 9 && ["M", "W", "LB"].includes(q.id) ? 9 : 0); if (c < bd) { bd = c; best = i; } }); free.splice(best, 1)[0].man = r.id; }); return free; };
  if (call === "sim") { DL.forEach(q => rushTo(q)); const e = DL[0]; e.rush = 0; rushTo(W || M, .1); under(UNDER5, [cL, e, M === W ? null : (W ? M : null), N || B, cR].concat(out.filter(q => q.id === "LB"))); deep(DEEP.c2, [F, SS]); }
  else DL.forEach(q => rushTo(q));
  if (["c3", "load"].includes(call)) { deep(DEEP.c3, [cL, F, cR]); under(UNDER4, [...backs, SS].slice(0, 5)); if (backs.length + 1 > 4) { const x = [...backs].find(q => q.id === "S"); if (x) { x.zone = null; x.rush = 1; } under(UNDER4, [...backs.filter(q => q !== x), SS]); } }
  else if (call === "drop8") { const e = DL[1]; e.rush = 0; deep(DEEP.c3, [cL, F, cR]); under(UNDER5.map(z => [z[0] * .88, z[1], z[2]]), [...backs, SS, e]); }
  else if (call === "c2") { deep(DEEP.c2, [F, SS]); under(UNDER5, [cL, ...backs, cR]); }
  else if (call === "t2") { deep(DEEP.c2, [F, SS]); under([UNDER5[0], [-8, 8, 6], [8, 8, 6], UNDER5[4]], [cL, ...backs.filter(q => q !== M), cR]); M.zone = { x: 0, y: 15, w: 5.5, deep: 1 }; if (backs.length > 3) { } }
  else if (call === "c4") { deep(DEEP.c4, [cL, F, SS, cR]); under(UNDER3, backs); }
  else if (call === "c6") { deep(DEEP.c6, [F, SS, cR]); cL.zone = { x: -20.5, y: 5, w: 5.6, under: 1 }; under([[-9, 8, 6], [1, 8.5, 5], [13, 6, 8]], backs); }
  else if (call === "prevent") { DL[1].rush = 0; deep(DEEP.c4.map(z => [z[0], z[1] + 8, z[2]]), [cL, F, SS, cR]); under([[-17, 13, 7], [-6, 13, 6], [6, 13, 6], [17, 13, 7]], [...backs, DL[1]]); [F, SS].forEach(q => { q.y = 18; }); }
  else if (call === "fire") { const b = N || B || W; rushTo(b, .1); const down = b === N && slot && slot.x < 0 && high >= 2 ? F : SS, mid = down === F ? SS : F; if (b === N && slot && high < 2) SS.x = N.x - Math.sign(slot.x) * 2.2; deep(DEEP.c3, [cL, mid, cR]); under(UNDER3, [...backs.filter(q => q !== b), down].slice(0, 3)); }
  else if (call === "c1") { F.zone = { x: 0, y: 17, w: 9, deep: 1 }; const f = manUp([...backs, SS]); f.forEach((q, i) => { q.zone = { x: i ? 7 : 0, y: 8, w: 4.6, under: 1, rat: 1 }; }); }
  else if (call === "m2") { deep(DEEP.c2, [F, SS]); const f = manUp(backs); f.forEach(q => { q.zone = { x: 0, y: 8, w: 5, under: 1, rat: 1 }; }); }
  else if (call === "blitz1") { F.zone = { x: 0, y: 17, w: 9, deep: 1 }; const b = [...backs].filter(q => ["M", "W", "LB", "S"].includes(q.id))[0] || backs[0]; rushTo(b, .1); manUp([...backs.filter(q => q !== b), SS]).forEach(q => { q.zone = { x: 0, y: 8, w: 4.6, under: 1, rat: 1 }; }); }
  else if (call === "c0" || call === "goal") { const f = manUp([...backs, F, SS].filter(Boolean)); f.forEach(q => rushTo(q, .1)); let r = out.filter(q => q.rush).length; if (r < D.rush) out.filter(q => q.man && S.back.some(b => b.id === q.man)).slice(0, D.rush - r).forEach(q => { q.rush = 1; q.man = null; }); }
  out.forEach(q => { if (!q.rush && !q.zone && !q.man) q.zone = { x: Math.max(-12, Math.min(12, q.x * 1.6)), y: 8, w: 5, under: 1 }; });
  // nobody stands on somebody else's feet: whoever does takes the nearest free spot beside him
  const taken = (q, x) => out.some(p => p !== q && Math.abs(p.x - x) < 1.9 && Math.abs(p.y - q.y) < 1.8);
  ["SS", "FS", "DB", "N", "LB", "S", "CB", "W", "M"].forEach(id => out.filter(q => q.id === id && !q.dl && taken(q, q.x)).forEach(q => { const s = q.x > 0 ? -.5 : .5; for (let k = 1; k < 11; k++) { const x = [q.x + s * k, q.x - s * k].find(v => Math.abs(v) < EDGE && !taken(q, v)); if (x != null) { q.x = x; break; } } }));
  if (o.flip) out.forEach(mirror); return out;
}
/* who blocks whom on a pass. The line and the tight ends take the rushers from left to right without crossing, with the shortest ways in all; the back takes what is left.
   Gives { out: Map blocker -> rusher, free: rushers nobody blocks } */
function matchUp(off, def) {
  const R = def.filter(q => q.rush).sort((a, b) => a.x - b.x), near = q => q.ol || q.block && Math.abs(q.x) < 9 && q.y > -4, L = off.filter(near).sort((a, b) => a.x - b.x), n = L.length, m = R.length, W = (b, r) => { const d = Math.abs(b.x - r.x); return d > 6.5 ? 99 : d + (b.ol ? r.dl ? 0 : 1 : r.dl ? 3 : .5); }, alone = r => r.dl ? 12 : 5; // a lineman left alone is worse than a blitzer: the back can take that one
  const C = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0)); for (let j = 1; j <= m; j++) C[0][j] = C[0][j - 1] + alone(R[j - 1]);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) C[i][j] = Math.min(C[i - 1][j], C[i][j - 1] + alone(R[j - 1]), C[i - 1][j - 1] + W(L[i - 1], R[j - 1]));
  const out = new Map(), free = []; let i = n, j = m; while (j > 0) { if (i && C[i][j] === C[i - 1][j]) i--; else if (C[i][j] === C[i][j - 1] + alone(R[j - 1])) free.push(R[--j]); else out.set(L[--i], R[--j]); }
  off.filter(q => q.block && !near(q) && Math.abs(q.x) < 9).forEach(q => { if (!free.length) return; let k = 0; free.forEach((r, z) => { if (Math.abs(r.x - q.x) + (r.dl ? 2 : 0) < Math.abs(free[k].x - q.x) + (free[k].dl ? 2 : 0)) k = z; }); if (Math.abs(free[k].x - q.x) < 8.5) out.set(q, free.splice(k, 1)[0]); });
  return { out, free };
}
// the men in the box: near enough to the line and to the ball to stop a run
const box = def => def.filter(q => Math.abs(q.x) <= 9 && q.y <= 5.6);

/* ---------- a legal formation ---------- */
// at least seven on the line, the ends of the line eligible, nobody covered
function legal(on, all) { const n = on.length + 5, L = on.filter(q => q.x < 0), T = on.filter(q => q.x > 0); return { n, ok: n >= 7, covered: [...L.sort((a, b) => a.x - b.x).slice(1), ...T.sort((a, b) => b.x - a.x).slice(1)].map(q => q.id) }; }

// looked up with words from outside, so they hold nothing but their own names
[PASS, RUN, OWN, DEF, FORMS, OLDF, OLDP, OLDD, ROLE, PLAIN, R, ROUTE_NAMES].forEach(o => Object.setPrototypeOf(o, null));
const api = { HALF, EDGE, OL, LINE, FORMS, PERS, ROLE, PLAIN, R, ROUTE_NAMES, ROUTE_STAT, PASS, RUN, OWN, DEF, OLDF, OLDP, OLDD, DEEP, UNDER3, UNDER4, UNDER5, route, offense, defense, matchUp, box, sides, legal, isPass, isRun, play, drawn, form: formOf, front: frontOf, clampX, mirror };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Plays = api;
})(typeof window === "undefined" ? globalThis : window);
