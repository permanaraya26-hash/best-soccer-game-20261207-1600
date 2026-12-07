// world.js — the match itself: players, ball, clock, goals, kick-offs and restarts.
// It owns the state and the physics step. Rendering and AI live elsewhere.
import { PITCH, GOAL_HALF, GOAL_DEPTH, CROSSBAR_Z, MATCH_SECONDS, HALF_SECONDS, PLAYER_R, BALL_R, PLAYER_SPEED, SPRINT_MULT, TIRED_MULT, SPRINT_DRAIN, STAMINA_REGEN, BALL_FRICTION, SHOT_POWER, PASS_POWER, FORMATIONS } from './config.js';
import { clamp, dist, mulberry32 } from './random.js';

export function makePlayer(team, role, num, x, y) {
  return {
    team, role, num, x, y, vx: 0, vy: 0,
    homeX: x, homeY: y, stamina: 100, sprinting: false,
    goals: 0, saves: 0, tackles: 0, passes: 0,
  };
}

export function createMatch(homeClub, awayClub, formationId, ground, seed) {
  const rng = mulberry32(seed);
  const spots = FORMATIONS[formationId].spots;
  const players = [];
  const roles = ['GK', 'DF', 'DF', 'MF', 'MF', 'FW', 'FW', 'FW', 'FW'];
  // 5v5 on the pitch: keeper + 4 outfield. Formation spots list 9; we use GK + first 4 outfield spots.
  const useSpots = [spots[0], spots[1], spots[2], spots[4], spots[6]];
  const useRoles = ['GK', 'DF', 'DF', 'MF', 'FW'];
  for (let t = 0; t < 2; t++) {
    const attackingRight = t === 0; // home attacks right in the first half
    for (let i = 0; i < 5; i++) {
      const s = useSpots[i];
      const fx = attackingRight ? s[0] : 1 - s[0];
      const x = PITCH.x + fx * PITCH.w;
      const y = PITCH.y + s[1] * PITCH.h;
      players.push(makePlayer(t, useRoles[i], i === 0 ? 1 : i + 1, x, y));
    }
  }
  void roles;
  const m = {
    homeClub, awayClub, formationId, ground, seed, rng,
    players,
    ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: 0 },
    score: [0, 0],
    clock: 0, // real seconds elapsed
    half: 1,
    phase: 'kickoff', // kickoff | play | goal | halftime | fulltime
    phaseT: 0,
    goalScorer: null,
    goalTeam: -1,
    flow: 0, // consecutive completed passes by the player's team
    passChain: 0,
    controlled: 4, // index into players: the outfield player the human drives
    kickoffTeam: 0,
    events: [], // {t, text} feed for the full-time screen
    featsEarned: [],
    saves: [0, 0],
    tacklesWon: [0, 0],
    shots: [0, 0],
    trailed: [false, false],
    lastGoalMinute: -1,
    crowdExcite: 0.25,
    winner: -1,
  };
  // Set the kick-off: taker on the ball, controlled player nearest it.
  placeKickoff(m);
  return m;
}

export function matchMinute(m) {
  return (m.clock / MATCH_SECONDS) * 90;
}

export function clockText(m) {
  const mm = Math.floor(matchMinute(m));
  const ss = Math.floor(((matchMinute(m) - mm) * 60));
  return String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
}

