// Berkeley Valley — Unified Keyboard, Mouse & Mobile Touch Input Manager
// Supports Overworld/Studio walking, 6-Mode Mobility Actions (Space/Click),
// Minigame live key routing, Hotbar 1-9, and Mobile Virtual Joystick hooks.

export function createInput(canvas) {
  const keysDown = new Set();
  const keysJustPressed = new Set();

  const virtualStick = { dx: 0, dy: 0, active: false };
  let virtualInteractQueued = false;
  let virtualActionQueued = false;
  let lastPointerClick = null;
  let wheelDelta = 0;
  let keyForwarder = null;

  const isTypingInInput = (target) => {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  };

  const normalizeCode = (e) => {
    if (e.code) return e.code;
    return e.key || '';
  };

  const onKeyDown = (e) => {
    if (isTypingInInput(e.target)) return;
    const code = normalizeCode(e);
    if (!keysDown.has(code)) {
      keysJustPressed.add(code);
    }
    keysDown.add(code);

    if (typeof keyForwarder === 'function') {
      keyForwarder(code, true);
    }

    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }
  };

  const onKeyUp = (e) => {
    const code = normalizeCode(e);
    keysDown.delete(code);
    if (typeof keyForwarder === 'function') {
      keyForwarder(code, false);
    }
  };

  const onBlur = () => {
    keysDown.clear();
    keysJustPressed.clear();
    virtualStick.dx = 0;
    virtualStick.dy = 0;
    virtualStick.active = false;
  };

  const onCanvasClick = (e) => {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    lastPointerClick = {
      screenX: e.clientX - rect.left,
      screenY: e.clientY - rect.top,
      button: e.button,
      time: performance.now(),
    };
  };

  const onWheel = (e) => {
    if (!canvas || e.target !== canvas) return;
    wheelDelta += Math.sign(e.deltaY);
  };

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  if (canvas) {
    canvas.addEventListener('click', onCanvasClick);
    canvas.addEventListener('wheel', onWheel, { passive: true });
  }

  return {
    isDown(code) {
      return keysDown.has(code);
    },

    wasPressed(code) {
      return keysJustPressed.has(code);
    },

    consumePressed(code) {
      if (keysJustPressed.has(code)) {
        keysJustPressed.delete(code);
        return true;
      }
      return false;
    },

    getMoveVector() {
      let dx = 0;
      let dy = 0;
      if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) dy -= 1;
      if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) dy += 1;
      if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) dx -= 1;
      if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) dx += 1;

      if (virtualStick.active && (Math.abs(virtualStick.dx) > 0.08 || Math.abs(virtualStick.dy) > 0.08)) {
        dx = virtualStick.dx;
        dy = virtualStick.dy;
      }

      const len = Math.hypot(dx, dy);
      if (len > 1) {
        dx /= len;
        dy /= len;
      }
      return { dx, dy, moving: len > 0.08 };
    },

    isSprinting() {
      return keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');
    },

    wasInteractPressed() {
      if (virtualInteractQueued) {
        virtualInteractQueued = false;
        return true;
      }
      return this.consumePressed('KeyE') || this.consumePressed('Enter');
    },

    wasMobilityActionPressed() {
      if (virtualActionQueued) {
        virtualActionQueued = false;
        return true;
      }
      return this.consumePressed('Space');
    },

    getHotbarDigitPressed() {
      for (let i = 1; i <= 9; i++) {
        if (this.consumePressed(`Digit${i}`)) return i - 1;
      }
      return -1;
    },

    consumeClick() {
      const c = lastPointerClick;
      lastPointerClick = null;
      return c;
    },

    consumeWheelDelta() {
      const d = wheelDelta;
      wheelDelta = 0;
      return d;
    },

    setKeyForwarder(fn) {
      keyForwarder = typeof fn === 'function' ? fn : null;
    },

    // Hooks for Mobile Virtual Joystick & Action Buttons in hud.js
    setVirtualStick(dx, dy, active = true) {
      virtualStick.dx = dx;
      virtualStick.dy = dy;
      virtualStick.active = active && (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05);
    },

    triggerVirtualInteract() {
      virtualInteractQueued = true;
    },

    triggerVirtualAction() {
      virtualActionQueued = true;
    },

    endFrame() {
      keysJustPressed.clear();
    },

    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      if (canvas) {
        canvas.removeEventListener('click', onCanvasClick);
        canvas.removeEventListener('wheel', onWheel);
      }
    },
  };
}
