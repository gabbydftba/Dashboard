/* Content you can edit by hand: academy name, lesson plans, free training, sample players.
   This repository is public. Never put real client details in this file. */
const ACADEMY = 'Gabby Tennis';
const COACH = 'Gabby P';

/* Lesson types and starting prices. Every lesson is 1 hour. 0 shows "Ask Gabby P for the price".
   Once the coach saves prices in the app (Prices > Edit), those are used instead of these. */
const PACK = 5;
const KINDS = {
  private: { name: 'Private', who: '1 person' },
  semi: { name: 'Semi-private', who: '2 people' },
  group: { name: 'Group', who: '3 or more people' }
};
const PRICES = {
  private: { one: 80, pack: 375, each: false },
  semi: { one: 0, pack: 0, each: false },
  group: { one: 0, pack: 0, each: false }
};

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
  {t:'Ball tap challenge',s:4,m:5,l:'Orange ball',need:'Racquet, orange ball',d:['Bounce the ball up on your strings and count.','Flip the racquet between bounces when it gets easy.','Write down your best score and try to beat it tomorrow.']},
  {t:'Slow-motion swings',s:0,m:8,l:'All levels',need:'Racquet, mirror or window',d:['Swing your forehand at quarter speed and freeze at contact. Check that it is out in front.','Do 10 forehands and 10 backhands, then 5 of each at half speed.','Finish with 5 at full speed, keeping the same shape.']},
  {t:'Star recovery',s:1,m:10,l:'Beginner and up',need:'5 cones or shoes',d:['Put one cone in the middle and four around it, about 6 feet away.','Shuffle or cross over to a cone, touch it, and get back to the middle before the next one.','Go for 30 seconds, rest for 30. Do 6 rounds.']},
  {t:'Match day plan',s:4,m:5,l:'Beginner and up',need:'Paper, pen',d:['Write one thing you do well and how you will use it today.','Write what you will do when you fall behind.','Pack water, snacks, a towel and a second racquet the night before.']},
  {t:'Finish line serves',s:2,m:12,l:'Intermediate and up',need:'Court, 10 balls',d:['Imagine you are serving for the match. Do your full routine before every ball.','Get 3 in a row in the box to win the game. A miss starts the count again.','Play first to 3 games, switching sides each time.']}
];

/* USTA drills and tips. d is our own short note; the full drill is on the linked page.
   s = segment, lv = the lesson plans it suits. */