function placeKickoff(m) {
  const spots = FORMATIONS[m.formationId].spots;
  const useSpots = [spots[0], spots[1], spots[2], spots[4], spots[6]];
  for (let t = 0; t < 2; t++) {
    // Ends are fixed for the whole match: home attacks right, away attacks left.
    const attackingRight = t === 0;
    for (let i = 0; i < 5; i++) {
      const p = m.players[t * 5 + i];
      const s = useSpots[i];
      const fx = attackingRight ? s[0] : 1 - s[0];
      p.x = PITCH.x + fx * PITCH.w;
      p.y = PITCH.y + s[1] * PITCH.h;
      p.vx = 0; p.vy = 0;
      p.homeX = p.x; p.homeY = p.y;
    }
  }
  // The kick-off taker stands on the ball.
  const taker = m.players[m.kickoffTeam * 5 + 4];
  taker.x = PITCH.x + PITCH.w / 2 - (m.kickoffTeam === 0 ? 26 : -26);
  taker.y = PITCH.y + PITCH.h / 2;
  m.ball.x = PITCH.x + PITCH.w / 2;
  m.ball.y = PITCH.y + PITCH.h / 2;
  m.ball.z = 0; m.ball.vx = 0; m.ball.vy = 0; m.ball.vz = 0;
  m.ball.owner = taker;
  m.ball.lastTouch = m.kickoffTeam;
  m.kickoffAt = m.clock;
  m.phase = 'kickoff';
  m.phaseT = 0;
  pickControlled(m);
}

export function startSecondHalf(m) {
  m.half = 2;
  m.kickoffTeam = 1 - m.kickoffTeam;
  placeKickoff(m);
}

export function pickControlled(m) {
  // The human drives the outfield player nearest the ball on the home team.
  let best = -1, bestD = Infinity;
  for (let i = 0; i < 5; i++) {
    const p = m.players[i];
    if (p.role === 'GK') continue;
    const d = dist(p.x, p.y, m.ball.x, m.ball.y);
    if (d < bestD) { bestD = d; best = i; }
  }
  m.controlled = best < 0 ? 1 : best;
}

export function earnFeat(m, id) {
  if (!m.featsEarned.includes(id)) m.featsEarned.push(id);
}

function concedeGoal(m, team, scorer, fromKickoffMove) {
  m.score[team]++;
  scorer.goals++;
  m.goalTeam = team;
  m.goalScorer = scorer;
  m.phase = 'goal';
  m.phaseT = 0;
  m.crowdExcite = 1;
  m.lastGoalMinute = matchMinute(m);
  const mm = Math.floor(matchMinute(m));
  m.events.push({ t: mm, text: `${scorer.num} ${team === 0 ? m.homeClub.short : m.awayClub.short} scores — ${m.score[0]}-${m.score[1]}` });
  if (team === 0 && m.score[0] === 1 && m.score[1] === 0) earnFeat(m, 'first-blood');
  if (scorer.goals === 2) earnFeat(m, 'brace');
  if (scorer.goals === 3) earnFeat(m, 'hat-trick');
  if (m.score[0] + m.score[1] >= 5 && team === 0) earnFeat(m, 'five-star');
  if (mm >= 80 && m.score[0] > m.score[1] && team === 0) earnFeat(m, 'last-gasp');
  if (fromKickoffMove && team === 0) earnFeat(m, 'dead-ball');
  if (m.score[1] > m.score[0]) m.trailed[0] = true;
  if (m.score[0] > m.score[1]) m.trailed[1] = true;
}

function restartAfterGoal(m) {
  m.kickoffTeam = 1 - m.goalTeam;
  placeKickoff(m);
  m.phase = 'play';
}

function outOfPlayRestart(m) {
  // Ball left the pitch without a goal: quick restart to the nearest sensible taker.
  const b = m.ball;
  const behindGoal = b.x < PITCH.x - 4 || b.x > PITCH.x + PITCH.w + 4;
  const team = behindGoal
    ? (b.x < PITCH.x + PITCH.w / 2 ? 0 : 1) // goal kick to the team defending that goal
    : (b.lastTouch === 0 ? 1 : 0); // throw-in to the other team
  const taker = m.players[team * 5 + 2];
  b.x = clamp(b.x, PITCH.x + 30, PITCH.x + PITCH.w - 30);
  b.y = clamp(b.y, PITCH.y + 30, PITCH.y + PITCH.h - 30);
  b.z = 0; b.vx = 0; b.vy = 0; b.vz = 0;
  b.owner = taker;
  taker.x = b.x; taker.y = b.y;
  m.phase = 'play';
  pickControlled(m);
}

