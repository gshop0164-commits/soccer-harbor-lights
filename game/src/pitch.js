// Harbor Lights — rendering: night sky, floodlights, rain, wet pitch, HUD.
import { FIELD, NAVY, GOLD, FEEL, VIEW_W, VIEW_H } from './config.js';

function clockText(s) {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
}

export function paintStands(ctx, t, buzz) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.y);
  sky.addColorStop(0, '#04060f');
  sky.addColorStop(0.6, '#0d1b3d');
  sky.addColorStop(1, '#2743c7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, FIELD.y);
  ctx.fillStyle = '#050914';
  ctx.fillRect(0, FIELD.y + FIELD.h, VIEW_W, VIEW_H - (FIELD.y + FIELD.h));
  // Floodlight towers.
  for (const fx of [70, 890]) {
    ctx.fillStyle = '#1b2b52';
    ctx.fillRect(fx - 3, 6, 6, 52);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(fx - 16, 0, 32, 10);
    const beam = ctx.createLinearGradient(fx, 10, fx, FIELD.y + 120);
    beam.addColorStop(0, 'rgba(255,233,168,0.20)');
    beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(fx - 16, 10);
    ctx.lineTo(fx + 16, 10);
    ctx.lineTo(fx + 150, FIELD.y + 120);
    ctx.lineTo(fx - 150, FIELD.y + 120);
    ctx.closePath();
    ctx.fill();
  }
  const jump = buzz > 0 ? Math.sin(t * 0.35) * 3 * buzz : 0;
  for (let i = 0; i < 200; i++) {
    const top = i < 120;
    const x = 10 + ((i * 53) % 940);
    const y = top ? 12 + ((i * 29) % 46) : FIELD.y + FIELD.h + 6 + ((i * 17) % 22);
    ctx.fillStyle = ['#ffd166', '#e8a91c', '#eafcff', '#2743c7', '#f4f1de'][i % 5];
    ctx.fillRect(x, y + (top && buzz > 0 ? jump * ((i % 3) - 1) : 0), 5, 5);
  }
}

export function paintRain(ctx, drops, t) {
  ctx.strokeStyle = 'rgba(190,220,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const d of drops) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 3, d.y + 11);
  }
  ctx.stroke();
}

export function paintField(ctx) {
  const { x, y, w, h, netDepth, mouthHalf } = FIELD;
  const cy = y + h / 2;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1f7a37' : '#1a6b30';
    ctx.fillRect(x + (i * w) / 12, y, w / 12 + 1, h);
  }
  // Wet sheen.
  ctx.fillStyle = 'rgba(120,180,255,0.06)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + w / 2, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const dir of [1, -1]) {
    ctx.strokeRect(dir === 1 ? x : x + w - 132, cy - 118, 132, 236);
    ctx.strokeRect(dir === 1 ? x : x + w - 52, cy - 62, 52, 124);
    ctx.beginPath();
    ctx.arc(dir === 1 ? x + 132 : x + w - 132, cy, 62, dir === 1 ? -Math.PI / 3 : Math.PI - Math.PI / 3, dir === 1 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(dir === 1 ? x + 92 : x + w - 92, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? x - netDepth : x + w;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(gx, cy - mouthHalf, netDepth, mouthHalf * 2);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, cy - mouthHalf, netDepth, mouthHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (netDepth * i) / 4, cy - mouthHalf);
      ctx.lineTo(gx + (netDepth * i) / 4, cy + mouthHalf);
      ctx.stroke();
    }
  }
}

export function paintPlayer(ctx, p, active, t) {
  const r = FEEL.radius;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + r * 0.75, r * 0.9, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p.sliding > 0) {
    // Sliding player stretches low along the ground.
    ctx.fillStyle = p.club.kit;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r + 6, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = p.club.kit;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = p.club.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.face * (r + 4), p.y);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  if (active) {
    const pulse = 3 + Math.sin(t * 0.15) * 1.5;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + pulse, 0, Math.PI * 2);
    ctx.stroke();
    const bw = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - bw / 2, p.y - r - 14, bw, 6);
    ctx.fillStyle = p.energy > 30 ? '#7CFC98' : '#ff5d5d';
    ctx.fillRect(p.x - bw / 2 + 1, p.y - r - 13, (bw - 2) * (p.energy / 100), 4);
  }
}

export function paintBall(ctx, ball) {
  const lift = ball.z || 0;
  const sh = Math.max(0.4, 1 - lift / 90);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 9 * sh, 4 * sh, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift;
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.arc(ball.x, by, FEEL.ballR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x, by, 3.2, 0, Math.PI * 2);
  ctx.fill();
  const a = ball.spin;
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3;
    ctx.fillRect(ball.x + Math.cos(ang) * 6 - 1.5, by + Math.sin(ang) * 6 - 1.5, 3, 3);
  }
}

export function paintCharge(ctx, p, charge) {
  if (charge <= 0.02) return;
  const w = 44;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(p.x - w / 2, p.y - FEEL.radius - 26, w, 8);
  ctx.fillStyle = charge > 0.66 ? '#ff5d5d' : charge > 0.33 ? '#ffd166' : '#7CFC98';
  ctx.fillRect(p.x - w / 2 + 1, p.y - FEEL.radius - 25, (w - 2) * charge, 6);
}

export function paintScoreboard(ctx, s) {
  ctx.fillStyle = 'rgba(5,9,20,0.92)';
  ctx.fillRect(0, 56, VIEW_W, 20);
  ctx.fillStyle = '#101828';
  pill(ctx, 250, 6, 460, 44, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  pill(ctx, 250, 6, 460, 44, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = NAVY.kit;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(NAVY.short, 300, 29);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${s.goals.navy}  —  ${s.goals.gold}`, 480, 29);
  ctx.fillStyle = GOLD.kit;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(GOLD.short, 660, 29);
  ctx.fillStyle = '#eafcff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Clock ${clockText(s.clock)}`, 24, 30);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eafcff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Hold Space to charge a curling shot · X pass · C slide · Shift sprint', 480, 624);
  if (s.stage === 'goal') {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('GOAL!', 480, 66);
  }
}

export function paintSplash(ctx, big, small, color) {
  ctx.fillStyle = 'rgba(4,6,15,0.55)';
  ctx.fillRect(0, 250, VIEW_W, 130);
  ctx.fillStyle = color || '#ffd166';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(big, 480, 300);
  if (small) {
    ctx.fillStyle = '#fff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(small, 480, 348);
  }
}

export function paintTitle(ctx) {
  ctx.fillStyle = 'rgba(4,6,15,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('HARBOR LIGHTS', 480, 220);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Harbor Lights vs Golden Gulls — 4v4 under the floodlights, in the rain', 480, 268);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#eafcff';
  ctx.fillText('WASD / arrows — move    Hold Space, release — curling shot (aim with mouse)', 480, 320);
  ctx.fillText('X — pass    Click — pass toward the mouse    C — sliding tackle', 480, 348);
  ctx.fillText('Shift — sprint (drains energy)    R — restart', 480, 376);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press Enter or click to kick off', 480, 440);
}

export function paintEnding(ctx, s) {
  ctx.fillStyle = 'rgba(4,6,15,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const win = s.goals.navy > s.goals.gold ? NAVY.name : s.goals.gold > s.goals.navy ? GOLD.name : 'Nobody — it is a draw';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('FULL TIME', 480, 220);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`${NAVY.short} ${s.goals.navy} — ${s.goals.gold} ${GOLD.short}`, 480, 290);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`${win} takes the night.`, 480, 340);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to play again', 480, 400);
}

export function pill(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
