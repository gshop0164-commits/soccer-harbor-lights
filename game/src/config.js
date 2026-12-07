// Harbor Lights — night-match settings: field, clubs, match length, feel.
export const FIELD = { x: 24, y: 76, w: 912, h: 528, netDepth: 20, mouthHalf: 62 };
export const MATCH_LEN = 120;
export const VIEW_W = 960;
export const VIEW_H = 640;

export const NAVY = {
  name: 'Harbor Lights',
  short: 'HAR',
  kit: '#2743c7',
  kitDark: '#16277a',
  trim: '#ffd166',
  attacks: 1,
};

export const GOLD = {
  name: 'Golden Gulls',
  short: 'GUL',
  kit: '#e8a91c',
  kitDark: '#9a6d05',
  trim: '#101828',
  attacks: -1,
};

// Four-a-side shape: keeper, defender, midfielder, forward.
export const SHAPE = [
  { job: 'GK', fx: 0.05, fy: 0.5, pace: 3.2 },
  { job: 'DF', fx: 0.26, fy: 0.5, pace: 3.5 },
  { job: 'MF', fx: 0.52, fy: 0.5, pace: 3.9 },
  { job: 'FW', fx: 0.74, fy: 0.5, pace: 4.1 },
];

export const FEEL = {
  radius: 13,
  ballR: 9,
  walk: 3.6,
  sprint: 5.5,
  drain: 0.6,
  recover: 0.25,
  passSpeed: 8.5,
  shotMin: 7,
  shotMax: 14,
  chargeRate: 0.03,
  drag: 0.988,
  topSpeed: 16,
  trapR: 26,
  stealR: 20,
  chaseR: 280,
  slideR: 34,
  slideCooldown: 1.6,
  celebrate: 3,
};

export function shotParam() {
  return new URLSearchParams(location.search).get('shot') || '';
}
