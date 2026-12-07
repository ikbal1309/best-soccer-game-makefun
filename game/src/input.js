// Keyboard + mouse input. WASD or arrow keys move, Space passes toward the
// mouse, click shoots toward the mouse, Shift sprints (stamina), M mutes,
// R restarts after full time, P pauses.
export const ACTION_PASS = 'pass';
export const ACTION_SHOOT = 'shoot';
export const ACTION_SPRINT = 'sprint';
export const ACTION_RESTART = 'restart';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_CONFIRM = 'confirm';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, inside: false };
  let shootQueued = false;
  let shootPoint = { x: 0, y: 0 };

  function keyOf(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  function onKeyDown(e) {
    const k = keyOf(e);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    if (!e.repeat) pressed.add(k);
    keys.add(k);
  }

  function onKeyUp(e) {
    keys.delete(keyOf(e));
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    mouse.inside = true;
  }

  function onMouseDown(e) {
    onMouseMove(e);
    shootQueued = true;
    shootPoint = { x: mouse.x, y: mouse.y };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    // Movement vector from WASD / arrow keys, normalised.
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) x += 1;
      if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) y += 1;
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    isDown(action) {
      if (action === ACTION_SPRINT) return keys.has('Shift');
      return false;
    },
    // True once per physical key press; consumed by the game loop each frame.
    wasPressed(action) {
      if (action === ACTION_PASS) return pressed.has(' ');
      if (action === ACTION_RESTART) return pressed.has('r');
      if (action === ACTION_PAUSE) return pressed.has('p');
      if (action === ACTION_MUTE) return pressed.has('m');
      if (action === ACTION_CONFIRM) return pressed.has('Enter') || pressed.has(' ');
      return false;
    },
    // True once per mouse click; consumed by the game loop each frame.
    shootRequested() {
      if (!shootQueued) return null;
      shootQueued = false;
      return { x: shootPoint.x, y: shootPoint.y };
    },
    mousePosition() {
      return { x: mouse.x, y: mouse.y, inside: mouse.inside };
    },
    endFrame() {
      pressed.clear();
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
    },
  };
}
