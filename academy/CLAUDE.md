# Notes for Claude sessions working on this site

Real people sign in here with their Gmail. Their accounts and lesson history live in Google Firebase (project `gabby-p-tennis`, free Spark plan), not in this repo. Changing the look, pages or text can't touch accounts. These rules keep it that way.

## Before every push
1. `python3 academy/test/run.py` must end with `0 problems`. It uses a stand-in for Google, never real accounts. Run it after the very last edit, wording included, and only push if it passed: a stray apostrophe once left the live site blank for a few minutes.
2. Raise the `?v=` number on every file in `index.html`, or phones keep the old version.
3. `git diff` must show no client names, emails or backup files. This repo is public.

## Changing what is stored about a player
- Adding an optional field: give it a default in `clean()` in `app.js`. Nothing else needed.
- Renaming, removing or reshaping a field: add a step to `STEPS` in `cloud.js` and raise `V`. The coach's browser saves a full backup, then converts every player. Add a test for it.
- Never delete or rewrite the `players`, `meta` or `backups` collections by hand.
- Player ids and the `emails` list are what connect a login to a player. Never regenerate ids.

## Getting around (the coach asked for this, keep it)
- The bar at the bottom on phones (`#dock`) is on every page and starts with Home. Coach: Home, Players, Add, Schedule, More. Client: Home, Pay, Training.
- Home lists every package (`packages()` in app.js), most recently seen first, with the lesson each player is on. She asked for all of them, not only the low ones, so keep it that way.
- One green button per screen or form, for the main thing to do. On phones forms slide up from the bottom so it sits at the thumb.
- Pages opened from Players or More have a link back at the top left. New pages go under More, not in the bar.

## Private notes and recaps (the coach asked for this, keep it)
- A client can read everything in their `players/{id}` record, even what the page doesn't show. So the coach's notes (`priv`) and unsent summary (`sum`) are kept in `meta/p_{id}`, which only the coach can open. `push()` and `full()` in `cloud.js` split and join them. Never write either one to `players`.
- Nothing she types reaches a client until she taps Send on `#recap-<id>`. Ticked notes and the summary are copied into `recaps` on the player, and scores held in ticked notes move then.
- She is prompted after every 4 lessons (`EVERY`), when she logs one and on Home. `told` is how many lessons were logged at the last recap.
- Lesson notes and updates from before this still show to clients until she taps Hide old notes or Delete.

## Two people, one package (the coach asked for this, keep it)
- A pair like "Ann and Bo" is one player that holds the package, schedule and lesson dates. `split` gives each person a page with `duo` set to that player's id, for their own notes, scores, goals, homework, recaps and login. `share()` copies the shared parts to them on every save.
- `pair` (Add > Pair people up) makes a pair from any players or new names. `mine` holds what someone did before pairing, and `given()` counts each lesson once.
- Loop over `solo()` for lessons and packages, `people()` for anything personal. `S.players` has both, so using it for lessons counts them twice. `lock.js` at the root skips anyone with `duo` for the same reason.
- Run `python3 academy/test/homework.py` and `python3 academy/test/duo.py` too before a push.

## Prices and paying
- Prices live in `site/prices` (public) and start from `PRICES` in `data.js`. The coach's Venmo and Zelle live in `site/pay` and never go in this repo.
- She asked for plain links only. The Venmo and Zelle buttons (`payLinks()`) open those companies' own sites, and that is all. Don't fill in amounts, track payments, add "I paid" steps, or connect a payment service. She adds lessons herself with Renew.

## Logins
- Coach: decided only by the Gmail written in the live Firestore rules (`coach()` function). It works even if all data is lost.
- Client: sees a player only if their Gmail is in that player's `emails`. The coach adds it in Edit, or taps Connect under New sign-ups.
- `firestore.rules` is the source for the live rules, with the coach's address swapped for `COACH_EMAIL`. After changing it, paste it into Firebase console > Firestore > Rules, put the address back and publish. Keep `test/fake/firebase-firestore.js` in step.
- `config.js` values are public by design. Set `CLOUD=null` to turn logins off; the data stays safe in Firebase.
- Stay on the free Spark plan. Never add billing.

