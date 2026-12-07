// main.js — the glue: screens, the frame loop, and the human's hands on the ball.
// It reads input, drives the controlled player, and asks world/render to do the rest.
import { CANVAS_W, CANVAS_H, CLUBS, GROUNDS, FORMATION_IDS, CUP_ROUNDS, FEATS } from './config.js';
import { mulberry32, clamp } from './random.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { createMatch, stepMatch, pickControlled, moveControlled, passBall, shootBall } from './world.js';
import { aiMove } from './ai.js';
import { bestPassTarget } from './tactics.js';
import { makeCrowd, stepCrowd, burstConfetti } from './crowd.js';
import { drawWorld, drawMenu, drawFullTime, drawPaused } from './render.js';
import { buildShotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sounds = new SoundBank();
window.__lantern = { errors: [] };
window.addEventListener('error', (e) => window.__lantern.errors.push(String(e.message)));

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const seed = parseInt(params.get('seed') || '1', 10) || 1;

// Session state: club, ground, shape, cup round, banked feats. Survives between matches.
const session = {
  screen: 'menu', // menu | match | fulltime
  clubIdx: 0, groundIdx: 0, formationIdx: 0,
  round: 0, featsBanked: [], playedClubs: [],
  paused: false,
};

let match = null;
let crowd = null;
let shotState = null;
let lastT = performance.now();
let shootHeld = 0;
let prevScore = [0, 0];
let prevPhase = '';

function opponentForRound(round, rng) {
  const pool = CLUBS.filter((c) => c.id !== CLUBS[session.clubIdx].id && !session.playedClubs.includes(c.id));
  return pool[Math.floor(rng() * pool.length)] || CLUBS[(session.clubIdx + 1 + round) % CLUBS.length];
}

function startMatch() {
  const rng = mulberry32(seed + session.round * 7919 + Date.now() % 100000);
  const home = CLUBS[session.clubIdx];
  const away = opponentForRound(session.round, rng);
  session.playedClubs.push(away.id);
  const ground = GROUNDS[session.groundIdx];
  match = createMatch(home, away, FORMATION_IDS[session.formationIdx], ground, seed + session.round * 31);
  crowd = makeCrowd(seed + session.round * 17, ground);
  session.screen = 'match';
  session.paused = false;
  prevScore = [0, 0];
  prevPhase = 'kickoff';
  sounds.ensure();
  sounds.whistle(1);
}

function toMenu() {
  session.screen = 'menu';
  match = null;
  crowd = null;
}

function humanPass() {
  if (!match || match.phase !== 'play') return;
  const p = match.players[match.controlled];
  if (!p || match.ball.owner !== p) return;
  const dir = input.moveVector();
  let dx = dir.x, dy = dir.y;
  if (dx === 0 && dy === 0) {
    dx = input.mouse.x - p.x; dy = input.mouse.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
  }
  const target = bestPassTarget(match, p, dx, dy);
  if (target) {
    passBall(match, p, target, 0.25);
    sounds.pass();
  }
}

function humanShoot() {
  if (!match || match.phase !== 'play') return;
  const p = match.players[match.controlled];
  if (!p || match.ball.owner !== p) return;
  shootBall(match, p);
  sounds.kick(0.8);
}

function handleMenuInput() {
  if (input.hit('Enter', 'NumpadEnter')) { startMatch(); return; }
  if (input.hit('ArrowLeft')) session.clubIdx = (session.clubIdx + CLUBS.length - 1) % CLUBS.length;
  if (input.hit('ArrowRight')) session.clubIdx = (session.clubIdx + 1) % CLUBS.length;
  if (input.hit('ArrowUp')) session.groundIdx = (session.groundIdx + GROUNDS.length - 1) % GROUNDS.length;
  if (input.hit('ArrowDown')) session.groundIdx = (session.groundIdx + 1) % GROUNDS.length;
  if (input.hit('Digit1')) session.formationIdx = 0;
  if (input.hit('Digit2')) session.formationIdx = 1;
  if (input.hit('Digit3')) session.formationIdx = 2;
  if (input.mouse.clicked) {
    sounds.ensure(); sounds.click();
    const mx = input.mouse.clickX, my = input.mouse.clickY;
    // Club cards.
    for (let i = 0; i < CLUBS.length; i++) {
      const x = 90 + (i % 4) * 280;
      const y = 360 + Math.floor(i / 4) * 74;
      if (mx >= x && mx <= x + 262 && my >= y && my <= y + 58) { session.clubIdx = i; return; }
    }
    // The big START line.
    if (my > 670 && my < 720) startMatch();
  }
}

function handleMatchInput(dt) {
  if (input.hit('KeyP')) { session.paused = !session.paused; return; }
  if (input.hit('KeyM')) { toMenu(); return; }
  if (session.paused) return;
  if (input.hit('Space', 'KeyJ') || input.mouse.clicked) humanPass();
  if (input.mouse.rightClicked) humanShoot();
  if (input.down('KeyK')) {
    shootHeld += dt;
    if (shootHeld > 0.55) { humanShoot(); shootHeld = -999; }
  } else if (input.hit('KeyK')) {
    humanShoot();
  }
  if (input.down('KeyK') === false) shootHeld = 0;
  // Drive the controlled player.
  const dir = input.moveVector();
  const sprint = input.down('ShiftLeft', 'ShiftRight');
  if (match.phase === 'play') moveControlled(match, dir, dt, sprint);
}

function handleFullTimeInput() {
  if (input.hit('KeyR')) {
    if (match.winner === 0 && session.round < 2) {
      session.round++;
      startMatch();
    } else if (match.winner === 0) {
      session.round = 0;
      session.playedClubs = [];
      startMatch();
    } else {
      startMatch(); // replay the round you lost
    }
    return;
  }
  if (input.hit('KeyM')) toMenu();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const t = now / 1000;

  if (shotState) {
    // A frozen screenshot frame: animate only the crowd/confetti, on a fixed clock.
    const m = shotState.match;
    stepCrowd(shotState.crowd, 1 / 60, m.crowdExcite);
    drawWorld(ctx, m, shotState.session, shotState.crowd, shotState.freezeT);
    if (m.phase === 'fulltime') drawFullTime(ctx, m, shotState.session);
    input.endFrame();
    requestAnimationFrame(frame);
    return;
  }

  if (session.screen === 'menu') {
    handleMenuInput();
    drawMenu(ctx, session, t);
  } else if (match) {
    if (session.screen === 'match') handleMatchInput(dt);
    else handleFullTimeInput();
    if (!session.paused && session.screen === 'match') {
      stepMatch(match, dt, aiMove);
      // Goal fanfare: once, when the score changes.
      if (match.score[0] !== prevScore[0] || match.score[1] !== prevScore[1]) {
        sounds.goalCheer();
        burstConfetti(crowd, 640, 220, 110);
        burstConfetti(crowd, 320, 200, 50);
        burstConfetti(crowd, 960, 200, 50);
        prevScore = [...match.score];
      }
      if (match.phase === 'goal' && prevPhase !== 'goal') sounds.whistle(1);
      if (match.phase === 'halftime' && prevPhase !== 'halftime') sounds.whistle(2);
      if (match.phase === 'fulltime' && prevPhase !== 'fulltime') {
        sounds.whistle(3);
        session.featsBanked = [...new Set([...session.featsBanked, ...match.featsEarned])];
        session.screen = 'fulltime';
      }
      prevPhase = match.phase;
      stepCrowd(crowd, dt, match.crowdExcite);
    }
    drawWorld(ctx, match, session, crowd, t);
    if (session.screen === 'fulltime') drawFullTime(ctx, match, session);
    if (session.paused) drawPaused(ctx);
  }
  input.endFrame();
  requestAnimationFrame(frame);
}

// Boot.
if (shotMode) {
  shotState = buildShotState(shotMode, seed);
  document.title = `LANTERN CUP — shot ${shotMode}`;
} else {
  document.title = 'LANTERN CUP — Festival Football';
}
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
requestAnimationFrame(frame);
