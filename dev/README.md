# Minute Jobs dev kit
Browser FFXI-themed remake of MinuteQuest, played daily on phones by a few friends. Live at https://evan64.github.io/minute-jobs/ from `main`.

## Files
- `dev/core.html`: main game. `dev/modules/*.js`: features in their own `{ }` block, using `modOn(hook,fn)` and `modTab(...)`. Edit these, never `index.html`.
- `dev/build.py`: builds. `dev/check.py`: the release gate. It writes `index.html` only when everything passes. Screenshots land in `/tmp/mjcheck/`.
- `dev/sim.js`: `mkProfile({...})` builds a test party and `bsim(run,secs)` plays a run in a `--test` build (paste into `__T`).
- `dev/proof.py`: checks an inbox row. `carl.json`: replies shown in MORE > DEV, newest first.
- `dev/readsave.py`: rebuilds the save sent with an idea (packed, in 7000 character pieces, because Google Forms silently drops very long answers). Read all pieces with one get_values call, then run it without SHEET files if the result was shown inline; never copy pieces by hand. Saves are private: never commit one or quote it in `carl.json`.
- core.html has a few huge sprite-data lines. Search with `grep -n -o '.\{80\}word.\{80\}'` or cut lines, never print it whole.

## Never break these
1. Saves. localStorage key `minutejobs-v3`, `S.v=5`. Only add keys; migrations are additive and run once behind a flag. Never reset or remove progress, items or currency.
2. Balance. Endgame must stay a challenge: prefer single-digit percentages, caps and costs using `gp()`. Loot must not feed on its own power.
3. Art and sound: CC0 or CC-BY with credit. FFXI names are fine, Square Enix art or music is not.
4. No outside scripts, trackers, links or data collection. Only exception, chosen by Evan: MORE > DEV sends the save with an idea and says so on screen. No secrets in this public repo.
5. Phone first (360px wide). Players want less text and clutter. Press Start 2P lacks many symbols, so use plain words.

## Useful names
`S` save, `G` current run or null, `calc(h)` hero stats, `makeFoe` foe stats, `dmgMember` damage taken, `hurtFoe` damage dealt, `ABI` abilities, `CLS` jobs, `PDEF` passives, `TAL` talents, `SIG` job materia traits, `EVLV` event levels, `draw()` menus.
Hooks: init, calc, abs, cast, foeDmg, taken, kill, gold, xp, march, price, runStart, win, lose, finish, tick, render, renderBg.
