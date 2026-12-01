// Keyboard and mouse state for NOVA DRIFT. The game reads this, never the DOM
// events directly, so the autopilot (screenshots, demo) can drive the same input.
export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    mouseX: 640,
    mouseY: 400,
    mouseDown: false,
    // Edge-triggered actions, consumed by the game once per press.
    confirmPressed: false, // Enter, Space or a click: start / restart
    restartPressed: false, // R: instant restart
    pausePressed: false, // P: pause
    mutePressed: false, // M: mute
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

export function attachInput(input, element) {
  window.addEventListener('keydown', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) {
      input[dir] = true;
      event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (event.code === 'Enter' || event.code === 'Space') input.confirmPressed = true;
    else if (event.code === 'KeyR') input.restartPressed = true;
    else if (event.code === 'KeyP') input.pausePressed = true;
    else if (event.code === 'KeyM') input.mutePressed = true;
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) input[dir] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
  });
  element.addEventListener('pointermove', (event) => {
    const rect = element.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 800;
  });
  element.addEventListener('pointerdown', (event) => {
    input.mouseDown = true;
    input.confirmPressed = true;
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
}

// The autopilot fills the same shape: steer toward a point, with an optional
// flee vector. The game cannot tell autopilot input from a player's.
export function autopilotInput(targetX, targetY, shipX, shipY, fleeX, fleeY) {
  const input = createInput();
  let ax = targetX - shipX;
  let ay = targetY - shipY;
  ax += fleeX;
  ay += fleeY;
  const len = Math.hypot(ax, ay) || 1;
  ax /= len;
  ay /= len;
  if (ay < -0.25) input.up = true;
  if (ay > 0.25) input.down = true;
  if (ax < -0.25) input.left = true;
  if (ax > 0.25) input.right = true;
  return input;
}
