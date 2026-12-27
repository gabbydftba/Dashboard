/* Content you can edit by hand: academy name, lesson plans, free training, sample players.
   This repository is public. Never put real client details in this file. */
const ACADEMY = 'Gabby P Tennis';

/* Home page slideshow. To use your own pictures, upload them to the photos folder and change the file names here.
   photo = the picture, phone = an optional taller one for phones, title and text = the words on top (leave title out for a plain photo). */
const INSTAGRAM = 'hardcourthouse';
const SLIDES = [
  {photo:'photos/my-tennis-wide.jpg',    phone:'photos/my-tennis-tall.jpg',    title:'Your tennis in one place', text:'Next lesson, lessons left, goals and homework'},
  {photo:'photos/progress-wide.jpg',     phone:'photos/progress-tall.jpg',     title:'See the progress',         text:'Five skills scored as you improve'},
  {photo:'photos/lesson-plans-wide.jpg', phone:'photos/lesson-plans-tall.jpg', title:'A plan for every level',   text:'Orange ball, beginner, intermediate and advanced'},
  {photo:'photos/schedule-wide.jpg',     phone:'photos/schedule-tall.jpg',     title:'Lessons that stay organized', text:'The whole week on one screen'},
  {photo:'photos/free-training-wide.jpg',phone:'photos/free-training-tall.jpg',title:'Free training at home',    text:'Short sessions anyone can do'}
];

const SEGMENTS = [
  {name:'Technique',        color:'#58a6ff'},
  {name:'Footwork',         color:'#3fb950'},
  {name:'Mental toughness', color:'#bc8cff'},
  {name:'Confidence',       color:'#e3f04a'},
  {name:'Self-improvement', color:'#f0883e'}
];

/* s = segment number from the list above, counting from 0. m = minutes. */
const PLANS = {
  orange:{name:'Orange ball', who:'Around age 7, orange balls on a 60 ft court', aim:'Leave smiling, move well, and rally over the net with a friend.',
    blocks:[
      {m:6, s:1,t:'Animal warm-up',d:'Bear crawls, frog jumps and side shuffles between the lines. Finish with freeze tag in ready position.'},
      {m:6, s:1,t:'Catch and balance',d:'Coach rolls, then bounces a ball. Player shuffles, catches it out front and holds a balanced finish for two counts.'},
      {m:12,s:0,t:'Low to high swings',d:'Forehand first, then backhand. Drop feed, contact in front, finish over the shoulder. Cue: "brush up the wall".'},
      {m:10,s:3,t:'Rally record',d:'Count rallies with the coach or a partner. Beat your own number, not someone else\'s. Celebrate every new best.'},
      {m:6, s:2,t:'Reset like a pro',d:'After a miss: turn around, one big breath, bounce on your toes, say "next ball". Practise it inside a target game.'},
      {m:5, s:4,t:'High five and homework',d:'Player says one thing they did well and one thing to try at home. Set a two-minute home challenge.'}],
    weeks:['Ready position and catching out front','Forehand low to high','Backhand and moving sideways','Rallies and a mini match day'],
    up:['Rallies 10 balls with the coach','Serves overhead into the box 5 times out of 10','Recovers to ready position without a reminder']},
  beginner:{name:'Beginner', who:'New players, teens and adults', aim:'Build clean contact and enough control to rally and start a point.',
    blocks:[
      {m:8, s:1,t:'Split step and first step',d:'Shadow split step on the coach\'s contact, then two quick steps to a cone. Four sets of five, both sides.'},
      {m:18,s:0,t:'Forehand and backhand contact',d:'Hand feed, then racquet feed. Early turn, contact in front, full finish. Track how many land past the service line.'},
      {m:12,s:0,t:'Serve in three parts',d:'Continental grip. Toss and catch, trophy position to contact, then the full motion from the service line and move back.'},
      {m:10,s:3,t:'Cooperative rally',d:'Start in the service boxes and move back after each 8-ball rally. End on a success.'},
      {m:7, s:2,t:'Between-point routine',d:'Turn away, breathe out, choose one simple cue, step up. Use it before every serve in a short game.'},
      {m:5, s:4,t:'Review and goal',d:'Write one win, one focus and one home task. Coach updates the scores once a month.'}],
    weeks:['Grips, contact point and split step','Rally from the service line back','Serve and return basics','Scoring, positioning and first games'],
    up:['Rallies 15 balls from the baseline with the coach','Gets 5 of 10 serves in with a full motion','Keeps score and plays a full game alone']},
  intermediate:{name:'Intermediate', who:'Players who rally and play matches', aim:'Turn a steady rally into points built on depth, spin and a plan.',
    blocks:[
      {m:8, s:1,t:'Recovery footwork',d:'Wide ball, crossover, shuffle back. Six balls a set, both sides, landing balanced each time.'},
      {m:15,s:0,t:'Depth and spin',d:'Crosscourt rallies with a target zone past the service line. Lift net clearance first, then add speed.'},
      {m:10,s:0,t:'Second serve you trust',d:'Spin serve to two targets. Score +1 in, -2 for a double fault, first to 10.'},
      {m:12,s:2,t:'Pressure points',d:'Start every game at 30-all. Full routine before each point. Name the plan out loud before serving.'},
      {m:10,s:3,t:'Play your pattern',d:'Pick one strength and build points around it: serve wide and attack, or crosscourt then down the line.'},
      {m:5, s:4,t:'Match notes',d:'Write what worked, what broke down and one change for next match.'}],
    weeks:['Depth and height over the net','Second serve and return','Transition balls, approach and volley','Point patterns and match play'],
    up:['Lands 7 of 10 crosscourt balls past the service line','Has a spin second serve that holds up in matches','Can name a plan A and a plan B']},
  advanced:{name:'Advanced', who:'Competitive players with a specific project', aim:'Fix one or two things deeply and prove them under pressure.',
    blocks:[
      {m:12,s:1,t:'Explosive movement',d:'Open-stance push-offs, drop step and overhead, then on-the-run recoveries. Full rest between sets to keep quality high.'},
      {m:25,s:0,t:'Project block',d:'One technical project only. Film 10 balls, change one thing, film 10 more and compare. Fed balls first, then live.'},
      {m:15,s:0,t:'Serve plus one',d:'Serve to a called target, then attack the next ball to a planned zone. Track the percentage for each target.'},
      {m:20,s:2,t:'Tiebreak ladder',d:'Three tiebreaks: start level, start 2-5 down, start 5-2 up. Review body language and routines after each.'},
      {m:10,s:3,t:'Strength replay',d:'Finish with the best weapon. Ten committed swings to a big target with a clear cue word.'},
      {m:8, s:4,t:'Video and training log',d:'Watch two clips. Record the project, the numbers and one task before the next session.'}],
    weeks:['Film, set the baseline and choose the project','Rebuild on fed balls','Take it into live points','Match test, compare numbers and choose what is next'],
    up:['The project holds up in a match, not only in drills','Hits serve targets 6 times out of 10','Resets within one point after losing a game']}
};

