// Harbor Lights — squads: lineups, marking, chase, sliding tackles, passing lanes.
import { SHAPE, FIELD, FEEL } from './config.js';
import { gap } from './ball.js';

export function spawnPlayer(club, slot, i) {
  const s = SHAPE[i];
  const px = club.attacks === 1 ? FIELD.x + s.fx * FIELD.w : FIELD.x + FIELD.w - s.fx * FIELD.w;
  const py = FIELD.y + s.fy * FIELD.h;
  return {
    club, slot, i, job: s.job, num: i + 1,
    x: px, y: py, baseX: px, baseY: py,
    pace: s.pace, energy: 100, face: club.attacks,
    sliding: 0, slideCd: 0, withBall: false,
  };
}

export function spawnSquad(club) {
  return SHAPE.map((s, i) => spawnPlayer(club, s.job, i));
}

export function closest(players, ball) {
  let best = null;
  let bd = Infinity;
  for (const p of players) {
    const d = gap(p.x, p.y, ball.x, ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  return { who: best, howFar: bd };
}

export function drift(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const s = Math.min(speed, d / Math.max(dt, 0.001));
  p.x += (dx / d) * s * dt;
  p.y += (dy / d) * s * dt;
  if (Math.abs(dx) > 0.5) p.face = Math.sign(dx);
}

export function keepInside(p) {
  p.x = Math.max(FIELD.x + FEEL.radius, Math.min(FIELD.x + FIELD.w - FEEL.radius, p.x));
  p.y = Math.max(FIELD.y + FEEL.radius, Math.min(FIELD.y + FIELD.h - FEEL.radius, p.y));
}

export function runBrain(p, ball, mine, theirs, dt) {
  p.slideCd = Math.max(0, p.slideCd - dt / 60);
  if (p.sliding > 0) {
    p.sliding -= dt / 60;
    drift(p, p.x + p.face * 60, p.y, 7.5, dt);
    keepInside(p);
    return;
  }
  const { who: hunter, howFar } = closest(mine, ball);
  const ballFast = Math.hypot(ball.vx, ball.vy);
  if (p.job === 'GK') {
    const cy = FIELD.y + FIELD.h / 2;
    if (ballFast < 3 && gap(p.x, p.y, ball.x, ball.y) < 120) drift(p, ball.x, ball.y, p.pace * 1.15, dt);
    else drift(p, p.baseX, cy + (ball.y - cy) * 0.35, p.pace, dt);
    keepInside(p);
    return;
  }
  if (hunter === p && howFar < FEEL.chaseR) {
    drift(p, ball.x, ball.y, p.pace * 1.05, dt);
  } else {
    const pull = 0.3;
    let ax = p.baseX + (ball.x - p.baseX) * pull;
    let ay = p.baseY + (ball.y - p.baseY) * pull;
    if (p.job === 'FW' && ball.touch && ball.touch.club === p.club) ax += p.club.attacks * 44;
    if (p.job === 'DF' && ball.touch && ball.touch.club !== p.club) {
      // Drop goal-side when defending.
      ax -= p.club.attacks * 26;
    }
    drift(p, ax, ay, p.pace * 0.9, dt);
  }
  keepInside(p);
}

// A sliding tackle: lunges, wins a slow ball, then needs recovery time.
export function slideTackle(p, ball) {
  if (p.slideCd > 0 || p.sliding > 0) return false;
  if (gap(p.x, p.y, ball.x, ball.y) > FEEL.slideR) return false;
  p.sliding = 0.35;
  p.slideCd = FEEL.slideCooldown;
  if (Math.hypot(ball.vx, ball.vy) < 7) {
    const a = Math.atan2(ball.y - p.y, ball.x - p.x);
    ball.vx = Math.cos(a) * 6;
    ball.vy = Math.sin(a) * 6;
    ball.touch = p;
    return true;
  }
  return false;
}

export function pokeAway(p, ball) {
  if (gap(p.x, p.y, ball.x, ball.y) > FEEL.stealR) return false;
  if (Math.hypot(ball.vx, ball.vy) > 6) return false;
  const a = Math.atan2(ball.y - p.y, ball.x - p.x);
  ball.vx = Math.cos(a) * 5;
  ball.vy = Math.sin(a) * 5;
  ball.touch = p;
  return true;
}

export function pickReceiver(p, mates, aimX, aimY) {
  let best = null;
  let top = -Infinity;
  for (const m of mates) {
    if (m === p) continue;
    const dx = m.x - p.x;
    const dy = m.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const ax = aimX - p.x;
    const ay = aimY - p.y;
    const al = Math.hypot(ax, ay) || 1;
    const align = (dx * ax + dy * ay) / (d * al);
    const fwd = p.club.attacks === 1 ? dx : -dx;
    const score = align * 2 + Math.min(fwd, 200) / 200 + (m.job === 'FW' ? 0.4 : 0);
    if (score > top) { top = score; best = m; }
  }
  return best;
}
