// render.js — everything the eye sees: the pitch, the players, the ball, the crowd,
// the scoreboard and every screen. No game logic lives here.
import { PITCH, GOAL_HALF, GOAL_DEPTH, CANVAS_W, CANVAS_H, HUD_H, CLUBS, GROUNDS, CUP_ROUNDS, FEATS, FORMATIONS, FORMATION_IDS } from './config.js';
import { clockText, matchMinute } from './world.js';
import { drawCrowd } from './crowd.js';
import { clamp } from './random.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPitch(ctx, ground) {
  const p = PITCH;
  ctx.fillStyle = ground.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Stands: dark bands top and bottom, the crowd draws its own dots.
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, HUD_H, CANVAS_W, p.y - HUD_H);
  ctx.fillRect(0, p.y + p.h, CANVAS_W, CANVAS_H - (p.y + p.h));
  // Mown stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3c';
    ctx.fillRect(p.x + (i * p.w) / stripes, p.y, p.w / stripes + 1, p.h);
  }
  // Markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(p.x, p.y, p.w, p.h);
  ctx.beginPath();
  ctx.moveTo(p.x + p.w / 2, p.y);
  ctx.lineTo(p.x + p.w / 2, p.y + p.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 4, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? p.x : p.x + p.w;
    const dir = side === 0 ? 1 : -1;
    // Penalty box and six-yard box.
    ctx.strokeRect(Math.min(gx, gx + dir * 168), p.y + p.h / 2 - 190, 168, 380);
    ctx.strokeRect(Math.min(gx, gx + dir * 68), p.y + p.h / 2 - 108, 68, 216);
    // Penalty spot and arc.
    const sx = gx + dir * 118;
    ctx.beginPath(); ctx.arc(sx, p.y + p.h / 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, p.y + p.h / 2, 92, side === 0 ? -Math.PI / 3 : Math.PI * 2 / 3, side === 0 ? Math.PI / 3 : Math.PI * 4 / 3);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [p.y, p.y + p.h]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 16, side === 0 ? (cy === p.y ? 0 : -Math.PI / 2) : (cy === p.y ? Math.PI / 2 : Math.PI), side === 0 ? (cy === p.y ? Math.PI / 2 : Math.PI) : (cy === p.y ? Math.PI : Math.PI * 3 / 2));
      ctx.stroke();
    }
  }
}

export function drawGoals(ctx) {
  const p = PITCH;
  const cy = p.y + p.h / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? p.x : p.x + p.w;
    const dir = side === 0 ? -1 : 1;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL_DEPTH), cy - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = cy - GOAL_HALF + (i * GOAL_HALF * 2) / 4;
      ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + dir * GOAL_DEPTH, y); ctx.stroke();
    }
    for (let i = 0; i <= 3; i++) {
      const x = gx + dir * (i * GOAL_DEPTH) / 3;
      ctx.beginPath(); ctx.moveTo(x, cy - GOAL_HALF); ctx.lineTo(x, cy + GOAL_HALF); ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL_HALF); ctx.lineTo(gx, cy + GOAL_HALF);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(gx, cy - GOAL_HALF, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx, cy + GOAL_HALF, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlayer(ctx, m, p, isControlled, t) {
  const club = p.team === 0 ? m.homeClub : m.awayClub;
  const kit = p.team === 0 ? club.home : club.home;
  const trim = club.away;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x + 2, p.y + 10, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Controlled ring + marker.
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, 19, 0, Math.PI * 2); ctx.stroke();
    const bob = Math.sin(t * 5) * 2;
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(p.x - 7, p.y - 26 + bob);
    ctx.lineTo(p.x + 7, p.y - 26 + bob);
    ctx.lineTo(p.x, p.y - 17 + bob);
    ctx.closePath(); ctx.fill();
  }
  // Body: kit circle, trim ring, number.
  ctx.fillStyle = kit;
  ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
  // Sprint puff when tired legs are working.
  if (p.sprinting) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03 + 8);
    ctx.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06 + 12);
    ctx.stroke();
  }
  ctx.fillStyle = p.team === 0 && club.home === '#ffd23f' ? '#111827' : '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Stamina tick under the controlled player.
  if (isControlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(p.x - 16, p.y + 20, 32, 5);
    ctx.fillStyle = p.stamina > 35 ? '#4ade80' : '#f87171';
    ctx.fillRect(p.x - 15, p.y + 21, 30 * clamp(p.stamina / 100, 0, 1), 3);
  }
}

