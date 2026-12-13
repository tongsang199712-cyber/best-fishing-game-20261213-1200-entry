// Stillwater Ledger — hands on the rod.
//
// Keyboard and mouse feed one shared input state: a held "grip"
// (Space or mouse button), a lean direction for the fight, and a small
// queue of one-shot presses the game loop drains each frame. Buttons in
// the page talk to the same queue, so every control path behaves alike.

export function createInput(canvas) {
  const held = new Set();
  const presses = [];
  const input = {
    grip: false,
    gripFresh: false,
    lean: 0,
    pointer: { x: 0, y: 0, inside: false },
    drainPresses() {
      return presses.splice(0, presses.length);
    },
    press(action) {
      presses.push(action);
    },
    refresh() {
      const gripNow = held.has('Space') || held.has('Mouse');
      input.gripFresh = gripNow && !input.grip;
      input.grip = gripNow;
      input.lean = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
    },
  };

  const KEY_ACTIONS = {
    Digit1: 'spot0', Digit2: 'spot1', Digit3: 'spot2',
    KeyS: 'shop', KeyP: 'pause', KeyM: 'sound',
    Enter: 'confirm', Escape: 'close',
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === 'Space') event.preventDefault();
    const action = KEY_ACTIONS[event.code];
    if (action) presses.push(action);
    if (event.code === 'Space') presses.push('grip-press');
  });

  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (event.code === 'Space') presses.push('grip-release');
  });

  canvas.addEventListener('pointerdown', (event) => {
    held.add('Mouse');
    presses.push('grip-press');
    updatePointer(event);
    presses.push('canvas-press');
  });

  window.addEventListener('pointerup', () => {
    if (held.delete('Mouse')) presses.push('grip-release');
  });

  canvas.addEventListener('pointermove', updatePointer);
  canvas.addEventListener('pointerleave', () => { input.pointer.inside = false; });

  function updatePointer(event) {
    const rect = canvas.getBoundingClientRect();
    input.pointer.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.pointer.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.pointer.inside = true;
  }

  return input;
}
