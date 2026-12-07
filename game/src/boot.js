// Harbor Lights — boot: game loop, kickoff, goals, full time, rain, screenshots.
import { FIELD, NAVY, GOLD, MATCH_LEN, FEEL, VIEW_W, VIEW_H, shotParam } from './config.js';
import { Controls } from './controls.js';
import { freshBall, rollBall, strike, feed, gap } from './ball.js';
import { spawnSquad, closest, drift, keepInside, runBrain, slideTackle, pokeAway, pickReceiver } from './squad.js';
import { NightSounds } from './sfx.js';
import { paintStands, paintRain, paintField, paintPlayer, paintBall, paintCharge, paintScoreboard, paintSplash, paintTitle, paintEnding } from './pitch.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const controls = new Controls(canvas);
const sfx = new NightSounds();

function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', fit);
fit();

const s = {
  stage: 'title', // title | play | goal | done
  clock: MATCH_LEN,
  goals: { navy: 0, gold: 0 },
  goalClock: 0,
  scorer: null,
  buzz: 0,
  t: 0,
  sparks: [],
  rain: Array.from({ length: 90 }, () => ({ x: Math.random() * 960, y: Math.random() * 640, v: 5 + Math.random() * 4 })),
};

let navy = spawnSquad(NAVY);
let gold = spawnSquad(GOLD);
let ball = freshBall();
let hero = navy[2];

function setKickoff(kickTeam) {
  navy = spawnSquad(NAVY);
  gold = spawnSquad(GOLD);
  ball = freshBall();
  ball.x = FIELD.x + FIELD.w / 2;
  ball.y = FIELD.y + FIELD.h / 2;
  const fw = kickTeam === 'gold' ? gold[3] : navy[3];
  const mf = kickTeam === 'gold' ? gold[2] : navy[2];
  ball.touch = fw;
  hero = mf;
  if (kickTeam === 'gold') {
    gold[3].x = ball.x + 24; gold[3].y = ball.y;
    gold[2].x = ball.x - 40; gold[2].y = ball.y + 30;
  } else {
    navy[3].x = ball.x - 24; navy[3].y = ball.y;
    navy[2].x = ball.x + 40; navy[2].y = ball.y - 30;
  }
}

function begin() {
  s.stage = 'play';
  s.clock = MATCH_LEN;
  s.goals = { navy: 0, gold: 0 };
  s.buzz = 0;
  s.sparks = [];
  setKickoff('navy');
  controls.spaceReleased = false;
  controls.spaceCharge = 0;
  sfx.wake();
  sfx.peep(false);
  say();
}

function say() {
  statusEl.textContent = `${NAVY.name} ${s.goals.navy}, ${GOLD.name} ${s.goals.gold}, ${Math.ceil(s.clock)} seconds left.`;
}

function celebrate(team) {
  if (team === 'navy') s.goals.navy += 1;
  else s.goals.gold += 1;
  s.stage = 'goal';
  s.goalClock = FEEL.celebrate;
  s.scorer = team;
  s.buzz = 1;
  s.sparks = Array.from({ length: 90 }, () => ({
    x: 120 + Math.random() * 720, y: 90 + Math.random() * 120,
    vx: (Math.random() - 0.5) * 2.4, vy: 1 + Math.random() * 2.2,
    color: ['#ffd166', '#e8a91c', '#2743c7', '#eafcff'][Math.floor(Math.random() * 4)],
    size: 4 + Math.random() * 5,
  }));
  sfx.roar();
  sfx.peep(false);
  say();
}

function finish() {
  s.stage = 'done';
  sfx.peep(true);
  say();
}

function untangle(all) {
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 34) {
        const push = (34 - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        keepInside(a);
        keepInside(b);
      }
    }
  }
}

function driveHero(dt) {
  const mv = controls.direction();
  const dash = controls.running && hero.energy > 5 && (mv.x !== 0 || mv.y !== 0);
  const speed = dash ? FEEL.sprint : FEEL.walk;
  hero.energy = Math.max(0, Math.min(100, hero.energy + (dash ? -FEEL.drain : FEEL.recover)));
  if (mv.x !== 0 || mv.y !== 0) {
    hero.x += mv.x * speed * dt;
    hero.y += mv.y * speed * dt;
    hero.face = mv.x !== 0 ? Math.sign(mv.x) : hero.face;
  }
  keepInside(hero);
  const bd = gap(hero.x, hero.y, ball.x, ball.y);
  const bs = Math.hypot(ball.vx, ball.vy);
  if (bd < FEEL.trapR && bs < 7) {
    ball.x = hero.x + hero.face * 20;
    ball.y = hero.y + 2;
    ball.vx = 0;
    ball.vy = 0;
    ball.touch = hero;
    hero.withBall = true;
  } else {
    hero.withBall = false;
  }
  if (!hero.withBall) return;
  const charge = controls.takeShot();
  if (charge >= 0) {
    // Curl bends toward the mouse's vertical offset from the shot line.
    const goalX = FIELD.x + FIELD.w;
    const cy = FIELD.y + FIELD.h / 2;
    const aimY = controls.pointer.y;
    const angle = Math.atan2(aimY - hero.y, goalX - hero.x);
    const power = FEEL.shotMin + (FEEL.shotMax - FEEL.shotMin) * charge;
    const curl = (aimY - cy) * 0.0016 * charge;
    strike(ball, hero, angle, power, 1.6 + charge * 1.6, curl);
    sfx.thud();
    hero.withBall = false;
    return;
  }
  if (controls.passKey) {
    const mate = pickReceiver(hero, navy, controls.pointer.x, controls.pointer.y);
    if (mate) { feed(ball, hero, mate); sfx.tap(); }
    hero.withBall = false;
    return;
  }
  if (controls.click) {
    feed(ball, hero, { x: controls.pointer.x, y: controls.pointer.y });
    sfx.tap();
    hero.withBall = false;
    return;
  }
  if (controls.slideKey) {
    if (slideTackle(hero, ball)) sfx.tap();
  }
}