export function drawBall(ctx, m) {
  const b = m.ball;
  // Shadow shrinks as the ball rises; the ball grows, so a shot reads as rising.
  const h = b.z;
  const shadowScale = clamp(1 - h / 220, 0.35, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(b.x + 2, b.y + 8, 9 * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
  const by = b.y - h * 0.55;
  const r = 8 + h * 0.02;
  // Motion trail when the ball is travelling.
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 240) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.03, by - b.vy * 0.03);
    ctx.lineTo(b.x, by);
    ctx.stroke();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath(); ctx.arc(b.x, by, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x - r * 0.55, by - r * 0.4, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + r * 0.55, by + r * 0.35, 1.6, 0, Math.PI * 2); ctx.fill();
}

export function drawHUD(ctx, m, session) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CANVAS_W, HUD_H);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, HUD_H - 2, CANVAS_W, 2);
  ctx.textBaseline = 'middle';
  // Home side.
  ctx.textAlign = 'left';
  ctx.fillStyle = m.homeClub.home;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(m.homeClub.short, 20, 26);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(m.homeClub.name, 20, 50);
  // Away side.
  ctx.textAlign = 'right';
  ctx.fillStyle = m.awayClub.home;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(m.awayClub.short, CANVAS_W - 20, 26);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(m.awayClub.name, CANVAS_W - 20, 50);
  // Score + clock, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${m.score[0]}  –  ${m.score[1]}`, CANVAS_W / 2, 28);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 16px system-ui, sans-serif';
  const halfLabel = m.phase === 'fulltime' ? 'FULL-TIME' : m.half === 1 ? '1ST HALF' : '2ND HALF';
  ctx.fillText(`${clockText(m)}  ·  ${halfLabel}`, CANVAS_W / 2, 53);
  // Round + Flow meter, left of centre.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`${CUP_ROUNDS[session.round]} · ${m.ground.name}`, 330, 26);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('FLOW', 330, 50);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < m.flow ? '#fbbf24' : '#334155';
    rr(ctx, 378 + i * 18, 43, 14, 12, 3);
    ctx.fill();
  }
}

export function drawGoalBanner(ctx, m, t) {
  const pop = Math.min(1, m.phaseT * 4);
  ctx.save();
  ctx.globalAlpha = clamp(pop, 0, 1);
  ctx.translate(CANVAS_W / 2, 300);
  ctx.scale(0.8 + 0.2 * pop, 0.8 + 0.2 * pop);
  ctx.fillStyle = 'rgba(15,23,42,0.85)';
  rr(ctx, -260, -58, 520, 116, 18);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  rr(ctx, -260, -58, 520, 116, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, -14);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  const club = m.goalTeam === 0 ? m.homeClub : m.awayClub;
  ctx.fillText(`${club.name} · #${m.goalScorer ? m.goalScorer.num : '?'} · ${m.score[0]}-${m.score[1]}`, 0, 32);
  ctx.restore();
  void t;
}