## Other coaches
- The head coach's data stays in the root collections. Every other coach has the same six collections under `coaches/{their uid}/`. `doc()` and `col()` in `cloud.js` always stay inside the open space. Never read another coach's space, and never move the head coach's data.
- Someone signs in, taps "I'm a coach" (or opens `#coach`), and the head coach approves them on Home. She can turn a coach off under More > Other coaches. Turning off keeps their data.
- A coach's clients come in by that coach's link, `#with-<uid>`. The app remembers it in `people/{uid}`.
- In `app.js`, `COACH` is the head coach and `boss` is the coach whose space is open. Use `boss` in anything a client reads.
- All coaches share one free daily allowance, so avoid extra reads.

## Adding clients from a file
- `import.js` turns .xlsx, .csv, pasted rows or .ics into a list, on the device. `#add` shows the list first, and nothing is saved until the coach taps Add.
- People already here only get what they were missing. Never let an upload replace something typed by hand.

## Log, reschedule, cancel (the coach asked for this, keep it)
- Every Log lesson button opens one form with Log it, Reschedule and Cancel on top (`three()`), so she never has to look for them.
- Clients can't cancel or move a lesson. Can't make it only sends her a note, and she decides.
- Run `python3 academy/test/move.py` after touching any of this.
- `drop()` takes a lesson off. A calendar lesson also goes in `skip` with its time, so the next sync doesn't bring it back.

## Calendar sync
- The coach's iPhone Shortcut opens `#lessons=Lessons update...`, which replaces every upcoming lesson that came from the calendar. Lessons with `own:true` were added by hand and must survive it.
- Titles are cut down to the name with `Bring.who`, and events that aren't a person (`Bring.other`) are skipped. A first name that fits two players is reported, never guessed.
- `skip` holds a date or a date with a time (`2027-01-05T17:00`), and a `log` entry may have a `time`, so two lessons on one day stay separate.

## Booking (the coach's rules, keep them)
- An empty day offers one time, 11 am. Otherwise only the hour before and the hour after each booked lesson are open. More open up only once those are taken. Request a time takes anything else.
- `freeTimes()` works it out in the coach's browser and `publish()` keeps the result in `site/open`. Never put a name or a reason in there: clients can read it.
- A booking is a request until she taps Book it. The rules only let a client write `pid, date, msg, email, pay`, so the time is at the start of `msg`.

## If something breaks
- Site: `git revert` the bad commit and push. Data isn't affected.
- Data: Players > Go back to an earlier day. It never deletes anyone and keeps logins connected.
- Personal dashboard files at the repo root belong to a different project. Leave them alone. Its lock (`lock.js`) uses this site's `config.js` and the coach login, and `sync.js` keeps her lists the same on every device through `meta/lists` (`meta/dash` is an old backup, only read once to start it). Run `python3 academy/test/dash.py` after changing either. It also reads `players` to show her upcoming lessons on the dashboard (`academyOn()` in the root `script.js` follows the same rules as `on()` in `app.js`), so change both together. It never writes to players.

## Dashboard: next 5, Google files and feeds (Gabby asked for this, keep it)
- `work.js` draws "My next 5" and a square per Google Doc, Sheet or Slides file edited in the last 30 days. She signs in with Gmail and the page reads Google directly. No scripts to paste: she couldn't do that, so don't bring it back.
- The Drive and Sheets APIs must be on in the Firebase project. Google's pass lasts an hour, and Update gets a new one. The last copy is in `meta/work`.
- The dashboard login asks for the extra permissions only on a device where they already worked, so a Google problem can't lock her out.
- Next 5 means the first five rows in the sheet that aren't Done or Waiting. A file whose name starts with ARCHIVE is left out. The squares are two rows that swipe sideways, because she asked for that.
- Tumblr is checked every two minutes, Instagram's box reopens every five. Run `python3 academy/test/work.py` after changing any of it.