function chooseHero() {
  const field = navy.filter((p) => p.job !== 'GK');
  const { who } = closest(field, ball);
  if (who) hero = who;
}

function advance(dt) {
  s.t += dt / 60;
  if (s.buzz > 0) s.buzz = Math.max(0, s.buzz - 0.004 * dt);
  for (const r of s.rain) {
    r.y += r.v * dt;
    r.x -= 1.2 * dt;
    if (r.y > 640) { r.y = -12; r.x = Math.random() * 960 + 40; }
  }
  for (const c of s.sparks) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.y > 620) c.y = 80;
  }
  if (s.stage === 'title') {
    if (controls.beginKey || controls.click) begin();
    return;
  }
  if (s.stage === 'done') {
    if (controls.restartKey) begin();
    return;
  }
  if (s.stage === 'goal') {
    s.goalClock -= dt / 60;
    rollBall(ball, dt);
    if (s.goalClock <= 0) {
      s.stage = 'play';
      setKickoff(s.scorer === 'navy' ? 'gold' : 'navy');
    }
    return;
  }
  s.clock -= dt / 60;
  if (s.clock <= 0) { s.clock = 0; finish(); return; }
  controls.tick(dt);
  chooseHero();
  driveHero(dt);
  for (const p of navy) if (p !== hero) runBrain(p, ball, navy, gold, dt);
  for (const p of gold) runBrain(p, ball, gold, navy, dt);
  untangle([...navy, ...gold]);
  for (const p of [...navy, ...gold]) {
    if (p !== hero && Math.hypot(ball.vx, ball.vy) < 6) pokeAway(p, ball);
  }
  const scored = rollBall(ball, dt);
  if (scored) celebrate(scored);
}

function paint() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  paintStands(ctx, s.t, s.buzz);
  paintField(ctx);
  for (const c of s.sparks) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x, c.y, c.size, c.size * 0.6);
  }
  for (const p of [...gold, ...navy]) paintPlayer(ctx, p, p === hero && s.stage === 'play', s.t);
  paintBall(ctx, ball);
  paintCharge(ctx, hero, controls.spaceHeld && hero.withBall ? controls.spaceCharge : 0);
  paintRain(ctx, s.rain, s.t);
  paintScoreboard(ctx, s);
  if (s.stage === 'title') paintTitle(ctx);
  if (s.stage === 'goal') {
    const name = s.scorer === 'navy' ? NAVY.name : GOLD.name;
    paintSplash(ctx, 'GOAL!', `${name} scores — ${s.goals.navy} : ${s.goals.gold}`, '#ffd166');
  }
  if (s.stage === 'done') paintEnding(ctx, s);
}

function applyShot() {
  const shot = shotParam();
  if (shot === 'start') { s.stage = 'title'; return; }
  if (shot === 'play') {
    begin();
    s.clock = 67;
    s.goals = { navy: 1, gold: 0 };
    ball.x = 560; ball.y = 300; ball.vx = 3; ball.vy = 1;
    navy[0].x = 70; navy[0].y = 340;
    navy[1].x = 300; navy[1].y = 210;
    navy[2].x = 440; navy[2].y = 360;
    navy[3].x = 620; navy[3].y = 330;
    gold[0].x = 890; gold[0].y = 340;
    gold[1].x = 700; gold[1].y = 220;
    gold[2].x = 480; gold[2].y = 250;
    gold[3].x = 380; gold[3].y = 380;
    return;
  }
  if (shot === 'goal') {
    begin();
    s.goals = { navy: 2, gold: 0 };
    s.stage = 'goal';
    s.goalClock = 99;
    s.scorer = 'navy';
    s.buzz = 1;
    ball.x = FIELD.x + FIELD.w - 8; ball.y = FIELD.y + FIELD.h / 2;
    navy[3].x = 700; navy[3].y = 300;
    gold[0].x = FIELD.x + 60; gold[0].y = FIELD.y + FIELD.h / 2;
    s.sparks = Array.from({ length: 90 }, () => ({
      x: 120 + Math.random() * 720, y: 90 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 2.4, vy: 1 + Math.random() * 2.2,
      color: ['#ffd166', '#e8a91c', '#2743c7', '#eafcff'][Math.floor(Math.random() * 4)],
      size: 4 + Math.random() * 5,
    }));
    return;
  }
  if (shot === 'end') {
    begin();
    s.clock = 0;
    s.goals = { navy: 2, gold: 1 };
    s.stage = 'done';
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 16.667, 3);
  last = now;
  advance(dt);
  paint();
  controls.flush();
  requestAnimationFrame(loop);
}

applyShot();
window.__soccer = { s, get navy() { return navy; }, get gold() { return gold; }, get ball() { return ball; } };
requestAnimationFrame(loop);