export function kickBall(m, from, tx, ty, power, lift) {
  const dx = tx - from.x, dy = ty - from.y;
  const len = Math.hypot(dx, dy) || 1;
  m.ball.owner = null;
  m.ball.kickedBy = from;
  m.ball.kickClock = m.clock;
  m.ball.vx = (dx / len) * power;
  m.ball.vy = (dy / len) * power;
  m.ball.vz = lift || 0;
  m.ball.lastTouch = from.team;
  m.ball.x = from.x + (dx / len) * (PLAYER_R + BALL_R + 2);
  m.ball.y = from.y + (dy / len) * (PLAYER_R + BALL_R + 2);
}

export function passBall(m, from, target, lead) {
  const tx = target.x + (target.vx || 0) * (lead || 0.25);
  const ty = target.y + (target.vy || 0) * (lead || 0.25);
  const d = dist(from.x, from.y, tx, ty);
  const power = clamp(PASS_POWER * (0.55 + d / 700), 260, 560);
  kickBall(m, from, tx, ty, power, 0);
  from.passes++;
  m.pendingPass = { receiver: target, team: from.team, chainAt: m.passChain };
}

export function shootBall(m, from) {
  const goalX = from.team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  // Aim for a corner, not the keeper: the far post beats him more often than the middle.
  const side = m.rng() < 0.5 ? -1 : 1;
  const goalY = PITCH.y + PITCH.h / 2 + side * (GOAL_HALF - 28) + (m.rng() - 0.5) * 24;
  const flowBonus = 1 + m.flow * 0.06;
  const d = dist(from.x, from.y, goalX, goalY);
  const power = clamp(SHOT_POWER * flowBonus * (0.8 + d / 1400), 420, 900);
  // Lift just enough to rise and drop under the bar by the goal line: too much
  // lift sails over, too little never leaves the turf.
  const lift = 50 + d * 0.28;
  kickBall(m, from, goalX, goalY, power, lift);
  m.shots[from.team]++;
  m.shotFromOutside = d > 300;
  m.shotAt = m.clock;
}

function stepBall(m, dt) {
  const b = m.ball;
  if (b.owner) {
    b.x = b.owner.x; b.y = b.owner.y; b.z = 0;
    return;
  }
  const grip = m.ground.ballGrip;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (b.z > 0) b.vz -= 520 * dt; // gravity on a rising shot
  if (b.z <= 0) { b.z = 0; if (b.vz < 0) b.vz = 0; }
  const fr = Math.pow(BALL_FRICTION, dt * 60) * (0.94 + 0.06 * grip);
  b.vx *= fr; b.vy *= fr;
  if (Math.hypot(b.vx, b.vy) < 12) { b.vx = 0; b.vy = 0; }
}

function goalLineCrossed(m) {
  const b = m.ball;
  if (b.owner) return;
  const cy = PITCH.y + PITCH.h / 2;
  if (b.x < PITCH.x - 2 && Math.abs(b.y - cy) < GOAL_HALF && b.z < CROSSBAR_Z) return 1; // away scores (home goal)
  if (b.x > PITCH.x + PITCH.w + 2 && Math.abs(b.y - cy) < GOAL_HALF && b.z < CROSSBAR_Z) return 0; // home scores
  return -1;
}