const TIP = 'https://www.usta.com/en/home/improve/tips-and-instruction/national/', HOME = 'https://www.usta.com/en/home/play/adult-tennis/tennis-at-home/';
const DRILLS = [
  {t:'Centipede',s:1,lv:['orange'],d:'Moving and coordination game for red and orange ball groups',u:TIP+'adaptive-tennis--the--centipede--drill.html'},
  {t:'Self-rally forehand',s:0,lv:['orange','beginner'],d:'Racquet control and hand-eye work for a first forehand',u:TIP+'improve-your-tennis-game--self-rally-forehand.html'},
  {t:'Instant rally backhand',s:0,lv:['orange','beginner'],d:'A self-rally way into the backhand',u:TIP+'instant-rally-backhand.html'},
  {t:'Alternating self rally',s:0,lv:['orange','beginner'],d:'Feet and grip changes, switching forehand and backhand',u:TIP+'improve-your-tennis-game--alternating-self-rally.html'},
  {t:'Find your contact point',s:0,lv:['beginner','intermediate'],d:'Spacing between the body and the ball',u:TIP+'find-your-optimal-contact-point.html'},
  {t:'Ready, Rally and Recover',s:1,lv:['beginner','intermediate'],d:'Get back to home base after every shot',u:TIP+'improve-your-tennis-game--court-positioning.html'},
  {t:'Single-leg balance',s:1,lv:['beginner','intermediate','advanced'],d:'Three balance activities for steadier contact',u:TIP+'tennis-techniques--single-leg-balance.html'},
  {t:'Volley balance with a cup of water',s:1,lv:['beginner','intermediate'],d:'Quiet hands and body at the net',u:TIP+'tennis-troubleshooting--hold-a-cup-of-water-for-better-balance.html'},
  {t:'10-minute warm-up',s:0,lv:['beginner','intermediate','advanced'],d:'Ten patterns, a minute each, before a match',u:TIP+'improve-your-tennis-game--the-10-minute-warm-up.html'},
  {t:'Target practice',s:0,lv:['intermediate','advanced'],d:'Twenty minutes with a partner on depth',u:TIP+'improve-your-tennis-game--target-practice.html'},
  {t:'Serve placement',s:0,lv:['beginner','intermediate','advanced'],d:'Activities for hitting your spots',u:TIP+'tennis-techniques--service-placement.html'},
  {t:'Return game',s:0,lv:['intermediate','advanced'],d:'Three activities from a ready position',u:TIP+'tennis-techniques--the-return-game.html'},
  {t:'Slice backhand',s:0,lv:['intermediate','advanced'],d:'Training activities for adding a slice',u:TIP+'tennis-techniques--hitting-the-slice-backhand.html'},
  {t:'Approaching the net',s:0,lv:['intermediate','advanced'],d:'Three tactics for coming forward',u:TIP+'improve-your-tennis-game--approaching-the-net.html'},
  {t:'Pressure serve drill',s:2,lv:['intermediate','advanced'],d:'Serving when it counts',u:TIP+'the-mental-game--pressure-serve-drill.html'},
  {t:'Routines between points',s:2,lv:['intermediate','advanced'],d:'Building a repeatable reset',u:TIP+'green-light--yellow-light--routines-to-succeed-on-the-tennis-cou.html'},
  {t:'Serve ritual',s:2,lv:['beginner','intermediate','advanced'],d:'A set routine before every serve',u:TIP+'improve-your-tennis-game--develop-a-serve-ritual.html'},
  {t:'Smash Attack',s:3,lv:['intermediate','advanced'],d:'Baseline to volley to overhead, two or four players',u:TIP+'improve-your-tennis-game--smash-attack.html'},
  {t:'No-bounce doubles',s:3,lv:['intermediate','advanced'],d:'Doubles game that rewards attacking the net',u:TIP+'fun-tennis-games--no-bounce-doubles.html'},
  {t:'Dingles',s:3,lv:['beginner','intermediate','advanced'],d:'Four players, singles and doubles mixed together',u:TIP+'fun-tennis-games--dingles.html'},
  {t:'Court ping pong',s:3,lv:['beginner','intermediate'],d:'Quick doubles game for moving and talking',u:TIP+'fun-tennis-games--ping-pong.html'},
  {t:'Four square',s:3,lv:['orange','beginner'],d:'Court version for three to five players',u:TIP+'cardio-tennis-with-michael-harper--four-square.html'},
  {t:'Basic ladder drills',s:1,lv:['orange','beginner'],d:'First agility ladder patterns',u:HOME+'cardio-tennis-with-michael-harper--basic-ladder-drills.html'},
  {t:'Agility ladders',s:1,lv:['intermediate','advanced'],d:'Harder ladder patterns',u:HOME+'cardio-tennis-with-michael-harper--agility-ladder-exercises.html'}
];
/* full practice plan manuals, as PDFs */
const MANUAL = 'https://www.usta.com/content/dam/usta/content-fragments/tennis-service-center/assets/pdfs/Net-Generation-Practice-Plan-';
const MANUALS = [['Red ball','Red'],['Orange ball','Orange'],['Green ball','Green'],['Yellow ball','Yellow']].map(x=>({t:x[0],u:MANUAL+x[1]+'.pdf'}));

