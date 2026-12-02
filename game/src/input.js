// Keyboard and mouse: the page's only input surface. Clicks arrive as garden actions
// the main loop drains once a frame; keys arrive as named actions. A staged screenshot
// may park a virtual pointer somewhere, so the watering can shows in hand over a bed.

export const KEY_CONFIRM = 'confirm';
export const KEY_END_DAY = 'end-day';
export const KEY_REFILL = 'refill';
export const KEY_BUY = 'buy';

export function createInput(canvas) {
  const input = {
    mouse: { x: -100, y: -100, inside: false },
    virtualMouse: null,
    clicks: [],
    keys: [],
    down: new Set(),
  };

  function scaleEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const at = scaleEvent(event);
    input.mouse.x = at.x;
    input.mouse.y = at.y;
    input.mouse.inside = true;
    input.virtualMouse = null;
  });
  canvas.addEventListener('pointerleave', () => {
    input.mouse.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const at = scaleEvent(event);
    input.mouse.x = at.x;
    input.mouse.y = at.y;
    input.mouse.inside = true;
    input.virtualMouse = null;
    input.clicks.push({ x: at.x, y: at.y });
    event.preventDefault();
  });
  // A right-click menu over the beds would break the gardening flow.
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.down.add(event.key);
    const key = event.key;
    if (key === ' ' || key === 'Enter') input.keys.push(KEY_CONFIRM);
    else if (key === 'e' || key === 'E') input.keys.push(KEY_END_DAY);
    else if (key === 'r' || key === 'R') input.keys.push(KEY_REFILL);
    else if (key === 'b' || key === 'B') input.keys.push(KEY_BUY);
    else if (key >= '1' && key <= '5') input.keys.push(`tool-${key}`);
    if ([' ', 'ArrowUp', 'ArrowDown'].includes(key)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    input.down.delete(event.key);
  });

  // Where the pointer counts as being: a staged virtual spot wins over the real mouse.
  input.pointer = function pointer() {
    return input.virtualMouse ?? input.mouse;
  };
  // Drain this frame's clicks.
  input.takeClicks = function takeClicks() {
    const taken = input.clicks;
    input.clicks = [];
    return taken;
  };
  // Drain this frame's named key actions.
  input.takeKeys = function takeKeys() {
    const taken = input.keys;
    input.keys = [];
    return taken;
  };
  return input;
}
