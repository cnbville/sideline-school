/* The referee's signals as small figures, with what each one costs. Penalty yards follow the 2026 NFL rules. */
(function () {
"use strict";
// arms: [elbow, hand] for the arm on the left and on the right of the picture. The shoulders are at (44,50) and (76,50)
const LIST = [
  { id: "touchdown", name: "Touchdown", cost: "6 points", what: "Both arms straight up. The same sign means that a field goal, an extra point or a two-point try is good.", l: [[42, 28], [42, 6]], r: [[78, 28], [78, 6]] },
  { id: "firstdown", name: "First down", cost: "4 new tries", what: "One arm points toward the end zone that the offense attacks.", l: [[38, 70], [42, 90]], r: [[96, 48], [116, 46]], arrow: "M104 34h14" },
  { id: "incomplete", name: "No good", cost: "Nothing counts", what: "Both arms sweep from side to side. An incomplete pass, a missed kick or a penalty that was declined.", l: [[26, 66], [8, 74]], r: [[94, 66], [112, 74]], arrow: "M22 88q38 14 76 0" },
  { id: "safety", name: "Safety", cost: "2 points", what: "Palms together above the head. The offense was brought down in its own end zone.", l: [[40, 28], [58, 10]], r: [[80, 28], [62, 10]] },
  { id: "timeout", name: "Timeout", cost: "Clock stops", what: "Hands cross back and forth above the head.", l: [[36, 32], [66, 12]], r: [[84, 32], [54, 12]], arrow: "M44 2h32" },
  { id: "falsestart", name: "False start", cost: "5 yards", what: "An offensive player moves before the snap. The play is stopped at once. The forearms roll around each other.", l: [[36, 70], [66, 66]], r: [[84, 70], [54, 74]], arrow: "M44 86q16 12 32 0" },
  { id: "offside", name: "Offside", cost: "5 yards", what: "A defender is over the line when the ball is snapped, or runs into the offense before it. Hands on the hips.", l: [[28, 70], [48, 86]], r: [[92, 70], [72, 86]] },
  { id: "delay", name: "Delay of game", cost: "5 yards", what: "The play clock ran out before the snap. The arms are folded.", l: [[36, 72], [74, 64]], r: [[84, 72], [46, 64]] },
  { id: "motion", name: "Illegal motion or shift", cost: "5 yards", what: "Somebody moves toward the line at the snap, or two players move at once. One flat arm sweeps sideways.", l: [[38, 70], [42, 90]], r: [[94, 58], [112, 60]], arrow: "M84 76h26" },
  { id: "ineligible", name: "Ineligible receiver downfield", cost: "5 yards", what: "A lineman is more than a yard past the line when a pass is thrown. One hand on top of the cap.", l: [[38, 70], [42, 90]], r: [[92, 32], [64, 12]] },
  { id: "holding", name: "Holding", cost: "10 yards, or 5 and a first down", what: "Grabbing a player who does not have the ball. 10 yards on the offense, 5 yards and a new first down on the defense. One hand holds the other wrist.", l: [[32, 68], [62, 62]], r: [[88, 66], [68, 42]] },
  { id: "blockback", name: "Illegal block in the back", cost: "10 yards", what: "Pushing somebody from behind. Most common on kick and punt returns. One arm reaches to the back.", l: [[38, 70], [42, 90]], r: [[96, 66], [80, 78]], arrow: "M100 84l-14 6" },
  { id: "interference", name: "Pass interference", cost: "The spot, or 10 yards", what: "Contact that stops somebody from catching a pass in the air. On the defense: first down where it happened. On the offense: 10 yards back. Both hands push forward.", l: [[34, 48], [36, 30]], r: [[86, 48], [84, 30]], push: 1 },
  { id: "grounding", name: "Intentional grounding", cost: "10 yards and the down", what: "The quarterback throws the ball away to escape a sack, with no receiver near it. In the end zone it is a safety. Both arms wave across the body.", l: [[34, 74], [18, 92]], r: [[70, 74], [54, 92]], arrow: "M30 104l-14 6" },
  { id: "personal", name: "Personal foul", cost: "15 yards", what: "Dangerous hits: roughing the passer, unnecessary roughness, a hit to the head. On the defense it also gives a first down. One wrist strikes the other above the head.", l: [[34, 34], [62, 18]], r: [[86, 34], [58, 10]] },
  { id: "facemask", name: "Face mask", cost: "15 yards", what: "Grabbing or twisting the bars of a helmet. One fist in front of the face.", l: [[38, 70], [42, 90]], r: [[88, 60], [66, 36]] },
  { id: "unsportsmanlike", name: "Unsportsmanlike conduct", cost: "15 yards", what: "Taunting, fighting or abusing an official. Two of these and the player is out of the game. Both arms straight out.", l: [[24, 50], [4, 50]], r: [[96, 50], [116, 50]] }
];
function draw(id, cls) {
  const s = LIST.find(x => x.id === id); if (!s) return ""; const arm = (from, p) => `<path class="sg-a" d="M${from}L${p[0]}L${p[1]}"/><circle class="sg-h" cx="${p[1][0]}" cy="${p[1][1]}" r="${s.push ? 6.500 : 5}"/>`;
  return `<svg class="signal ${cls || ""}" viewBox="-4 -6 128 150" role="img" aria-label="Referee signal: ${s.name}"><path class="sg-l" d="M53 100L50 140M67 100L70 140"/><path class="sg-b" d="M42 46Q60 38 78 46L73 102H47Z"/><path class="sg-s" d="M50 43v59M57 41.500v60.500M64 41.500v60.500M71 43.500v58"/><circle class="sg-f" cx="60" cy="27" r="11"/><path class="sg-c" d="M48.500 23a11.500 11.500 0 0 1 23 0l5 1.500H48.500z"/>${arm("44 50", s.l)}${arm("76 50", s.r)}${s.arrow ? `<path class="sg-m" d="${s.arrow}"/>` : ""}</svg>`;
}
window.Signals = { LIST, draw };
})();
