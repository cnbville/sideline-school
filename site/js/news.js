/* New in the school: a row of cards on the home page until it is put away. New cards go to the top, with the version they come with.
   Whoever has put the row away only sees what came later. */
(function () {
"use strict";
const { esc, art } = window.UI, KEY = "sideline-news";
const NEW = [
  ["1.6", "library-formations", "Who is that?", "Tap a player in any picture that stands still, and read who he is and what he does", "#0f766e", "mesh"],
  ["1.5", "listen", "Listen to a lesson", "A voice reads it to you and waits at every question. The button is at the top of each lesson", "#1d4ed8", "verts"],
  ["1.5", "drill-words", "Know the words", "One meaning, four words. A drill with the whole word list", "#9d174d", "stick"],
  ["1.5", "habits", "The report on you", "How often they guess your next call, what gives you away, and what to call instead", "#5b6478", "counter"],
  ["1.5", "cards", "Sideline cards", "Eight pages to print: fourth down, two points, the clock, what beats what", "#c2571a", "smash"],
  ["1.5", "course-systems", "Course 13: The great systems", "From the single wing to today: 30 ideas, and a system of your own", "#9a3412", "toss"],
  ["1.5", "season", "A season as coordinator", "Seven weeks with a small team: scouting, practice, the game, and Monday", "#a71930", "counter"],
  ["1.5", "course-special", "Course 11: Special teams", "Kickoffs, punts and field goals, with a punt lab", "#0e7490", "unit:punt"],
  ["1.5", "course-positions", "Course 12: Every position up close", "What each of the 22 men does, and how he is judged", "#4d7c0f", "bubble"],
  ["1.5", "library-tools", "Tap any man", "Pick a play and a defense, tap a player and read his job", "#6d28d9", "def:c3"],
  ["1.5", "search", "Search", "One word, and every lesson, play and tool that has it", "#1f4fbf", "verts"]
];
const num = v => v.split(".").reduce((a, b) => a * 1000 + +b, 0), seen = () => { try { return num(localStorage.getItem(KEY) || "0"); } catch (e) { return 0; } };
// a card only leads to something that is there
const there = h => { const m = h.match(/^(course|drill|library)-(.+)$/); return h.startsWith("lesson-") ? true : !m ? (window.PAGES || []).some(p => p.re.test(h)) : m[1] === "course" ? window.School.courses.some(c => c.id === m[2]) : m[1] === "library" || window.Drills.LIST.some(d => d.id === m[2]); };
// the lesson that comes next, if there is a voice to read it
const nextLesson = () => { const L = window.Page.LESSONS; return window.Voice.kind ? "lesson-" + (L.find(l => !window.Store.passed(l.id)) || L[0]).id : ""; };
const shelf = () => {
  const old = seen(), L = NEW.filter(x => num(x[0]) > old).map(x => [x[1] === "listen" ? nextLesson() : x[1], ...x.slice(2)]).filter(x => x[0] && there(x[0])); if (!L.length) return "";
  return window.Page.shelf("New in the school", '<button type="button" class="linkish" id="news-off">Put away</button>', L.map(([h, t, s, color, a]) => `<a class="drillcard" style="--accent:${color}" href="#${h}">${art(a)}<span class="dc-text"><b>${esc(t)}</b><small>${esc(s)}</small></span><span class="st-pill">New</span></a>`).join(""), "rail-news");
};
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("#news-off"); if (!b) return; try { localStorage.setItem(KEY, NEW[0][0]); } catch (x) {} const s = b.closest(".st-shelf"); if (s) s.remove(); });
window.News = { shelf };
})();