const TRAINING = [
  {t:'Shadow split step',s:1,m:10,l:'All levels',need:'Open space',d:['Hop into a light split step, then take two quick steps right and recover.','Repeat to the left. Do 8 each side, rest 45 seconds.','Three rounds. Land soft with your chest up.']},
  {t:'Wall rally ladder',s:0,m:15,l:'Beginner and up',need:'Wall, ball, racquet',d:['Stand 10 feet from the wall and rally 10 forehands in a row.','Then 10 backhands, then 10 alternating.','Step back 3 feet and repeat. Restart the set if you lose control.']},
  {t:'The 20-second reset',s:2,m:8,l:'All levels',need:'Nothing',d:['Turn away and relax your hands. Let the last point go.','Breathe in for 4 counts and out for 6.','Pick one plan for the next point, then step up. Run through it 8 times.']},
  {t:'Toss like a machine',s:0,m:10,l:'Beginner and up',need:'Ball, a coin or cone',d:['Put a target on the ground just in front of your lead foot.','Toss and let the ball drop. Aim to land it on the target 10 times.','Add your trophy position and repeat 10 more.']},
  {t:'Three wins journal',s:3,m:5,l:'All levels',need:'Notebook',d:['Write three things you did well today. Be specific.','Write one brave choice you made.','Read last week\'s page before your next match.']},
  {t:'Ball tap challenge',s:4,m:5,l:'Orange ball',need:'Racquet, orange ball',d:['Bounce the ball up on your strings and count.','Flip the racquet between bounces when it gets easy.','Write down your best score and try to beat it tomorrow.']}
];

/* Invented people, shown until you start fresh. Days are counted back from today. */
const SAMPLES = [
  {name:'Mia Torres',age:7,track:'orange',contact:'Elena (mom)',weeks:14,total:10,used:8,slot:[0,'16:00',45,'Court 2'],from:[1,2,1,2,1],to:[2,3,2,4,2],goals:[['Rally 10 balls in a row',0],['Remember ready position',1]],work:['Ball tap challenge, 5 minutes a day'],note:'Hit a new rally record of 7. Great energy after misses.',sent:33},
  {name:'Jordan Blake',age:34,track:'beginner',contact:'',weeks:9,total:8,used:3,slot:[1,'18:00',60,'Court 1'],from:[1,1,2,1,2],to:[2,2,2,2,3],goals:[['Get 5 of 10 serves in',0],['Play a full game',0]],work:['Toss practice, 10 a day'],note:'Contact point is moving out front. Keep the split step going.',sent:12},
  {name:'Priya Shah',age:15,track:'intermediate',contact:'Anil (dad)',weeks:20,total:12,used:11,slot:[0,'17:00',60,'Court 1'],from:[3,2,2,2,3],to:[3,3,3,3,4],goals:[['Trust the spin second serve in matches',0],['Win a set from behind',1]],work:['Second serves, 30 balls twice a week'],note:'Only two double faults in the pressure games.',sent:31},
  {name:'Marcus Lee',age:17,track:'advanced',contact:'Denise (mom)',weeks:25,total:20,used:9,slot:[2,'16:30',90,'Court 3'],from:[4,3,2,3,3],to:[4,4,3,4,4],goals:[['Backhand down the line on the run',0],['Use the full routine in every tiebreak',0]],work:['Film 10 backhands','Match log after each tournament'],note:'Backhand project is holding up on fed balls. Take it live next week.',sent:8},
  {name:'Sofia Reyes',age:41,track:'intermediate',contact:'',weeks:16,total:10,used:5,slot:[3,'09:00',60,'Court 2'],from:[3,2,3,2,2],to:[3,3,3,3,3],goals:[['Come to the net three times a set',0]],work:['Wall volleys, 50 each side'],note:'Approach footwork is much smoother.',sent:20}
];