function tryCatch(m) {
  const b = m.ball;
  if (b.owner) return;
  const speed = Math.hypot(b.vx, b.vy);
  for (let i = 0; i < 10; i++) {
    const p = m.players[i];
    // The kicker cannot catch their own kick until it has travelled away.
    if (p === b.kickedBy && m.clock - (b.kickClock || 0) < 0.4) continue;
    // A struck ball leaves the foot too fast for an outfielder to stick a leg out:
    // for a heartbeat after a hard kick, only the keeper can play it.
    const struck = speed > 380 && m.clock - (b.kickClock || 0) < 0.15;
    if (struck && p.role !== 'GK') continue;
    const d = dist(p.x, p.y, b.x, b.y);
    const catchR = p.role === 'GK' ? 30 : 24;
    if (d < catchR && b.z < 20 && speed < 620) {
      // A hard shot is not trapped: a keeper parries it if he can reach it, and an
      // outfielder can only deflect it. Placement beats the keeper, not pace alone.
      if (speed > 380) {
        const reach = Math.abs(b.y - p.y);
        if (p.role === 'GK') {
          if (reach > 24) continue; // beaten — the ball flies on toward the line
          if (m.rng() < 0.8) {
            p.saves++;
            m.saves[p.team]++;
            b.vx = -b.vx * 0.4 + (m.rng() - 0.5) * 200;
            b.vy = -b.vy * 0.4 + (m.rng() - 0.5) * 200;
            b.vz = 90;
            b.lastTouch = p.team;
            m.events.push({ t: Math.floor(matchMinute(m)), text: `Save! ${p.team === 0 ? m.homeClub.short : m.awayClub.short} keeper parries` });
            if (m.saves[p.team] >= 5) earnFeat(m, 'wall');
          }
          return;
        }
        // Outfield block: deflect, never trap.
        b.vx = -b.vx * 0.35 + (m.rng() - 0.5) * 160;
        b.vy = -b.vy * 0.35 + (m.rng() - 0.5) * 160;
        b.vz = 60;
        b.lastTouch = p.team;
        return;
      }
      const wasPass = m.pendingPass && m.pendingPass.receiver === p;
      b.owner = p;
      b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0;
      b.lastTouch = p.team;
      if (wasPass && p.team === m.pendingPass.team) {
        m.passChain++;
        if (p.team === 0) {
          m.flow = Math.min(5, m.flow + 1);
          if (m.flow >= 5) earnFeat(m, 'flow-five');
          if (m.passChain >= 10) earnFeat(m, 'perfect-flow');
        }
      } else if (m.pendingPass && p.team !== m.pendingPass.team) {
        // Intercepted: the chain breaks and the press wins.
        m.passChain = 0;
        if (p.team === 0) { m.flow = 0; }
        p.tackles++;
        m.tacklesWon[p.team]++;
        if (m.tacklesWon[0] >= 8) earnFeat(m, 'press-machine');
      }
      m.pendingPass = null;
      pickControlled(m);
      return;
    }
  }
}

function tryTackle(m, dt) {
  const b = m.ball;
  if (!b.owner) return;
  const carrier = b.owner;
  for (let i = 0; i < 10; i++) {
    const p = m.players[i];
    if (p.team === carrier.team || p.role === 'GK') continue;
    const d = dist(p.x, p.y, carrier.x, carrier.y);
    if (d < PLAYER_R + BALL_R + 6) {
      // A tackle is a chance per second, not per tick: a presser standing on the
      // carrier wins it in about two seconds, so a dribble can still breathe.
      if (m.rng() < 0.55 * dt) {
        b.owner = p;
        b.lastTouch = p.team;
        p.tackles++;
        m.tacklesWon[p.team]++;
        m.passChain = 0;
        if (p.team === 0) m.flow = 0;
        if (m.tacklesWon[0] >= 8) earnFeat(m, 'press-machine');
        pickControlled(m);
      } else {
        carrier.vx += (carrier.x - p.x) * 0.4;
        carrier.vy += (carrier.y - p.y) * 0.4;
      }
      return;
    }
  }
}

