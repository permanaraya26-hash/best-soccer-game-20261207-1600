// ai.js — one decision per player per tick: press, mark, support, shoot, pass, keep.
// The human's controlled player is never driven here.
import { PITCH, GOAL_HALF } from './config.js';
import { clamp, dist } from './random.js';
import { formationAnchor, bestPassTarget } from './tactics.js';
import { kickBall, passBall, shootBall, movePlayer } from './world.js';

function goalXFor(m, team) {
  return team === 0 ? PITCH.x + PITCH.w : PITCH.x;
}

function keeperTarget(m, p) {
  const b = m.ball;
  const ownGoalX = p.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const gx = ownGoalX + (p.team === 0 ? 26 : -26);
  const cy = PITCH.y + PITCH.h / 2;
  // Default: shade toward the ball's height on the line.
  let targetY = cy + clamp((b.y - cy) / (PITCH.h / 2), -1, 1) * GOAL_HALF * 0.8;
  // A ball flying at the goal: cut to where it will cross the line.
  if (!b.owner && Math.hypot(b.vx, b.vy) > 200) {
    const movingToward = (p.team === 0 && b.vx < 0) || (p.team === 1 && b.vx > 0);
    if (movingToward) {
      const t = Math.abs((ownGoalX - b.x) / (b.vx || 1));
      if (t < 1.2) targetY = clamp(b.y + b.vy * t, cy - GOAL_HALF, cy + GOAL_HALF);
    }
  }
  return { x: gx, y: targetY };
}

export function aiMove(m, p, dt) {
  const b = m.ball;
  // Ends are fixed: home attacks right, away attacks left. goalXFor(team) is the
  // goal that team attacks, so the goal a team defends is the other one.
  const theirGoal = goalXFor(m, p.team);
  const myGoal = goalXFor(m, 1 - p.team);
  const hasBall = b.owner === p;
  const teamHasBall = b.owner && b.owner.team === p.team;

  if (p.role === 'GK') {
    if (hasBall) {
      // Keeper distributes upfield to a free midfielder.
      const mate = bestPassTarget(m, p, theirGoal > p.x ? 1 : -1, 0);
      if (mate) passBall(m, p, mate, 0.3);
      return;
    }
    const t = keeperTarget(m, p);
    movePlayer(m, p, t.x, t.y, dt, false);
    return;
  }

  if (hasBall) {
    const goalD = dist(p.x, p.y, theirGoal, PITCH.y + PITCH.h / 2);
    const nearestFoe = nearestFoeDist(m, p);
    // Shoot when free inside 300px, or snap one off close in whatever the pressure.
    if ((goalD < 300 && nearestFoe > 50) || goalD < 200) {
      shootBall(m, p);
      return;
    }
    // Dribble toward goal, veering away from the nearest presser.
    const foe = nearestFoePlayer(m, p);
    let ax = theirGoal - p.x, ay = (PITCH.y + PITCH.h / 2) - p.y;
    if (foe && nearestFoe < 70) {
      ax += (p.x - foe.x) * 0.9;
      ay += (p.y - foe.y) * 0.9;
    }
    const len = Math.hypot(ax, ay) || 1;
    movePlayer(m, p, p.x + (ax / len) * 120, p.y + (ay / len) * 120, dt, goalD < 420);
    // Pass when pressed hard or a teammate is clearly freer.
    if (nearestFoe < 55 && m.rng() < 0.8) {
      const mate = bestPassTarget(m, p, ax / len, ay / len);
      if (mate) passBall(m, p, mate, 0.3);
    }
    return;
  }

  if (teamHasBall) {
    // Support: run into space ahead of the ball, on your formation lane.
    const anchor = formationAnchor(m, p);
    const attackDir = p.team === 0 ? 1 : -1;
    const tx = clamp(anchor.x + attackDir * 90, PITCH.x + 16, PITCH.x + PITCH.w - 16);
    const ty = clamp(anchor.y + (b.y - anchor.y) * 0.25, PITCH.y + 16, PITCH.y + PITCH.h - 16);
    movePlayer(m, p, tx, ty, dt, false);
    return;
  }

  // Defending: the two nearest outfielders press the carrier; the rest hold goalside.
  const carrier = b.owner;
  const myIdx = m.players.indexOf(p);
  let pressRank = 0;
  for (let i = 0; i < 5; i++) {
    const mate = m.players[p.team * 5 + i];
    if (mate.role === 'GK') continue;
    if (dist(mate.x, mate.y, b.x, b.y) < dist(p.x, p.y, b.x, b.y)) pressRank++;
  }
  if (carrier && pressRank < 2) {
    movePlayer(m, p, carrier.x, carrier.y, dt, dist(p.x, p.y, b.x, b.y) < 260);
    return;
  }
  if (!carrier) {
    // Loose ball: nearest outfielder chases it.
    if (pressRank === 0) { movePlayer(m, p, b.x, b.y, dt, true); return; }
  }
  // Hold shape between the ball and our own goal.
  const anchor = formationAnchor(m, p);
  const gx = myGoal;
  const tx = anchor.x * 0.55 + gx * 0.18 + b.x * 0.27;
  const ty = anchor.y * 0.6 + b.y * 0.4;
  movePlayer(m, p, clamp(tx, PITCH.x + 12, PITCH.x + PITCH.w - 12), clamp(ty, PITCH.y + 12, PITCH.y + PITCH.h - 12), dt, false);
  void myIdx;
}

function nearestFoeDist(m, p) {
  let best = Infinity;
  for (let i = 0; i < 10; i++) {
    const o = m.players[i];
    if (o.team === p.team) continue;
    const d = dist(o.x, o.y, p.x, p.y);
    if (d < best) best = d;
  }
  return best;
}

function nearestFoePlayer(m, p) {
  let best = null, bestD = Infinity;
  for (let i = 0; i < 10; i++) {
    const o = m.players[i];
    if (o.team === p.team) continue;
    const d = dist(o.x, o.y, p.x, p.y);
    if (d < bestD) { bestD = d; best = o; }
  }
  return best;
}

export { kickBall };
