// The game world of NOVA DRIFT: state, fixed-step update, spawning, scoring
// and waves. Rendering lives in render.js; this file only decides what happens.
import {
  ARENA,
  COLORS,
  EMBER,
  GRAZE,
  PLAYER,
  SPIKE,
  waveClearBonus,
  waveQuota,
  waveSpikeCount,
} from './config.js';
import { makeRandom } from './random.js';
import { autopilotInput } from './input.js';

export const STEP = 1 / 60;

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// A fresh world for a seed. The starfield is fixed per seed so the title
// screen looks the same every time that seed is staged.
export function createWorld(seed) {
  const rng = makeRandom(seed);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng.range(0, 1280),
      y: rng.range(0, 800),
      r: rng.range(0.6, 2.1),
      twinkle: rng.range(0, Math.PI * 2),
    });
  }
  return {
    seed,
    rng,
    stars,
    state: 'title', // title | play | paused | over
    time: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    lives: PLAYER.startLives,
    wave: 1,
    collected: 0, // embers collected in this wave
    collectedTotal: 0,
    grazes: 0,
    deaths: 0,
    lastDeathReason: '',
    shake: 0,
    player: {
      x: 640,
      y: 480,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      invuln: 0,
      trail: [],
    },
    embers: [],
    spikes: [],
    particles: [],
    floats: [], // floating score popups
    banners: [], // centre-screen announcements ("WAVE 2", "GRAZE +25")
    muted: false,
  };
}

// ---- spawning ------------------------------------------------------------

// Embers arrive in a readable pattern: a line, a ring or an arc.
function spawnEmberPattern(world) {
  const { rng } = world;
  const pattern = rng.pick(['line', 'ring', 'arc']);
  const cx = rng.range(ARENA.x + 140, ARENA.x + ARENA.w - 140);
  const cy = rng.range(ARENA.y + 120, ARENA.y + ARENA.h - 120);
  const n = 5;
  for (let i = 0; i < n; i++) {
    let x = cx;
    let y = cy;
    if (pattern === 'line') {
      const angle = rng.range(0, Math.PI);
      const spread = (i - 2) * 46;
      x = cx + Math.cos(angle) * spread;
      y = cy + Math.sin(angle) * spread;
    } else if (pattern === 'ring') {
      const angle = (i / n) * Math.PI * 2;
      x = cx + Math.cos(angle) * 74;
      y = cy + Math.sin(angle) * 74;
    } else {
      const angle = -Math.PI * 0.8 + (i / (n - 1)) * Math.PI * 0.6;
      x = cx + Math.cos(angle) * 96;
      y = cy + Math.sin(angle) * 96;
    }
    world.embers.push({
      x: clamp(x, ARENA.x + 20, ARENA.x + ARENA.w - 20),
      y: clamp(y, ARENA.y + 20, ARENA.y + ARENA.h - 20),
      phase: rng.range(0, Math.PI * 2),
      pulse: rng.range(0.7, 1.3),
    });
  }
}

// Spikes drift in from the edges. A wave's spikes share one pattern so the
// player can read the threat at a glance instead of dodging noise.
function spawnSpikePattern(world) {
  const { rng } = world;
  const count = waveSpikeCount(world.wave);
  const pattern = rng.pick(['stream', 'ring', 'cross']);
  const speed =
    Math.min(SPIKE.baseSpeed + SPIKE.speedPerWave * world.wave, SPIKE.maxSpeed) *
    rng.range(0.85, 1.15);
  const edge = () => rng.pick(['top', 'bottom', 'left', 'right']);
  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    if (pattern === 'stream') {
      const side = edge();
      const along = rng.range(0, 1);
      if (side === 'top') {
        x = ARENA.x + along * ARENA.w;
        y = ARENA.y - 30;
        vy = speed;
        vx = rng.range(-20, 20);
      } else if (side === 'bottom') {
        x = ARENA.x + along * ARENA.w;
        y = ARENA.y + ARENA.h + 30;
        vy = -speed;
        vx = rng.range(-20, 20);
      } else if (side === 'left') {
        x = ARENA.x - 30;
        y = ARENA.y + along * ARENA.h;
        vx = speed;
        vy = rng.range(-20, 20);
      } else {
        x = ARENA.x + ARENA.w + 30;
        y = ARENA.y + along * ARENA.h;
        vx = -speed;
        vy = rng.range(-20, 20);
      }
    } else if (pattern === 'ring') {
      const angle = (i / count) * Math.PI * 2 + rng.range(-0.2, 0.2);
      x = 640 + Math.cos(angle) * 720;
      y = 440 + Math.sin(angle) * 480;
      vx = -Math.cos(angle) * speed;
      vy = -Math.sin(angle) * speed;
    } else {
      // Cross: two spikes from opposite edges on the same line.
      const horizontal = i % 2 === 0;
      if (horizontal) {
        y = rng.range(ARENA.y + 80, ARENA.y + ARENA.h - 80);
        x = i % 4 === 0 ? ARENA.x - 30 : ARENA.x + ARENA.w + 30;
        vx = x < 640 ? speed : -speed;
      } else {
        x = rng.range(ARENA.x + 80, ARENA.x + ARENA.w - 80);
        y = i % 4 === 1 ? ARENA.y - 30 : ARENA.y + ARENA.h + 30;
        vy = y < 440 ? speed : -speed;
      }
    }
    world.spikes.push({
      x,
      y,
      vx,
      vy,
      radius: rng.range(SPIKE.minRadius, SPIKE.maxRadius),
      spin: rng.range(-1.6, 1.6),
      angle: rng.range(0, Math.PI * 2),
      grazed: false,
    });
  }
}

function burstParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng.range(0, Math.PI * 2);
    const v = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: world.rng.range(0.3, 0.7),
      maxLife: 0.7,
      color,
      radius: world.rng.range(2, 5),
    });
  }
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, life: 1.0 });
}

function addBanner(world, text, sub, color) {
  world.banners.push({ text, sub, color, life: 1.6 });
}

// ---- flow ----------------------------------------------------------------

export function startGame(world, audio) {
  world.state = 'play';
  world.time = 0;
  world.score = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.bestCombo = 0;
  world.lives = PLAYER.startLives;
  world.wave = 1;
  world.collected = 0;
  world.collectedTotal = 0;
  world.grazes = 0;
  world.deaths = 0;
  world.lastDeathReason = '';
  world.player.x = 640;
  world.player.y = 480;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.invuln = 0;
  world.player.trail = [];
  world.embers = [];
  world.spikes = [];
  world.particles = [];
  world.floats = [];
  world.banners = [];
  spawnEmberPattern(world);
  spawnEmberPattern(world);
  spawnSpikePattern(world);
  addBanner(world, 'WAVE 1', 'collect the embers — dodge the spikes', COLORS.text);
  audio.click();
}

function nextWave(world, audio) {
  const bonus = waveClearBonus(world.wave);
  world.score += bonus;
  addFloat(world, 640, 300, `WAVE BONUS +${bonus}`, COLORS.good);
  world.wave += 1;
  world.collected = 0;
  spawnEmberPattern(world);
  spawnSpikePattern(world);
  addBanner(world, `WAVE ${world.wave}`, 'faster — denser — brighter', COLORS.text);
  audio.waveClear();
}

function killPlayer(world, audio, reason) {
  world.deaths += 1;
  world.lastDeathReason = reason;
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  burstParticles(world, world.player.x, world.player.y, COLORS.spike, 26, 260);
  burstParticles(world, world.player.x, world.player.y, COLORS.ship, 14, 180);
  world.shake = 0.35;
  audio.death();
  if (world.lives <= 0) {
    world.state = 'over';
    // The end screen stands alone: no frozen popups bleeding through it.
    world.floats = [];
    world.banners = [];
    return;
  }
  // A lost life costs position, not the run: back to the centre, flashing.
  world.player.x = 640;
  world.player.y = 480;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.invuln = PLAYER.invulnSeconds;
  world.player.trail = [];
  for (const spike of world.spikes) {
    const d = distance(spike.x, spike.y, 640, 480);
    if (d < 260) {
      const push = (260 - d) / 260;
      spike.x += ((spike.x - 640) / (d || 1)) * push * 120;
      spike.y += ((spike.y - 480) / (d || 1)) * push * 120;
    }
  }
  addBanner(world, 'SHIP LOST', reason, COLORS.danger);
}

// ---- the fixed step ------------------------------------------------------

