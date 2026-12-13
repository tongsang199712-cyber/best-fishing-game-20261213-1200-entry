// Keyboard and mouse: aim with the pointer or arrows, hold to charge
// and reel, steer fights with the arrow keys.

export function bindInput(run, canvas, hooks) {
  const keys = new Set();
  let pointerDown = false;

  function isActionKey(code) {
    return code === 'Space' || code === 'Enter';
  }

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (isActionKey(e.code)) hooks.actionDown();
    if (e.code === 'Digit1') run.setSpot('reeds');
    if (e.code === 'Digit2') run.setSpot('deep');
    if (e.code === 'Digit3') run.setSpot('lilies');
    if (e.code === 'KeyS') hooks.toggleShop();
    if (e.code === 'KeyH') hooks.toggleHelp();
    if (e.code === 'KeyP' || e.code === 'Escape') hooks.togglePause();
    if (e.code === 'KeyM') hooks.toggleSound();
    if (e.code === 'KeyR') hooks.restart();
    if (e.code === 'KeyX') run.reelIn();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (isActionKey(e.code)) hooks.actionUp();
  });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const y = ((e.clientY - rect.top) / rect.height) * 600;
    // pointer height aims the cast: higher pointer, higher arc
    run.aimAngle = Math.max(8, Math.min(62, 62 - (y / 600) * 54));
  });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pointerDown = true;
    hooks.actionDown();
  });
  window.addEventListener('pointerup', () => {
    if (pointerDown) { pointerDown = false; hooks.actionUp(); }
  });

  return {
    poll() {
      // held arrows: aim while casting, steer while fighting
      if (keys.has('ArrowUp') || keys.has('KeyW')) run.aimAngle = Math.min(62, run.aimAngle + 0.7);
      if (keys.has('ArrowDown')) run.aimAngle = Math.max(8, run.aimAngle - 0.7);
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      run.steer = left && !right ? -1 : right && !left ? 1 : 0;
    },
  };
}
