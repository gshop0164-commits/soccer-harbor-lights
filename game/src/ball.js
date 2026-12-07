// Harbor Lights — ball: roll, drag, curl, net, and goal detection.
import { FIELD, FEEL } from './config.js';

export function freshBall() {
  return { x: 480, y: 340, vx: 0, vy: 0, z: 0, vz: 0, curl: 0, spin: 0, touch: null };
}

export function strike(ball, from, angle, power, lift, curl) {
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.vz = lift;
  ball.curl = curl;
  ball.x = from.x + Math.cos(angle) * (FEEL.radius + FEEL.ballR + 1);
  ball.y = from.y + Math.sin(angle) * (FEEL.radius + FEEL.ballR + 1);
}

export function feed(ball, from, mate) {
  const angle = Math.atan2(mate.y - from.y, mate.x - from.x);
  strike(ball, from, angle, FEEL.passSpeed, 0, 0);
}

// Returns 'navy' | 'gold' | null. `navy` means Navy scored (right goal).
export function rollBall(ball, dt) {
  // Curl bends a struck ball sideways while it flies.
  if (ball.curl !== 0 && Math.hypot(ball.vx, ball.vy) > 4) {
    const sp = Math.hypot(ball.vx, ball.vy);
    const px = -ball.vy / sp;
    const py = ball.vx / sp;
    ball.vx += px * ball.curl * dt;
    ball.vy += py * ball.curl * dt;
    ball.curl *= Math.pow(0.97, dt);
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(FEEL.drag, dt);
  ball.vy *= Math.pow(FEEL.drag, dt);
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > FEEL.topSpeed) {
    ball.vx = (ball.vx / sp) * FEEL.topSpeed;
    ball.vy = (ball.vy / sp) * FEEL.topSpeed;
  }
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 0.22 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  ball.spin += sp * 0.02 * dt;

  const { x, y, w, h, netDepth, mouthHalf } = FIELD;
  const cy = y + h / 2;
  const mouth = Math.abs(ball.y - cy) < mouthHalf - 4;
  if (ball.x - FEEL.ballR < x && mouth && ball.vx < 0 && ball.x < x - netDepth) return 'gold';
  if (ball.x + FEEL.ballR > x + w && mouth && ball.vx > 0 && ball.x > x + w + netDepth) return 'navy';
  if (ball.x < x + FEEL.ballR) {
    if (!mouth || ball.x < x - netDepth) { ball.x = x + FEEL.ballR; ball.vx = Math.abs(ball.vx) * 0.55; }
  }
  if (ball.x > x + w - FEEL.ballR) {
    if (!mouth || ball.x > x + w + netDepth) { ball.x = x + w - FEEL.ballR; ball.vx = -Math.abs(ball.vx) * 0.55; }
  }
  if (ball.y < y + FEEL.ballR) { ball.y = y + FEEL.ballR; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > y + h - FEEL.ballR) { ball.y = y + h - FEEL.ballR; ball.vy = -Math.abs(ball.vy) * 0.55; }
  if (ball.x < x - netDepth + 4 && mouth) { ball.x = x - netDepth + 4; ball.vx = Math.abs(ball.vx) * 0.2; }
  if (ball.x > x + w + netDepth - 4 && mouth) { ball.x = x + w + netDepth - 4; ball.vx = -Math.abs(ball.vx) * 0.2; }
  return null;
}

export function gap(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