export function stepWorld(world, input, audio) {
  world.time += STEP;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - STEP);

  // Floating texts and banners age out on their own.
  for (const f of world.floats) f.life -= STEP * 0.9;
  world.floats = world.floats.filter((f) => f.life > 0);
  for (const b of world.banners) b.life -= STEP * 0.7;
  world.banners = world.banners.filter((b) => b.life > 0);
  for (const p of world.particles) {
    p.life -= STEP;
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  if (world.state !== 'play') return;

  // Combo decays if you stop collecting.
  if (world.comboTimer > 0) {
    world.comboTimer -= STEP;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  // --- the ship: thrust, drag, soft arena walls ---
  const p = world.player;
  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  const aLen = Math.hypot(ax, ay);
  if (aLen > 0) {
    p.vx += (ax / aLen) * PLAYER.accel * STEP;
    p.vy += (ay / aLen) * PLAYER.accel * STEP;
    p.angle = Math.atan2(p.vy, p.vx);
  }
  const drag = Math.exp(-PLAYER.drag * STEP);
  p.vx *= drag;
  p.vy *= drag;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER.maxSpeed) {
    p.vx = (p.vx / speed) * PLAYER.maxSpeed;
    p.vy = (p.vy / speed) * PLAYER.maxSpeed;
  }
  p.x += p.vx * STEP;
  p.y += p.vy * STEP;
  if (p.x < ARENA.x + PLAYER.radius) {
    p.x = ARENA.x + PLAYER.radius;
    p.vx = Math.abs(p.vx) * 0.4;
  }
  if (p.x > ARENA.x + ARENA.w - PLAYER.radius) {
    p.x = ARENA.x + ARENA.w - PLAYER.radius;
    p.vx = -Math.abs(p.vx) * 0.4;
  }
  if (p.y < ARENA.y + PLAYER.radius) {
    p.y = ARENA.y + PLAYER.radius;
    p.vy = Math.abs(p.vy) * 0.4;
  }
  if (p.y > ARENA.y + ARENA.h - PLAYER.radius) {
    p.y = ARENA.y + ARENA.h - PLAYER.radius;
    p.vy = -Math.abs(p.vy) * 0.4;
  }
  if (p.invuln > 0) p.invuln -= STEP;
  p.trail.push({ x: p.x, y: p.y });
  if (p.trail.length > 18) p.trail.shift();

  // --- embers: drift, pulse, collect ---
  for (const ember of world.embers) ember.phase += STEP * 2;
  for (let i = world.embers.length - 1; i >= 0; i--) {
    const ember = world.embers[i];
    if (distance(p.x, p.y, ember.x, ember.y) < EMBER.collectRadius) {
      world.embers.splice(i, 1);
      world.combo = Math.min(world.combo + 1, EMBER.maxCombo);
      world.comboTimer = EMBER.comboWindowSeconds;
      world.bestCombo = Math.max(world.bestCombo, world.combo);
      const gained = EMBER.baseValue * world.combo;
      world.score += gained;
      world.collected += 1;
      world.collectedTotal += 1;
      burstParticles(world, ember.x, ember.y, COLORS.ember, 8, 120);
      addFloat(world, ember.x, ember.y - 14, `+${gained}`, COLORS.ember);
      audio.collect(world.combo);
      if (world.collected >= waveQuota(world.wave)) nextWave(world, audio);
    }
  }
  // The field never runs dry: keep at least one pattern of embers around.
  if (world.embers.length < 4) spawnEmberPattern(world);

  // --- spikes: drift, spin, graze, hit ---
  for (const spike of world.spikes) {
    spike.x += spike.vx * STEP;
    spike.y += spike.vy * STEP;
    spike.angle += spike.spin * STEP;
    const d = distance(p.x, p.y, spike.x, spike.y);
    if (!spike.grazed && d < GRAZE.distance + spike.radius && d > PLAYER.radius + spike.radius) {
      spike.grazed = true;
      world.grazes += 1;
      const gained = GRAZE.value * Math.max(1, world.combo);
      world.score += gained;
      addFloat(world, p.x, p.y - 24, `GRAZE +${gained}`, COLORS.good);
      audio.graze();
    }
    if (p.invuln <= 0 && d < PLAYER.radius + spike.radius - 2) {
      killPlayer(world, audio, 'Destroyed by a void spike');
      if (world.state !== 'play') return;
      break;
    }
  }
  // Spikes that drifted off-screen come back from a fresh edge.
  for (const spike of world.spikes) {
    if (
      spike.x < ARENA.x - 80 ||
      spike.x > ARENA.x + ARENA.w + 80 ||
      spike.y < ARENA.y - 80 ||
      spike.y > ARENA.y + ARENA.h + 80
    ) {
      spike.x = world.rng.range(ARENA.x, ARENA.x + ARENA.w);
      spike.y = ARENA.y - 40;
      spike.vx = world.rng.range(-30, 30);
      spike.vy = Math.min(SPIKE.baseSpeed + SPIKE.speedPerWave * world.wave, SPIKE.maxSpeed);
      spike.grazed = false;
    }
  }
}

// ---- autopilot and staging ----------------------------------------------

// Steer like a decent player: nearest ember, with a push away from close spikes.
export function autopilotFor(world) {
  const p = world.player;
  let target = null;
  let best = Infinity;
  for (const ember of world.embers) {
    const d = distance(p.x, p.y, ember.x, ember.y);
    if (d < best) {
      best = d;
      target = ember;
    }
  }
  let fleeX = 0;
  let fleeY = 0;
  for (const spike of world.spikes) {
    const dx = p.x - spike.x;
    const dy = p.y - spike.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 150) {
      const push = (150 - d) / 150;
      fleeX += (dx / d) * push * 900;
      fleeY += (dy / d) * push * 900;
    }
  }
  const tx = target ? target.x : 640;
  const ty = target ? target.y : 440;
  return autopilotInput(tx, ty, p.x, p.y, fleeX, fleeY);
}

// Run the world forward without drawing: how the screenshots are staged.
export function fastForward(world, audio, seconds, drive) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    stepWorld(world, drive ? drive(world) : autopilotFor(world), audio);
    if (world.state === 'over') break;
  }
}
