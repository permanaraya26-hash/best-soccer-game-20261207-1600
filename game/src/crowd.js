// crowd.js — the stands and the celebration: dots that jump when the crowd roars,
// and confetti that rains when the ball crosses the line.
import { PITCH, CANVAS_W, CANVAS_H } from './config.js';
import { mulberry32, clamp } from './random.js';

export function makeCrowd(seed, ground) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const dots = [];
  const count = Math.floor(340 * ground.crowd);
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 'top' : 'bottom';
    const x = 20 + rng() * (CANVAS_W - 40);
    const y = side === 'top' ? 70 + rng() * 20 : PITCH.y + PITCH.h + 8 + rng() * 22;
    const palette = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#e2e8f0', '#fb923c'];
    dots.push({ x, y, c: palette[Math.floor(rng() * palette.length)], ph: rng() * Math.PI * 2, sp: 2 + rng() * 3 });
  }
  return { dots, confetti: [], wave: 0 };
}

export function burstConfetti(crowd, x, y, n) {
  for (let i = 0; i < n; i++) {
    crowd.confetti.push({
      x, y, vx: (Math.random() - 0.5) * 320, vy: -120 - Math.random() * 260,
      c: ['#ff7a1a', '#ffd23f', '#0e7490', '#f472b6', '#34d399'][i % 5],
      s: 4 + Math.random() * 5, rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 8, life: 1,
    });
  }
}

export function stepCrowd(crowd, dt, excite) {
  crowd.wave += dt * (1 + excite * 3);
  for (const c of crowd.confetti) {
    c.vy += 300 * dt;
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.life -= dt * 0.45;
  }
  crowd.confetti = crowd.confetti.filter((c) => c.life > 0 && c.y < CANVAS_H + 20);
}

export function drawCrowd(ctx, crowd, excite, t) {
  for (const d of crowd.dots) {
    const jump = Math.max(0, Math.sin(crowd.wave * d.sp + d.ph)) * 7 * excite;
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.globalAlpha = clamp(c.life, 0, 1);
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.c;
    ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
    ctx.restore();
  }
  void t;
}