/* links on the public Free training page */
const LINKS = [
  {t:'Dynamic warm-up',s:1,d:'Get loose before you play',by:'USTA',u:TIP+'dynamic-warm-up-and-flexibility-training.html'},
  {t:'10-minute warm-up',s:0,d:'A quick hit before a match',by:'USTA',u:TIP+'improve-your-tennis-game--the-10-minute-warm-up.html'},
  {t:'Forehands for beginners',s:0,d:'Learn it by rallying with yourself',by:'USTA',u:TIP+'instant-rally-forehand.html'},
  {t:'Varying your serve',s:0,d:'Change speed, spot and spin',by:'USTA',u:TIP+'quick-tennis-tips--varying-your-serve.html'},
  {t:'Jump rope drills',s:1,d:'Quickness and timing at home',by:'USTA',u:HOME+'cardio-tennis-with-michael-harper--jump-rope-drills.html'},
  {t:'Three-ball drills',s:1,d:'Footwork with shoes and three balls',by:'USTA',u:HOME+'cardio-tennis-with-michael-harper--three-ball-drills.html'},
  {t:'Visualize success',s:2,d:'Make a plan before you play it',by:'USTA',u:TIP+'the-mental-game--visualize-success--part-2-.html'},
  {t:'Confidence and motivation',s:3,d:'A mental minute with Dr. Larry Lauer',by:'USTA',u:HOME+'mental-minute-with-larry-lauer--6-confidence---motivation.html'},
  {t:'Goal setting',s:4,d:'Why goals help, and how to start',by:'USTA',u:HOME+'mental-minute-with-larry-lauer--1--goal-setting.html'},
  {t:'Scoring tennis',s:4,d:'Points, games, sets and tiebreaks',by:'USTA',u:TIP+'tennis-scoring-rules.html'},
  {t:'Sportsmanship',s:4,d:'How to compete the right way',by:'USTA',u:TIP+'tennis-sportsmanship.html'},
  {t:'More tips and instruction',s:4,d:'The full USTA library',by:'USTA',u:'https://www.usta.com/en/home/improve/tips-and-instruction.html'}
];

/* Invented people, shown until you start fresh. Days are counted back from today. */
const SAMPLES = [
  {name:'Mia Torres',age:7,track:'orange',contact:'Elena (mom)',weeks:14,total:10,used:8,slot:[0,'16:00',45,'Court 2'],from:[1,2,1,2,1],to:[2,3,2,4,2],goals:[['Rally 10 balls in a row',0],['Remember ready position',1]],work:['Ball tap challenge, 5 minutes a day'],note:'Hit a new rally record of 7. Great energy after misses.',sent:33,rate:{utr:'1.20'},update:['You reset so well after misses today. Keep using that big breath!',3]},
  {name:'Jordan Blake',age:34,track:'beginner',contact:'',weeks:9,total:8,used:3,slot:[1,'18:00',60,'Court 1'],from:[1,1,2,1,2],to:[2,2,2,2,3],goals:[['Get 5 of 10 serves in',0],['Play a full game',0]],work:['Toss practice, 10 a day'],note:'Contact point is moving out front. Keep the split step going.',sent:12,rate:{alta:'C5',ntrp:'2.5',ntrpType:'S'},update:['Toss is getting steadier. Ten a day is paying off.',0]},
  {name:'Priya Shah',age:15,track:'intermediate',contact:'Anil (dad)',weeks:20,total:12,used:11,slot:[0,'17:00',60,'Court 1'],from:[3,2,2,2,3],to:[3,3,3,3,4],goals:[['Trust the spin second serve in matches',0],['Win a set from behind',1]],work:['Second serves, 30 balls twice a week'],note:'Only two double faults in the pressure games.',sent:31,rate:{utr:'4.35'},update:['Second serve held up under pressure. Trust it this weekend.',2]},
  {name:'Marcus Lee',age:17,track:'advanced',contact:'Denise (mom)',weeks:25,total:20,used:9,slot:[2,'16:30',90,'Court 3'],from:[4,3,2,3,3],to:[4,4,3,4,4],goals:[['Backhand down the line on the run',0],['Use the full routine in every tiebreak',0]],work:['Film 10 backhands','Match log after each tournament'],note:'Backhand project is holding up on fed balls. Take it live next week.',sent:8,rate:{utr:'8.10'},update:['Backhand project is ready for live points next week.',0]},
  {name:'Sofia Reyes',age:41,track:'intermediate',contact:'',weeks:16,total:10,used:5,slot:[3,'09:00',60,'Court 2'],from:[3,2,3,2,2],to:[3,3,3,3,3],goals:[['Come to the net three times a set',0]],work:['Wall volleys, 50 each side'],note:'Approach footwork is much smoother.',sent:20,rate:{alta:'B3',ntrp:'3.5',ntrpType:'C'},update:['Great feet on the approach. Let\'s add the first volley.',1]}
];