export function drawWorld(ctx, m, session, crowd, t) {
  drawPitch(ctx, m.ground);
  drawCrowd(ctx, crowd, m.crowdExcite, t);
  drawGoals(ctx);
  // Players sorted by y so nearer ones draw on top.
  const order = [...m.players].sort((a, b) => a.y - b.y);
  for (const p of order) {
    const idx = m.players.indexOf(p);
    drawPlayer(ctx, m, p, idx === m.controlled && session.screen === 'match', t);
  }
  drawBall(ctx, m);
  drawHUD(ctx, m, session);
  if (m.phase === 'goal') drawGoalBanner(ctx, m, t);
  if (m.phase === 'halftime') {
    ctx.fillStyle = 'rgba(2,6,23,0.55)';
    ctx.fillRect(0, HUD_H, CANVAS_W, CANVAS_H - HUD_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('HALF-TIME', CANVAS_W / 2, 330);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(`${m.homeClub.name} ${m.score[0]} – ${m.score[1]} ${m.awayClub.name}`, CANVAS_W / 2, 385);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Second half kicks off shortly…', CANVAS_W / 2, 425);
  }
}

export function drawMenu(ctx, session, t) {
  const sky = GROUNDS[session.groundIdx].sky;
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Lantern glow rows.
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 140;
    const sway = Math.sin(t * 0.8 + i) * 6;
    ctx.strokeStyle = 'rgba(251,191,36,0.5)';
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + sway, 74); ctx.stroke();
    const g = ctx.createRadialGradient(x + sway, 88, 4, x + sway, 88, 46);
    g.addColorStop(0, 'rgba(255,178,44,0.9)');
    g.addColorStop(1, 'rgba(255,178,44,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x + sway, 88, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    rr(ctx, x + sway - 12, 78, 24, 26, 6);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('LANTERN CUP', CANVAS_W / 2, 210);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('Festival football under the lanterns — pass, press and shoot', CANVAS_W / 2, 252);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('8 clubs · 4 festival grounds · 3 cup rounds · 20 feats · one Flow meter to rule the night', CANVAS_W / 2, 286);
  // Club picker.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('PICK YOUR CLUB  (← → or click)', 90, 340);
  CLUBS.forEach((c, i) => {
    const x = 90 + (i % 4) * 280;
    const y = 360 + Math.floor(i / 4) * 74;
    const sel = i === session.clubIdx;
    ctx.fillStyle = sel ? c.home : '#1e293b';
    rr(ctx, x, y, 262, 58, 10);
    ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; rr(ctx, x, y, 262, 58, 10); ctx.stroke(); }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(c.name, x + 14, y + 24);
    ctx.fillStyle = sel ? '#fff' : '#94a3b8';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`${c.town} · ${c.short}`, x + 14, y + 45);
  });
  // Ground + formation.
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('GROUND  (↑ ↓)', 90, 540);
  ctx.fillStyle = '#fff';
  ctx.font = '18px system-ui, sans-serif';
  const g = GROUNDS[session.groundIdx];
  ctx.fillText(`${g.name} — ${g.note}`, 90, 566);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('SHAPE  (1 / 2 / 3)', 640, 540);
  ctx.fillStyle = '#fff';
  ctx.font = '18px system-ui, sans-serif';
  const f = FORMATIONS[FORMATION_IDS[session.formationIdx]];
  ctx.fillText(`${f.name} — ${f.blurb}`, 640, 566);
  // Controls + start.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('WASD / arrows move · SHIFT sprint · SPACE pass · K shoot · mouse click passes to the cursor', CANVAS_W / 2, 620);
  ctx.fillText('Chain passes to build Flow — Flow 5 makes your shots fly. First to the final whistle wins the round.', CANVAS_W / 2, 646);
  const pulse = 0.75 + Math.sin(t * 3) * 0.25;
  ctx.fillStyle = `rgba(255,210,63,${pulse})`;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK START TO KICK OFF', CANVAS_W / 2, 700);
  ctx.fillStyle = '#64748b';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('An original game for the make.fun best soccer game bounty · GitHub permanaraya26-hash · @swift-coyote-45', CANVAS_W / 2, 742);
}

export function drawFullTime(ctx, m, session) {
  ctx.fillStyle = 'rgba(2,6,23,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  const won = m.winner === 0;
  const drawn = m.winner === -1;
  ctx.fillStyle = won ? '#ffd23f' : drawn ? '#e2e8f0' : '#f87171';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText(won ? 'YOU WIN THE ROUND' : drawn ? 'A DRAW UNDER THE LANTERNS' : 'ROUND LOST', CANVAS_W / 2, 150);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`${m.homeClub.name} ${m.score[0]} – ${m.score[1]} ${m.awayClub.name}`, CANVAS_W / 2, 220);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`${CUP_ROUNDS[session.round]} · ${m.ground.name} · Full-time 90:00`, CANVAS_W / 2, 258);
  // Scorers feed.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('MATCH EVENTS', 180, 310);
  ctx.font = '15px system-ui, sans-serif';
  const evs = m.events.slice(-6);
  evs.forEach((e, i) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`${String(e.t).padStart(2, '0')}'  ${e.text}`, 180, 338 + i * 26);
  });
  // Feats earned.
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('FEATS EARNED TONIGHT', 700, 310);
  const earned = m.featsEarned.map((id) => FEATS.find((f) => f.id === id)).filter(Boolean);
  if (earned.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('No feats this time — chain five passes for Flow Master.', 700, 338);
  } else {
    earned.slice(0, 6).forEach((f, i) => {
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(`★ ${f.name}`, 700, 338 + i * 52);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(f.desc, 700, 358 + i * 52);
    });
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 20px system-ui, sans-serif';
  if (won && session.round < 2) ctx.fillText('Press R for the next round — the cup goes on', CANVAS_W / 2, 640);
  else if (won) ctx.fillText('CHAMPIONS! Press R to lift the cup again', CANVAS_W / 2, 640);
  else ctx.fillText('Press R to replay the round · M for the menu', CANVAS_W / 2, 640);
  ctx.fillStyle = '#64748b';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`Feats banked this session: ${session.featsBanked.length} of ${FEATS.length}`, CANVAS_W / 2, 676);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(2,6,23,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.fillText('PAUSED', CANVAS_W / 2, 380);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Press P to resume', CANVAS_W / 2, 425);
}
