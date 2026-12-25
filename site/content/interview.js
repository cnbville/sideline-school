/* A copy of content/interview.js. Change it there, not here. */
/* The interview for the job. Ida Brick runs the Dunmore Geese, Mr. Pell owns them: all invented.
   Seven questions: one from each group below, plus one real snap that job.js builds with the coach's own numbers.
   a: [grade, the student's answer, what Ida says]. why: the coach's explanation. read: the lesson about it. s: a scoreboard. */
(window.School = window.School || {}).interview = {
  belief: {
    off: [
      { id: "bo1", q: "Describe your offense in two sentences.", read: "num-run-pass", a: [
        ["best", "We throw a bit more than we run, and our fakes look like our runs. On fourth & short we go.", "Two sentences. The last one needed forty minutes."],
        ["ok", "We take what the defense gives us.", "Everybody says that. And what does it give you?"],
        ["mistake", "We establish the run. And when that does not work, we establish it harder.", "My last coordinator talked like that. He sells boats now."],
        ["mistake", "It is a system with 900 plays. I brought them, they are in the car.", "Leave them in the car."]],
        why: "A good belief is short, and people can see it on the field. This one also fits the numbers: a pass play gains 6.2 yards on average, a run 4.2, and a fake works as long as it looks like the run." },
      { id: "bo2", q: "Simple question. Run or pass?", read: "num-run-pass", a: [
        ["best", "Both, with a few more passes, and never so that my formation tells you which.", "So I would not know. Good."],
        ["ok", "Pass. It gains two yards more per play.", "True. The defense has read that too."],
        ["mistake", "Run. That is how championships are won, and my grandfather would have said the same.", "Mine too. He also smoked."],
        ["mistake", "Whatever my fantasy team needs that week.", "I will pretend I did not hear that."]],
        why: "61% of all NFL plays are pass plays, and they gain about two yards more than runs. The run pays when you need a yard or two and when you protect a lead late in the game." }
    ],
    def: [
      { id: "bd1", q: "Describe your defense in two sentences.", read: "cd-plan", a: [
        ["best", "Nobody runs past us for a cheap touchdown, and we win first down. On 3rd & medium we come after the quarterback.", "Mr. Pell would understand that. It does not happen often."],
        ["ok", "We are aggressive and we fly to the ball.", "So does a goose. We have plenty."],
        ["mistake", "We blitz on every down, every week, against everybody. Fear is a strategy.", "So is prayer. We tried both last year."],
        ["mistake", "We bend and we do not break. Usually.", "I liked it until the last word."]],
        why: "Two or three clear ideas are enough. Big plays hurt the most, early downs decide how hard third down gets, and a blitz pays most on 3rd & 3 to 6, because the ball has to come out before anybody is past the marker." },
      { id: "bd2", q: "First quarter. They have 1st & goal at our 8. What is a good result for you?", read: "cd-red-zone", a: [
        ["best", "A field goal. Down there, three points are a win for the defense.", "Calm. I like calm."],
        ["ok", "An interception.", "I also want a pony."],
        ["mistake", "No points. I do not accept points, and my players know that.", "The scoreboard has never asked anybody."],
        ["mistake", "That they run out of time.", "It is the first quarter."]],
        why: "1st & goal at the 8 is worth about 4.4 points on average in the school's model. Hold them to a field goal, and you have saved more than one." }
    ]
  },
  kick: [
    { id: "f1", q: "4th & 1 on our own 35. No score, and the stadium is screaming. What do you do?", s: { q: 1, clock: 600, score: [0, 0], down: 4, dist: 1, yl: 65 }, read: "num-fourth-down", a: [
      ["best", "We go, with a sneak.", "Mr. Pell will drop his sandwich. Fine."],
      ["ok", "We line up, try to pull them offside, and punt if nobody jumps.", "Half a plan. The other half is a punt."],
      ["mistake", "We punt. You never give them the ball at your own 35.", "The last three said that too. Word for word."],
      ["mistake", "I ask the crowd.", "They wanted a field goal from here once."]],
      why: "With one yard to go a sneak works 82% of the time. In the school's model going is worth about 1.6 points more than the punt." },
    { id: "f2", q: "Five minutes left. We were down 14 and just scored, so now it is 8. One point or two?", s: { q: 4, clock: 300, score: [20, 28], yl: 2, try: 1 }, read: "num-two-point", a: [
      ["best", "Two. If it works, the next touchdown and a kick win. If it fails, the next try can still tie it.", "You said that without looking at a chart."],
      ["ok", "One. Then the next touchdown and a kick tie the game.", "The normal thing. Normal gets us overtime."],
      ["mistake", "I ask the quarterback how he feels.", "He always feels good. That is his whole job."],
      ["mistake", "We kick off first, see what happens, and decide about the extra points later.", "The try comes before the kickoff. You know that. Tell me you know that."]],
      why: "It is a small edge: two points win 11% here in the school's model, the kick 10%. And you learn early what you need on the last drive." },
    { id: "f3", q: "1:50 left. We lead by 4, it is first down, and they have no timeouts. What do you call?", s: { q: 4, clock: 110, score: [24, 20], down: 1, dist: 10, yl: 50, to: [2, 0] }, read: "run-kneel", a: [
      ["best", "Victory formation. We kneel three times and shake hands.", "The most beautiful play in football."],
      ["ok", "Runs up the middle, and nobody leaves the field.", "That works too. My heart prefers the knee."],
      ["mistake", "One deep shot, to finish with style. The fans have earned it.", "I have seen that film. It ends badly."],
      ["mistake", "Timeout. I want to enjoy this.", "Then enjoy the parking lot."]],
      why: "Each knee burns about 40 seconds, and they cannot stop the clock. Three of them use up two minutes. Nobody can fumble a handoff that never happens." },
    { id: "f4", q: "Second quarter, 7 to 7. 4th & 3 at their 38. Go, kick or punt?", s: { q: 2, clock: 480, score: [7, 7], down: 4, dist: 3, yl: 38 }, read: "num-fourth-down", a: [
      ["best", "Go. It works more than half the time, and a miss costs little out there.", "You have a number. People without one give me a headache."],
      ["ok", "Kick it, from 55.", "He makes two of three from there. On a good day."],
      ["mistake", "Punt. We pin them deep and let our defense do the work.", "We would win twenty yards and throw away a chance at points."],
      ["mistake", "I let the clock run and think about it.", "You have 40 seconds. You have used 30."]],
      why: "Teams that went on 4th & 3 made it 54% of the time. In the school's model going is worth about 1.5 points here, the 55-yard kick 1.3, and the punt a little less than nothing." }
  ],
  explain: [
    { id: "e1", q: "Mr. Pell owns the team. He made his money with garden hoses. He asks you: what is Cover 3?", read: "def-one-high", a: [
      ["best", "Three men guard the deep part of the field, four guard the short part, and four go after the quarterback.", "He nodded. He never nods."],
      ["ok", "Three deep, four under. The corners bail and the strong safety buzzes the flat.", "Correct. He stopped listening at \"bail\"."],
      ["mistake", "It is one better than Cover 2.", "He will repeat that at dinner. Thank you for that."],
      ["mistake", "I would rather not say. If I tell him, by Friday the whole league knows it.", "The whole league does know it. That is the trouble with Cover 3."]],
      why: "If you can say it in one sentence without a strange word, you have understood it. Then add what it costs: the short throws in front of it are open." },
    { id: "e2", q: "Mr. Pell asks: why do we not throw it deep on every play?", read: "off-route-tree", a: [
      ["best", "A long throw down the sideline is caught one time in three, and less when they wait for it. We throw deep so that the short things stay open.", "He wrote that down. On a napkin, but still."],
      ["ok", "Because it is risky.", "So is soup. Tell him more."],
      ["mistake", "The arm of our quarterback gets tired, and we need it until February.", "February. I admire that."],
      ["mistake", "Good question. We start on Sunday.", "Please do not encourage him."]],
      why: "The go route was caught 34% of the time (NFL 2023 to 2025), and three misses in a row mean a punt. The threat of it is what opens the rest of the field." },
    { id: "e3", q: "Mr. Pell has owned the team for twelve years. He asks you what a first down is.", read: "zero-downs", a: [
      ["best", "We get four tries to move ten yards. Make it, and four new tries begin.", "Twelve years, and nobody has said it that simply."],
      ["ok", "Ten yards.", "Short. He will ask: from where?"],
      ["mistake", "The one before second down.", "Technically true. Please never say it again."],
      ["mistake", "If he does not know that after twelve years, then I am not the person to tell him.", "He signs the checks. Be the person."]],
      why: "Half of this job is explaining: to players, to the owner, to the radio. Simple words show that you have understood it yourself." },
    { id: "e4", q: "Explain play action to somebody who has never seen a game.", read: "off-fakes", a: [
      ["best", "We act as if we run. Their middle men step forward, and we throw into the space behind them.", "My mother would understand that. She is 91."],
      ["ok", "A fake run, and then a pass.", "Yes. And why would anybody do that?"],
      ["mistake", "We displace the second level through run-action presentation at the mesh point.", "I know what that means. I am sorry that I do."],
      ["mistake", "Acting. I would hire a theater coach.", "With whose money?"]],
      why: "A good explanation says what happens and why it works. The linebackers have to respect the run, and every step forward opens the space behind them." }
  ],
  wrong: [
    { id: "w1", q: "You are 2 and 5. The radio wants you fired. What do you do on Monday?", read: "num-luck", a: [
      ["best", "I look at how we lost, play by play. Close games and fumbles even out. Bad passing does not, so I fix that first.", "You would be the first who looks before he changes something."],
      ["ok", "We stay together and work harder.", "They all work hard. In 31 other buildings too."],
      ["mistake", "New quarterback, new plays, new jerseys. People need to see that something is happening.", "The jerseys are staying."],
      ["mistake", "I call the radio and tell them they are right.", "Honest. Also your last day."]],
      why: "A record after seven games holds a lot of luck. From 2021 to 2025, 44 NFL teams started 2 and 5 or worse. The third of them with the best passing won 48% of the games after that, the third with the worst passing 29%." },
    { id: "w2", q: "It is 21 to 0 after the first quarter. For them. What happens on your headset?", read: "co-adjust", a: [
      ["best", "I ask the booth what they are doing, change one thing, and call a simple drive. There is a lot of time left.", "You even said it quietly. I noticed."],
      ["ok", "We throw deep until it is close again.", "You might need that in the fourth quarter. It is the second."],
      ["mistake", "Nothing. I took it off.", "The camera is on you. It is always on you."],
      ["mistake", "The same plan, but louder. It was a good plan on Wednesday.", "It did not work quietly."]],
      why: "A team has about 11 drives in a game, so about eight are left. Panic turns 21 points into 35." },
    { id: "w3", q: "Your best receiver screams at you on the sideline. The cameras love it.", read: "run-headcoach", a: [
      ["best", "I let it pass, coach the next drive, and talk to him alone tomorrow. Maybe he was open.", "He usually was. That was the annoying part."],
      ["ok", "He sits out one series.", "That punishes him. And us."],
      ["mistake", "I scream back. I have a good voice, and respect is respect.", "Nine million views by Monday."],
      ["mistake", "He gets the next nine passes.", "The defense will be very happy for him."]],
      why: "On Sunday only the next play counts. A player who wants the ball is a problem you want to have, and sometimes he has seen something." },
    { id: "w4", q: "Your call has just lost the game. First question at the press conference: what happened there?", read: "run-staff", a: [
      ["best", "\"That was my call. I expected man coverage and they played zone.\"", "Short, true, finished. Next question."],
      ["ok", "\"We have to look at the film.\"", "Everybody has heard that sentence. It has never said anything."],
      ["mistake", "\"We had the right call. At some point the players have to execute.\"", "Now you have lost the game and the locker room."],
      ["mistake", "\"Next question. And the one after that.\"", "Then they will ask it four more times."]],
      why: "Take the blame in public and fix it in private. Players remember who protected them." }
  ],
  why: {
    off: [
      { id: "yo1", q: "Does play action need a good running game?", read: "off-fakes", a: [
        ["best", "No. Linebackers react to the picture of a run. They do not check our average first.", "My last three coordinators said yes. Here we are."],
        ["ok", "It helps if they have seen a few runs.", "A few, yes. You do not need thirty."],
        ["mistake", "Of course. First ten good runs, then the fake. Everything else is magic.", "By then we are down 14."],
        ["mistake", "It needs a quarterback who went to drama school.", "Ours went to business school. It shows."]],
        why: "What counts is that the first step looks the same. In NFL games from 2023 to 2025, how well a team ran said almost nothing about how much its fakes helped." },
      { id: "yo2", q: "Why do you send a man in motion before the snap?", read: "read-motion", a: [
        ["best", "To ask a question. If a defender runs across with him, it smells like man coverage. If they only slide over, like zone.", "And it costs nothing. I like things that cost nothing."],
        ["ok", "To confuse them.", "It also confuses our left guard. What else?"],
        ["mistake", "It is cold in December. They have to keep moving, or they pull something.", "We play under a roof."],
        ["mistake", "Everybody does it now.", "Everybody also went 8 and 9."]],
        why: "Motion shows you the coverage before the snap. Passes with motion before the snap were also better in the NFL: 0.046 points per play against 0.015 without (2023 to 2025)." },
      { id: "yo3", q: "Second quarter, 2nd & 1 near midfield. What do you like to do with that?", s: { q: 2, clock: 600, score: [7, 7], down: 2, dist: 1, yl: 48 }, read: "sit-second-down", a: [
        ["best", "Take a shot: a deep throw off a fake. If it falls to the ground, 3rd & 1 is still ours most of the time.", "That is what 2nd & 1 is for."],
        ["ok", "Run, and take the first down.", "Safe. You will get it, and nobody will remember it."],
        ["mistake", "Spike the ball, so that we save time.", "Save it for what?"],
        ["mistake", "Kneel. After nine good yards the big men have earned a rest.", "In the second quarter. On second down. I see."]],
        why: "3rd & 1 is made 69% of the time, so a miss costs little. No other down gives you such a cheap try at a big play." }
    ],
    def: [
      { id: "yd1", q: "3rd & 15. Why do you not send everybody?", s: { q: 2, clock: 600, score: [7, 7], down: 3, dist: 15, yl: 65, side: "def" }, read: "cd-third-down", a: [
        ["best", "They need 15 yards, and I do not need a sack. I keep seven or eight men back, and we tackle whatever is caught short.", "Patience. I had almost forgotten the word."],
        ["ok", "Because it is risky.", "Crossing the street is risky. Why here?"],
        ["mistake", "I do send everybody. You cannot win the game if you are afraid of it.", "And then a screen goes for 40. Every time."],
        ["mistake", "They are tired.", "They get paid while they are tired."]],
        why: "3rd & 11 to 15 is made only 20% of the time. A screen or a quick throw behind a blitz is the easiest way to give that gift back." },
      { id: "yd2", q: "They run for six yards on every first down. What do you change?", read: "def-run-fits", a: [
        ["best", "One more man near the line on early downs, and I live with one-on-one outside. When they start to throw, I take him out again.", "You said what it costs. Nobody ever says what it costs."],
        ["ok", "We have to tackle better.", "Tackle whom? He is already six yards down the field."],
        ["mistake", "Nothing. Over a whole game it evens out.", "Six yards a run does not even out. It adds up."],
        ["mistake", "I move the goal line back.", "I have checked. We are not allowed."]],
        why: "Against a run you want one man for every gap. An extra man near the line closes the last one, and the price is a single safety deep." },
      { id: "yd3", q: "You show two safeties deep and then play with one. Why the theater?", read: "def-disguise", a: [
        ["best", "The quarterback has an idea before the snap. If the picture moves after it, his idea is wrong and he holds the ball.", "One second is long, with a 270-pound man on the way."],
        ["ok", "To confuse him.", "Into doing what? Finish the thought."],
        ["mistake", "It is not theater. One of them always forgets where to stand.", "We know that one. He is still here."],
        ["mistake", "The fans like it when people run around.", "The fans like it when people win."]],
        why: "Passers decide a lot before the snap. Disguise needs no new coverage: the same calls, and a later step." }
    ]
  },
  unknown: [
    { id: "u1", q: "How many games will we win?", read: "num-luck", a: [
      ["best", "I do not know. Luck alone moves a season by about two games. I can promise how we will work.", "The others all said eleven."],
      ["ok", "More than last year.", "That was two. Careful with the big promises."],
      ["mistake", "All of them. If I did not believe that, I would not be sitting here.", "There are 17. Drink some water."],
      ["mistake", "What does Mr. Pell want to hear?", "Eleven. That does not make it true."]],
      why: "An honest \"I do not know\" with a plan behind it is worth more than a guarantee. Nobody can know a season." },
    { id: "u2", q: "Our kicker is five for five from beyond 50 yards. How good is he?", read: "num-luck", a: [
      ["best", "I do not know yet. Five kicks are very few. I would plan with the average until he shows more.", "You may have just saved me a contract."],
      ["ok", "Good. I would trust him from there.", "I would trust him too. A little less than you."],
      ["mistake", "The best of all time. I would send him out from 70 without blinking.", "The record is 68. He is standing at the window. Do not wave."],
      ["mistake", "He should also return punts.", "He once pulled a muscle opening a door."]],
      why: "An average NFL kicker makes about 74% from 50 to 54 yards. Five in a row happen to him more than one time in five." },
    { id: "u3", q: "What will their coordinator call on the first play on Sunday?", read: "co-tendencies", a: [
      ["best", "I do not know. I know what he likes on first down, and I have an answer for both.", "Both is a good number."],
      ["ok", "Probably a run.", "Probably. And if it is the other thing?"],
      ["mistake", "I do know. We put a microphone in their room, it was not even difficult.", "We have lawyers for that sentence."],
      ["mistake", "He told me. We play tennis together.", "Then he also knows your answer."]],
      why: "Habits tell you what is likely. A plan has one answer for the likely thing and a second one for the surprise." },
    { id: "u4", q: "A team that wins seven of ten games is in the playoffs. Will it win the next three in a row?", read: "num-luck", a: [
      ["best", "Probably not. Even for them that happens about one time in three.", "You did that in your head. In a jacket."],
      ["ok", "It is hard to say.", "Hard to say, easy to calculate."],
      ["mistake", "Yes. Good teams win when it counts, that is what makes them good.", "Seven times out of ten. That was the question."],
      ["mistake", "Momentum decides.", "Show it to me. Put it on the table."]],
      why: "0.7 x 0.7 x 0.7 is about 34%. That is why the best team of the year so often watches the last game on TV." }
  ],
  // what Ida says about the snap she puts on the table
  snap: { best: ["I would have called that too. In my better years.", "Where were you last October?", "That one we would have scored on. I am almost sure."], ok: ["It works. There was something better.", "Fine. I have seen worse today.", "I can live with that. Barely."], mistake: ["That is how we lost to the Moles.", "My coffee just went cold.", "We called that in November. In all of November."] },
  // the contract. {n}: the name of the student
  contract: {
    off: [["The job", "{n} calls the offense of the Dunmore Geese: 17 games, about sixty plays each, and whatever comes after that."], ["Fourth & 1", "We go. A punt on 4th & 1 at midfield is discussed in Ms. Brick's office, with the door closed."]],
    def: [["The job", "{n} calls the defense of the Dunmore Geese: 17 games, about sixty snaps each, and whatever comes after that."], ["3rd & 15", "Nobody sends seven men on 3rd & 15. If it happens, {n} explains it to Mr. Pell. In simple words."]],
    head: [["The job", "{n} is the head coach of the Dunmore Geese, stands on the sideline with folded arms, and is responsible for everything. Also for the weather."], ["Fourth & 1", "The head coach decides, and cannot blame the coordinators. {n} used to be both of them."]],
    all: [["The pay", "Zero dollars a year, fully guaranteed. After a championship it is doubled."], ["Working hours", "From Monday, 5:30 in the morning, to the last whistle. The couch in the film room is free."], ["The call sheet", "It is held in front of the mouth when speaking. In heavy rain it may be used as an umbrella."],
      ["The radio", "It goes silent with 15 seconds on the play clock. Good ideas that come later are kept for next week."], ["Timeouts", "They belong to the team. They cannot be taken home, and they cannot be saved for next season."], ["The press", "The sentence \"We have to look at the film\" may be used twice a year."],
      ["The end", "This contract ends by agreement, by promotion, or by the third delay of game in one drive."], ["Its value", "Exactly nothing. It may be framed."]]
  }
};
