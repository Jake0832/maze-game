// Keyboard + mouse input. Held keys are polled each frame for smooth
// movement; one-shot actions (dash, chalk, pause...) fire callbacks.
export function createInput(canvas, handlers) {
  const held = new Set();
  const MOVE_KEYS = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (MOVE_KEYS[e.code] || e.code === 'Space') e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    if (e.code === 'Space') handlers.onDash?.();
    if (e.code === 'KeyC' || e.code === 'KeyF') handlers.onChalk?.();
    if (e.code === 'KeyR') handlers.onRestart?.();
    if (e.code === 'KeyP' || e.code === 'Escape') handlers.onPause?.();
    if (e.code === 'Enter') handlers.onConfirm?.();
    if (e.code === 'KeyM') handlers.onMute?.();
    if (e.code === 'KeyH') handlers.onHelp?.();
    if (/^Digit[1-5]$/.test(e.code)) handlers.onLevelPick?.(Number(e.code.slice(5)) - 1);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onPointer?.(x, y, e.button);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    axis() {
      let x = 0, y = 0;
      for (const code of held) {
        const dir = MOVE_KEYS[code];
        if (dir === 'left') x -= 1;
        if (dir === 'right') x += 1;
        if (dir === 'up') y -= 1;
        if (dir === 'down') y += 1;
      }
      const len = Math.hypot(x, y);
      return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    sprinting() { return held.has('ShiftLeft') || held.has('ShiftRight'); },
    clear() { held.clear(); },
  };
}
