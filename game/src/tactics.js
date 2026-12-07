// tactics.js — formations, the Flow meter and feat checks. Pure decisions, no drawing.
import { PITCH, FORMATIONS } from './config.js';
import { clamp } from './random.js';

// Where a player should stand when the ball is elsewhere: their formation spot,
// pulled toward the ball when their team attacks, held when they defend.
export function formationAnchor(m, p) {
  const spots = FORMATIONS[m.formationId].spots;
  const useSpots = [spots[0], spots[1], spots[2], spots[4], spots[6]];
  const idx = m.players.indexOf(p) % 5;
  const s = useSpots[idx];
  // Ends are fixed for the whole match: home attacks right, away attacks left.
  const attackingRight = p.team === 0;
  const fx = attackingRight ? s[0] : 1 - s[0];
  const ax = PITCH.x + fx * PITCH.w;
  const ay = PITCH.y + s[1] * PITCH.h;
  const ball = m.ball;
  const hasBall = ball.owner && ball.owner.team === p.team;
  const pull = p.role === 'GK' ? 0.12 : hasBall ? 0.34 : 0.18;
  return {
    x: clamp(ax + (ball.x - ax) * pull, PITCH.x + 10, PITCH.x + PITCH.w - 10),
    y: clamp(ay + (ball.y - ay) * pull, PITCH.y + 10, PITCH.y + PITCH.h - 10),
  };
}

// Flow: consecutive completed passes by the player's team. Each pip adds shot power
// and stamina recovery, so shaping a move beats chasing the ball.
export function flowShotBonus(m) { return 1 + m.flow * 0.06; }
export function flowStaminaBonus(m) { return 1 + m.flow * 0.12; }

// Pick the best receiver for a pass in a direction: the teammate most along that
// line, preferring one moving into space ahead of the passer.
export function bestPassTarget(m, from, dirX, dirY) {
  let best = null, bestScore = -Infinity;
  for (let i = 0; i < 5; i++) {
    const mate = m.players[from.team * 5 + i];
    if (mate === from || mate.role === 'GK') continue;
    const dx = mate.x - from.x, dy = mate.y - from.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const align = (dx * dirX + dy * dirY) / d; // 1 = straight along the pass
    if (align < -0.2) continue;
    const openness = nearestOpponentDist(m, mate);
    const score = align * 2 + Math.min(openness, 220) / 220 + (d < 420 ? 0.4 : 0);
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

export function nearestOpponentDist(m, p) {
  let best = Infinity;
  for (let i = 0; i < 10; i++) {
    const o = m.players[i];
    if (o.team === p.team) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < best) best = d;
  }
  return best;
}

// Cup progression: the next round's opponent is drawn from the clubs not yet beaten.
export function nextOpponent(clubs, playedIds, rng) {
  const pool = clubs.filter((c) => !playedIds.includes(c.id));
  return pool[Math.floor(rng() * pool.length)];
}
