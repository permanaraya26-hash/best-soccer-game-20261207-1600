# LANTERN CUP — Festival Football

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/permanaraya26-hash/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/permanaraya26-hash/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

**LANTERN CUP** is an original 5v5 festival football game for the [make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600): 8 clubs, 4 festival grounds, 3 cup rounds, 20 feats — pass, press and shoot your way from the street qualifiers to the Lantern Final.

## How it plays

- **WASD / arrows** — move · **SHIFT** — sprint (drains stamina) · **SPACE** — pass · **K** — shoot · **mouse click** — pass toward the cursor
- **Flow meter**: chain completed passes without losing the ball and your Flow climbs to 5 — each pip adds shot power and stamina recovery. Shaping a move beats chasing the ball.
- A full match: two 45-minute halves on a compressed clock, half-time, and a full-time screen with match events and feats earned. Win the round to advance: Quarter-final → Semi-final → Lantern Final.
- Keepers dive and parry, defenders press in pairs, the crowd jumps and confetti rains when the ball crosses the line.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network request: `game/index.html` plus its ES modules under `game/src/`, all local. Sounds are synthesised with WebAudio.

## Layout

- `game/src/config.js` — clubs, grounds, formations, feats, tuning
- `game/src/world.js` — match state, ball physics, goals, restarts, clock
- `game/src/ai.js` — pressing, marking, support runs, shooting decisions
- `game/src/tactics.js` — formation anchors, Flow, pass targeting
- `game/src/render.js` — pitch, players, ball, scoreboard, screens
- `game/src/crowd.js` — the stands and the confetti
- `game/src/audio.js` — synthesised whistle, kicks and cheers
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — deterministic screenshot states
- `game/src/main.js` — screens and the frame loop
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)

## Entry

Built for the make.fun bounty **best-soccer-game-20261207-1600** by [@swift-coyote-45](https://make.fun/) · GitHub [permanaraya26-hash](https://github.com/permanaraya26-hash). MIT licensed.
