// shots.js — deterministic states for the four screenshots. Each one is built from a
// seed alone, so the same seed always renders the same frame.
import { CLUBS, GROUNDS } from './config.js';
import { createMatch, stepMatch, pickControlled } from './world.js';
import { aiMove } from './ai.js';
import { makeCrowd, burstConfetti } from './crowd.js';

function simulate(m, seconds) {
  // Let the AI drive every player (controlled = -1) and run the real match step.
  for (let step = 0; step < seconds * 60; step++) {
    m.controlled = -1;
    stepMatch(m, 1 / 60, aiMove);
    if (m.phase === 'fulltime') break;
  }
  pickControlled(m);
}

export function buildShotState(mode, seed) {
  const home = CLUBS[0];
  const away = CLUBS[1];
  const ground = GROUNDS[0];
  const crowd = makeCrowd(seed, ground);
  const session = {
    screen: 'match', clubIdx: 0, groundIdx: 0, formationIdx: 0,
    round: 0, featsBanked: [], playedClubs: ['ember'],
  };

  if (mode === 'kickoff') {
    const m = createMatch(home, away, 'lantern-433', ground, seed);
    return { match: m, crowd, session, freezeT: 0 };
  }

  if (mode === 'play') {
    const m = createMatch(home, away, 'lantern-433', ground, seed);
    m.phase = 'play';
    simulate(m, 38);
    m.phase = 'play';
    if (m.flow < 2) m.flow = 3;
    return { match: m, crowd, session, freezeT: 0 };
  }

  if (mode === 'goal') {
    const m = createMatch(home, away, 'lantern-433', ground, seed);
    m.phase = 'play';
    simulate(m, 23);
    // A goal for the home side, mid-celebration: banner up, crowd roaring.
    m.score = [1, 0];
    m.goalTeam = 0;
    m.goalScorer = m.players[4];
    m.players[4].goals = 1;
    m.clock = (23.23 / 90) * 150; // reads 23:14 on the match clock
    m.phase = 'goal';
    m.phaseT = 0.9;
    m.crowdExcite = 1;
    m.flow = 4;
    m.featsEarned = ['first-blood'];
    burstConfetti(crowd, 640, 240, 90);
    burstConfetti(crowd, 300, 200, 40);
    burstConfetti(crowd, 980, 200, 40);
    return { match: m, crowd, session, freezeT: 0.9 };
  }

  // fulltime
  const m = createMatch(home, away, 'lantern-433', ground, seed);
  m.score = [2, 1];
  m.clock = 150;
  m.phase = 'fulltime';
  m.phaseT = 0;
  m.winner = 0;
  m.goalTeam = 0;
  m.goalScorer = m.players[4];
  m.players[4].goals = 2;
  m.events = [
    { t: 12, text: '4 EMB scores — 1-0' },
    { t: 34, text: '7 HAR scores — 1-1' },
    { t: 67, text: '4 EMB scores — 2-1' },
  ];
  m.featsEarned = ['first-blood', 'brace', 'flow-five'];
  session.featsBanked = ['first-blood', 'brace', 'flow-five'];
  return { match: m, crowd, session, freezeT: 0 };
}
