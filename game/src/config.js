// NOVA DRIFT — tuning constants. One file, one job: every number the game
// balances on lives here so a wave or a score value can be retuned in one place.
export const VIEW_W = 1280;
export const VIEW_H = 800;

// The arena is the whole screen; the HUD bar sits on top of it.
export const HUD_H = 64;
export const ARENA = { x: 24, y: HUD_H + 8, w: VIEW_W - 48, h: VIEW_H - HUD_H - 32 };

// The spark-ship you pilot.
export const PLAYER = {
  radius: 14,
  accel: 1500, // px per second squared while a thrust key is held
  maxSpeed: 430,
  drag: 1.6, // exponential damping per second when no thrust
  startLives: 3,
  invulnSeconds: 2.0, // flashing grace after a hit
};

// Star-embers: the points. A wave is cleared by collecting its quota.
export const EMBER = {
  radius: 9,
  collectRadius: 30, // generous: the ship's nose only needs to get close
  baseValue: 10,
  comboWindowSeconds: 2.5, // collect again inside this to raise the combo
  maxCombo: 5,
};

// Void-spikes: the threat. They drift in from the edges in readable patterns.
export const SPIKE = {
  minRadius: 13,
  maxRadius: 20,
  baseSpeed: 55,
  speedPerWave: 9,
  maxSpeed: 190,
};

// Risk pays: a spike that passes close without touching you is a graze.
export const GRAZE = {
  distance: 38, // centre-to-centre distance that still counts as a near miss
  value: 25,
};

// Waves: each wave asks for more embers and throws more spikes at you.
export function waveQuota(wave) {
  return 6 + 2 * wave;
}
export function waveSpikeCount(wave) {
  return 3 + wave;
}
export function waveClearBonus(wave) {
  return 100 * wave;
}

// Colours: a dark starfield, one hot accent per thing that matters.
export const COLORS = {
  backgroundTop: '#070716',
  backgroundBottom: '#0d0a2e',
  star: '#cdd6ff',
  ship: '#39d5ff',
  shipCore: '#ffffff',
  trail: '#1e90c8',
  ember: '#ffd23f',
  emberCore: '#fff3b0',
  spike: '#ff2e63',
  spikeCore: '#5c0a24',
  text: '#f2f5ff',
  dimText: '#9aa7d8',
  danger: '#ff5c7a',
  good: '#7dffb0',
};
