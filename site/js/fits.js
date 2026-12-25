/* What each play does to each defense: -2 (runs into the teeth of it) to +2 (made for it), with the reason in plain words.
   The size of these effects is coaching judgment, not a measurement; the base rates they are added to come from real games. */
(function (root) {
"use strict";
const T = `
slants|c0|2|Nobody is deep. A slant caught in stride can go the whole way.
slants|c1,blitz1|1|A slant wins inside against man to man, and the ball is gone before the rush arrives.
slants|c3,load|1|One flat defender per side has to choose between the slant and the flat.
slants|fire|1|Only three defend underneath, so somebody is late to the slant or to the flat.
slants|c2,t2|-1|The cornerback sits in the flat and the linebackers sit inside. Both throws are taken.
slants|m2|-1|The corners play inside with help over the top, which is exactly where slants go.
slants|drop8|-1|Eight defenders fill the lanes that slants need.
slants|sim|-1|The lineman who drops out stands right where the slant is going.
stick|c3,load|1|The flat route pulls the flat defender away and the tight end turns around alone.
stick|c4|1|Quarters keeps four men deep, so the short middle belongs to you.
stick|fire|1|With three men underneath, one of the two short routes comes open at once.
stick|blitz1,c0|1|The ball is out before the extra rushers get home.
stick|m2|-1|The man defenders play tight underneath because they have help deep.
stick|drop8|-1|With five or more underneath, somebody is already sitting on the stick.
hitches|c3,load|1|The corners back up to protect the deep ball, and a hitch stops in front of them.
hitches|c4,prevent|1|The corners give up everything short. Take it.
hitches|fire|1|The corners bail deep behind the pressure and leave the hitch.
hitches|c1|-1|A receiver who stops is easy to cover for a man who stands next to him.
hitches|c2,t2|-1|The corners squat at 5 yards, right on top of the hitch.
hitches|m2|-2|Tight man underneath with two safeties behind it. A route that stops is covered.
outs|c3,load|1|The corner turns deep and the out breaks in front of him.
outs|c4|1|The corners play soft, so the sideline at 5 yards is free.
outs|m2|1|The corners guard the inside. An out runs away from them.
outs|c2,t2|-2|The cornerback waits in the flat. Throws like this come back as touchdowns the wrong way.
outs|c6|-1|On one side the cornerback is waiting in the flat.
snag|c3,load|1|Three receivers form a triangle around two defenders. One is always open.
snag|c2,t2|1|The corner cannot take the flat and the corner route behind him at the same time.
snag|c1,c0,blitz1|1|Receivers who start in a bunch get in the way of the men chasing them.
snag|fire|1|There is no third defender on that side to complete the triangle.
snag|drop8|-1|Too many bodies underneath. The hole the snag looks for is filled.
fade|c0,goal|1|One on one with nobody behind him. That is the matchup a fade is for.
fade|blitz1|1|The rush leaves your receiver alone with one man, and the ball is out early.
fade|c3,load|-1|The corner plays from on top and waits for the ball.
fade|c4,c6|-1|The corner is already deeper than the receiver.
fade|m2|-2|A corner underneath and a safety over the top of the same receiver.
curlflat|c3,load|2|This was drawn up for Cover 3: the flat defender cannot cover the curl and the flat.
curlflat|c4|1|The flats are empty in quarters and the curl settles in front of the deep corner.
curlflat|fire|1|Three underneath defenders cannot reach both the curl and the flat.
curlflat|c1,blitz1|-1|Curls take time and man defenders stay attached to them.
curlflat|c2,t2|-1|Five men underneath sit in the curl and the flat on both sides.
curlflat|m2|-2|Man defenders underneath the curl, safeties above it.
curlflat|c0|-2|A 12-yard curl needs more time than six rushers will give you.
curlflat|drop8|-1|Eight in coverage leave no hole for a curl.
mesh|c1|2|Two defenders have to run through each other. One of the crossers comes out free.
mesh|m2|1|Man defenders chase across the field, and the safeties are too deep to help.
mesh|c0,blitz1|1|Every defender follows a man. Traffic beats him.
mesh|goal|1|Crossing bodies near the goal line are the hardest thing to cover man to man.
mesh|c3,load|-1|Zone defenders do not chase. They pass the crossers on to each other.
mesh|t2|-1|The underneath zones simply wait for the crossers to arrive.
mesh|drop8|-2|Five men stand in the lane where the crossers run.
smash|c2|2|The corner must choose: jump the hitch or drop under the corner route. The safety is too far inside.
smash|t2|1|The corner is still alone against two receivers.
smash|c6|1|On the Cover 2 side the corner is alone against two receivers.
smash|sim|1|Behind the disguise it is Cover 2, and the corner route beats that.
smash|c3,load|-1|The deep third corner is standing where the corner route goes.
smash|c4|-1|Quarters keeps two men over the corner route.
smash|m2|-1|A trailing man underneath and a safety above the corner route.
smash|c0|-1|The corner route needs more time than you have.
flood|c3,load|2|Three receivers at three depths against two defenders on that side.
flood|c2|1|The corner and the safety have to split three receivers.
flood|fire|1|The flat defender on that side is the one who rushed, or he is late.
flood|c4|-1|Quarters puts a safety on top of the deep out.
flood|m2|-1|Everyone on that side has a man and a safety behind him.
flood|c0|-1|The deep out needs time you do not have.
levels|c2|1|The dig settles behind the linebackers and in front of the safeties.
levels|t2|1|The middle linebacker runs deep, so the short middle opens up.
levels|c4|1|The safeties stay deep and only three men cover the middle underneath.
levels|drop8|-1|There are enough defenders for both levels.
levels|c0|-1|The dig comes open after the rush gets home.
dagger|c3,load|1|The seam route drags the deep safety away and the dig comes in behind the linebackers.
dagger|c1|1|The only deep safety follows the seam and leaves the dig one on one.
dagger|c2|1|The seam splits the safeties and pulls one of them off the dig.
dagger|c4|1|The safeties run with the seam, and nobody is left at 15 yards.
dagger|t2|-1|The middle linebacker is dropping right into the window of the dig.
dagger|blitz1|-1|This takes 3 seconds. Five rushers rarely give you 3 seconds.
dagger|fire|-1|Slow to develop against a fifth rusher.
dagger|c0|-2|Six are coming and the ball is not out for 3 seconds.
dagger|drop8|-1|The windows are small with eight men dropping.
ycross|c1|2|The man on the tight end has to chase him across the whole field.
ycross|c2|1|The crosser runs into the hole between the linebackers and the far safety.
ycross|c4|1|The safeties are busy with the vertical routes when the crosser arrives.
ycross|c0|-1|A route across the field is too slow against six rushers.
ycross|drop8|-1|There is a defender waiting in every window the crosser runs through.
mills|c4|2|The safety steps up to the dig and the post goes over his head.
mills|c2|1|The safety is held by the dig, and the post runs to the middle that Cover 2 leaves open.
mills|c1|1|The one deep safety has to pick the dig or the post.
mills|c3|0|The deep middle man stays home and takes the post away. The dig is still there.
mills|c0,blitz1|-1|The post needs time and you are short of blockers.
mills|fire|-1|Three deep and pressure: the post is covered and the clock in your head runs out.
mills|m2|-1|Two safeties sit on top of the post.
verts|c3,load|2|Three deep defenders against four deep routes. The seams are open.
verts|c1|1|One safety cannot help on both seams.
verts|c2|1|The seams run between the two safeties and the corners let the outside go.
verts|fire|1|Only three deep, and nobody carries the seams from underneath.
verts|t2|-1|The middle linebacker runs with the seam. That is why teams play Tampa 2.
verts|c4,c6|-2|Four deep defenders for four deep routes.
verts|m2|-1|Every receiver has a man on his hip and the safeties are above.
verts|drop8,prevent|-2|The deep field is full.
verts|c0|-1|One on one everywhere, but the ball has to leave before the routes get deep.
texas|t2|2|The middle linebacker runs deep and leaves the spot where the back cuts in.
texas|c1,m2|2|A running back against a linebacker in open space is a win for the back.
texas|blitz1|1|One linebacker rushes and the other is alone with your back.
texas|c2|1|The seam opens between the linebackers.
texas|c4|1|Only three defend underneath and the tight end has moved one of them.
texas|drop8|-1|The middle is crowded and the back has nowhere to cut.
hail|prevent|-1|They are standing at the goal line waiting for it.
boot|c1|1|The crossing route runs away from the man who covers it, and nobody is left for the quarterback.
boot|load|1|Eight defenders step toward the fake and the back side is empty.
boot|c3|1|The linebackers step up for the run and the crosser runs in behind them.
boot|blitz1,fire,c0|-1|A rusher from the edge meets the quarterback as he turns around.
boot|c4|-1|The safeties are free to come down on the crosser.
yankee|load|2|Eight men step up for the run and two receivers are behind them.
yankee|c1|1|One safety, two deep receivers: he cannot be right.
yankee|c3|1|The deep middle man has to choose between the crosser and the post.
yankee|c4|1|The safety takes the crosser and the post is one on one.
yankee|t2,m2|-1|Two safeties deep and only two receivers to look at.
yankee|drop8,prevent|-2|Two receivers against eight defenders.
yankee|c0|-1|Even with eight blockers, a 3-second play is a risk against six rushers.
leak|c1|2|The man who should cover the tight end sees him block and stops watching.
leak|load|2|Everybody runs with the fake. The tight end is alone on the other side.
leak|c3|1|The flow of the defense goes one way and the tight end the other.
leak|c0,blitz1|-1|The quarterback has to wait for this one, and he has company.
leak|drop8,prevent|-1|Eight men drop. Nobody chases the fake.
papop|goal|2|Nine men are lined up to stop the run. One step forward and the pass is open.
papop|load,c0,c1|1|They have to respect the run this close to the goal line.
glance|load|2|The extra man in the box leaves the slant window behind him empty.
glance|c3|1|The linebacker steps toward the run and the throw goes into the spot he left.
glance|c2,c6|1|The box is light, so the quarterback just hands it off.
glance|drop8|1|Nobody is left in the box. Hand it off.
glance|c1,blitz1|-1|In man to man nobody can be put in two minds. The receiver is simply covered.
glance|m2|-1|The throw is covered tight. Only the run is left.
slip|c0|2|Everybody rushes past the back who catches the ball.
slip|m2|2|The defenders have turned their backs and run downfield with the receivers.
slip|blitz1,fire|1|The rush comes hard and the ball goes over it.
slip|prevent|1|There is a lot of room in front of a defense that plays this deep.
slip|drop8|-2|Only three rush. Eight are waiting for the screen.
slip|sim|-1|The lineman who dropped out is standing next to your back.
bubble|load|1|The extra man in the box is missing outside. You have more blockers than they have defenders.
bubble|c4|1|The defensive backs are deep and have to run a long way to make the tackle.
bubble|prevent|1|Free yards in front of the defense.
bubble|fire|1|The slot defender rushed and nobody is over your receiver.
bubble|c2,t2|-1|The corner is close to the line and arrives before the blocks do.
bubble|c1,m2|-1|Everyone has a man and stands right on top of him.
bubble|drop8|-1|Eight men are watching the ball.
iz|c2,t2,c6|1|Two safeties deep leave a light box. You have a blocker for everybody.
iz|m2|1|A light box, and most defenders have their backs to the ball.
iz|drop8,prevent|2|There are five blockers for four or five men.
iz|load|-1|Eight men in the box and seven blockers. Somebody is free.
iz|fire|-1|The rushers shoot into the gaps the line is stepping to.
iz|c0|-1|There is a defender in every gap.
iz|goal|-1|Big bodies in every gap inside.
oz|c1|1|The defenders outside follow receivers and turn away from the run.
oz|m2|1|The corners have their backs to the play.
oz|drop8|1|There are not enough bodies to string the run out.
oz|c2,t2|-1|The corner is close to the line and turns the run back inside.
oz|c4|-1|The safeties read run and come downhill fast.
oz|load,fire|-1|The extra man on the edge gets there first.
duo|c2,t2,sim|1|Double teams move the tackles, and the box is light.
duo|drop8,prevent|1|The double teams meet only one linebacker.
duo|load,blitz1,c0|-1|The double teams have no time to form when linebackers run through.
power|c2,t2,m2|1|The pulling guard gives you one more blocker than a light box can match.
power|drop8|1|Two extra blockers at the hole and nobody to meet them.
power|load|-1|There is an unblocked man waiting at the hole.
power|fire|-1|A rusher runs into the space the guard just left.
counter|blitz1,c0|1|Defenders who run the wrong way for one step are out of the play.
counter|c1|1|The linebackers follow the first step and the ball goes the other way.
counter|m2|1|A light box that has to deal with two pulling linemen.
counter|sim|1|The dropping lineman leaves his gap open.
counter|fire|-1|Somebody comes through before the pullers are across.
draw|m2|2|The defenders run away from the line with the receivers.
draw|prevent,drop8|2|Everybody drops. There is nobody near the line.
draw|blitz1,c0|1|The rushers fly past the back who has the ball.
draw|c2,t2|1|The linebackers drop into their zones and leave the middle.
draw|load,goal|-2|Eight men near the line are not fooled by a pass fake.
toss|c1,m2|1|The corners are running with receivers, away from the ball.
toss|goal|1|Everyone is packed inside and the edge is open.
toss|c0|1|All the pressure is inside. Outside there is grass.
toss|c2,t2|-1|The corner is standing exactly where the toss goes.
toss|c4|-1|The safety comes down fast on the outside.
toss|load|-1|The extra man waits on the edge.
jet|c1|-1|A defender runs across with the receiver. He is there when the ball is.
jet|c2,t2|-1|The corner waits on the edge.
jet|fire|-1|The rusher from the edge meets the ball in the backfield.
jet|c4|0|The safeties have to run across to stop it.
read|m2|2|If the quarterback keeps it, every defender in front of him has his back turned.
read|c1|1|Nobody is assigned to the quarterback in man to man.
read|load|1|The defender you read is blocked without a blocker, which evens the numbers.
read|drop8|1|A light box, and the quarterback makes it lighter.
read|fire|-1|The rusher from the edge is there before the quarterback has read anything.
sneak|goal,load|-1|They are stacked inside and expect it.
trap|blitz1,c0|1|Rushers who come hard upfield are easy to hit from the side.
trap|drop8|1|There is nobody behind the trapped tackle.
trap|c2,t2|1|A light box, and an eager tackle is taken out by surprise.
trap|load|-1|There are more men behind the one you trap.
`;
const FIT = {}; T.trim().split("\n").forEach(l => { const [p, ds, s, why] = l.split("|"); ds.split(",").forEach(d => { (FIT[p] = FIT[p] || {})[d] = [+s, why]; }); });
// OWN: the plays a student drew
const OWN = {}, of = (p, d) => (FIT[p] || OWN[p] || {})[d], fit = (p, d) => { const x = of(p, d); return x ? x[0] : 0; }, why = (p, d) => { const x = of(p, d); return x ? x[1] : ""; };
Object.setPrototypeOf(FIT, null); Object.setPrototypeOf(OWN, null); // the reasons speak to the offense. The same words for the other side of the ball: "you" become "they"
const turned = t => t.replace(/than they have/g, "than \u0001 have").replace(/\b(gives?|to|for) you\b/g, "$1 them").replace(/\bYou\b/g, "They").replace(/\byou\b/g, "they").replace(/\byour\b/g, "their").replace(/\bYour\b/g, "Their").replace(/\u0001/g, "you");
const whyDef = (o, d) => turned(why(o, d) || "");
const api = { FIT, OWN, fit, why, whyDef };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Fits = api;
})(typeof window === "undefined" ? globalThis : window);
