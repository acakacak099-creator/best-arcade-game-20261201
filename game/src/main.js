// NOVA DRIFT — boot and the frame loop. One job: wire the canvas, the input,
// the fixed-step world and the deterministic shot staging together.
import { VIEW_H, VIEW_W } from './config.js';
import { createAudio } from './audio.js';
import { attachInput, createInput } from './input.js';
import { render } from './render.js';
import { autopilotFor, createWorld, fastForward, startGame, stepWorld, STEP } from './world.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shot = params.get('shot'); // title | play | wave | over — staging only
const demo = params.get('demo') === '1' || shot !== null;

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
const input = createInput();
const audio = createAudio();
attachInput(input, canvas);

if (shot === 'title') {
  // A living title screen: two seconds of starfield drift, then ready.
  world.time = 2;
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    tick();
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}

function tick() {
  // One-shot keys first: start, restart, pause, mute.
  if (input.confirmPressed) {
    input.confirmPressed = false;
    if (world.state === 'title' || world.state === 'over') startGame(world, audio);
  }
  if (input.restartPressed) {
    input.restartPressed = false;
    if (world.state === 'play' || world.state === 'over' || world.state === 'paused') {
      startGame(world, audio);
    }
  }
  if (input.pausePressed) {
    input.pausePressed = false;
    if (world.state === 'play') world.state = 'paused';
    else if (world.state === 'paused') world.state = 'play';
  }
  if (input.mutePressed) {
    input.mutePressed = false;
    audio.muted = !audio.muted;
    world.muted = audio.muted;
  }
  if (world.state === 'play') {
    const driveInput = demo ? autopilotFor(world) : input;
    stepWorld(world, driveInput, audio);
  } else {
    // The title screen still breathes: stars twinkle, banners age.
    world.time += STEP;
  }
}

// ---- deterministic shot staging -------------------------------------------
// Each shot fast-forwards the same seed to a fixed moment, then raises the
// flag the screenshot tool waits for. The shots are real play, not a mock.
function stageShot() {
  if (shot === 'title') {
    world.state = 'title';
  } else if (shot === 'play') {
    startGame(world, audio);
    fastForward(world, audio, 14, autopilotFor);
  } else if (shot === 'wave') {
    startGame(world, audio);
    // Play until wave 3, then three more seconds of the thick of it.
    let guard = 0;
    while (world.wave < 3 && world.state === 'play' && guard < 60 * 120) {
      stepWorld(world, autopilotFor(world), audio);
      guard++;
    }
    fastForward(world, audio, 3, autopilotFor);
  } else if (shot === 'over') {
    startGame(world, audio);
    // Fly well for eight seconds, then stop steering: the spikes do the rest.
    fastForward(world, audio, 8, autopilotFor);
    const still = createInput();
    let guard = 0;
    while (world.state !== 'over' && guard < 60 * 180) {
      stepWorld(world, still, audio);
      guard++;
    }
  }
  window.__shotReady = true;
  window.__game = world;
  document.title = `NOVA DRIFT — shot ${shot ?? 'live'} ready`;
}

if (shot) {
  stageShot();
  render(ctx, world);
} else {
  window.__game = world;
  requestAnimationFrame(frame);
}
