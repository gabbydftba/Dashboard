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

## If something breaks
- Site: `git revert` the bad commit and push. Data isn't affected.
- Data: Players > Go back to an earlier day. It never deletes anyone and keeps logins connected.
- Personal dashboard files at the repo root belong to a different project. Leave them alone.