function movePlayer(m, p, tx, ty, dt, sprint) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  let speed = PLAYER_SPEED * (p.role === 'GK' ? 0.85 : 1);
  if (sprint && p.stamina > 8) {
    speed *= SPRINT_MULT;
    p.stamina = Math.max(0, p.stamina - SPRINT_DRAIN * dt);
    p.sprinting = true;
  } else {
    p.sprinting = false;
    p.stamina = Math.min(100, p.stamina + STAMINA_REGEN * dt * (p.sprinting ? 0.4 : 1));
  }
  if (p.stamina < 20) speed *= TIRED_MULT;
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
  p.x = clamp(p.x + p.vx * dt, PITCH.x - GOAL_DEPTH - 10, PITCH.x + PITCH.w + GOAL_DEPTH + 10);
  p.y = clamp(p.y + p.vy * dt, PITCH.y - 14, PITCH.y + PITCH.h + 14);
}

export function moveControlled(m, dir, dt, sprint) {
  const p = m.players[m.controlled];
  if (!p) return;
  if (dir.x === 0 && dir.y === 0) {
    p.vx *= 0.82; p.vy *= 0.82;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.stamina = Math.min(100, p.stamina + STAMINA_REGEN * dt);
    return;
  }
  movePlayer(m, p, p.x + dir.x * 100, p.y + dir.y * 100, dt, sprint);
}

export function stepMatch(m, dt, aiMove) {
  if (m.phase === 'fulltime') return;
  m.phaseT += dt;
  m.crowdExcite = Math.max(0.2, m.crowdExcite - dt * 0.05);

  if (m.phase === 'goal') {
    if (m.phaseT > 2.6) restartAfterGoal(m);
    return;
  }
  if (m.phase === 'halftime') {
    if (m.phaseT > 3) startSecondHalf(m);
    return;
  }
  if (m.phase === 'kickoff') {
    if (m.phaseT > 0.9) m.phase = 'play';
    return;
  }

  m.clock += dt;
  if (m.half === 1 && m.clock >= HALF_SECONDS) {
    m.phase = 'halftime';
    m.phaseT = 0;
    m.events.push({ t: 45, text: `Half-time: ${m.score[0]}-${m.score[1]}` });
    return;
  }
  if (m.clock >= MATCH_SECONDS) {
    m.phase = 'fulltime';
    m.phaseT = 0;
    m.winner = m.score[0] > m.score[1] ? 0 : m.score[0] < m.score[1] ? 1 : -1;
    if (m.winner === 0) {
      if (m.score[1] === 0) earnFeat(m, 'clean-sheet');
      if (m.trailed[0]) earnFeat(m, 'comeback');
      const allFit = m.players.slice(0, 5).every((p) => p.stamina > 50);
      if (allFit) earnFeat(m, 'iron-lungs');
    }
    m.featsEarned = [...new Set(m.featsEarned)];
    return;
  }

  // AI drives everyone except the human-controlled player.
  for (let i = 0; i < 10; i++) {
    if (i === m.controlled) continue;
    aiMove(m, m.players[i], dt);
  }
  stepBall(m, dt);
  const scored = goalLineCrossed(m);
  if (scored >= 0) {
    const scorer = m.ball.lastTouch === scored ? m.players[scored * 5 + 4] : m.players[scored * 5 + 3];
    const fromOutside = m.shotFromOutside && m.clock - (m.shotAt || 0) < 4;
    const fromKickoff = m.clock - (m.kickoffAt || 0) < 8;
    concedeGoal(m, scored, scorer, fromKickoff);
    if (fromOutside && scored === 0) earnFeat(m, 'long-ranger');
    m.shotFromOutside = false;
    return;
  }
  // Ball out of play (not through a goal mouth).
  const b = m.ball;
  if (!b.owner && (b.x < PITCH.x - GOAL_DEPTH || b.x > PITCH.x + PITCH.w + GOAL_DEPTH ||
      b.y < PITCH.y - 18 || b.y > PITCH.y + PITCH.h + 18)) {
    outOfPlayRestart(m);
    return;
  }
  tryCatch(m);
  tryTackle(m, dt);
}

export { placeKickoff, movePlayer };
