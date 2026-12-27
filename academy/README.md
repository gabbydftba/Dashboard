# Tennis academy

A coach dashboard, a player view, four lesson plans and free training. Plain HTML, CSS and JavaScript with no build step.

- `photos/`: pictures for the home page slideshow, listed in `SLIDES` in `data.js`.
- `data.js`: academy name, slideshow, lesson plans, free training and sample players. Edit this to change content.
- `app.js`: the pages.
- `cloud.js`: Google sign-in and shared data.
- `config.js`: which Google project to use.
- `firestore.rules`: who may see and change what.
- `test/run.py`: checks to run before every change.
- `style.css`: the look.

## Logins and data

Everyone signs in with Google. The head coach sees every player. A client sees only the players the coach connected to their Gmail.

Accounts and lesson history are stored in Google Firebase, separate from this code, so updating the site doesn't touch them. The coach's browser keeps a daily copy for 30 days (Players > Go back to an earlier day).

This repository is public, so never commit a backup file or real client details. Read `CLAUDE.md` before changing anything.
