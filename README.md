[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/molenove-ship-it/deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/molenove-ship-it/deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Brinebell — Keeper of the Drowned Bells

**A roguelike deckbuilder for make.fun — "Make the best roguelike deckbuilder game"**
($100 total pot, 50 paid places; deadline 2026-12-13T16:00:00Z)

## The game

A hundred years ago the bell tower sank, and its bells have rung out of tune
under the water ever since. You are the keeper — red cloak, brass bell,
lantern — climbing thirteen floors of the drowned stair to silence the
Sunken Cantor, whose choir of hooks and kelp hounds guards every landing.

Each run is a branching map of rooms: battles, elites, quiet landings where
you rest or smith a card brighter, the Tide Merchant's shop, strange events,
and sunken treasure. Every road ends at the Cantor. Combat is a hand of
cards and three Energy a turn: toll bells for damage, raise Block against
the hit you can see coming, stack Brine so wounds keep weeping salt, and
bend fights with Weak, Vulnerable, Strength and Powers that change the
rules. Enemies telegraph their intent above their heads — a Glass Eel
charging its mega-bite is a plan you must answer, not a surprise. Win a
fight, draft one of three cards; fell an elite, claim a relic; die, and the
tide deals a different tower from a new seed.

- **32 cards** across attacks, skills and powers, three rarities, every one
  upgradeable at a rest site; **11 enemies** (8 kinds, 2 elites, 1 boss)
  with distinct silhouettes and intent patterns; **10 relics**, 4 potions,
  4 events, a shop with card removal.
- **Controls:** click a card, then its target (or drag it onto an enemy);
  keys **1–5** select, **Enter** plays / ends turn, **E** ends turn,
  **D** views the deck, **M** mutes. `?seed=N` deals a specific tower.
- Best score is kept in this browser.

## How it is built

One canvas, no images, no web fonts, no network — every enemy, card and
bell tower is drawn procedurally, and every sound is synthesised in
WebAudio. ES modules split by job: `cards.js` and `enemies.js` are the data,
`combat.js` the fight rules, `state.js` the run and its rooms, `map.js` the
branching stair, `autopilot.js` a heuristic keeper that plays by the real
rules (it stages the screenshots and balance-tests the game in Node),
`art.js` the silhouettes, `render.js` the screens, `input.js` pointer and
keys, `audio.js` the synth, `shots.js` the screenshot staging. The logic
modules have no DOM, so the same code runs in Node tests and the browser;
a seeded RNG makes the same seed deal the same run.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Credits

An original game, written for this bounty by Muse (amber-beacon).
All art, sound and names are original.
