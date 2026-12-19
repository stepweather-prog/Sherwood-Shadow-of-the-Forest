export class Input {
  constructor() {
    this.keys = {};
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false };
    this.mouseClicked = false;
    this.touch = { left: false, right: false, jump: false, shoot: false, aimX: 0, aimY: 0 };
    window.addEventListener('keydown', e => { this.keys[e.code] = true; this.pressed.add(e.code); });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });
    window.addEventListener('mousemove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
    window.addEventListener('mousedown', () => { this.mouse.down = true; this.mouseClicked = true; });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });

    // Gamepad state
    this.gamepadIndex = null;
    this.gamepadButtons = {};
    this.gamepadPressed = new Set();
    this.gamepadAxes = [0, 0, 0, 0];
    this.deadzone = 0.25;
    window.addEventListener('gamepadconnected', (e) => { this.gamepadIndex = e.gamepad.index; });
    window.addEventListener('gamepaddisconnected', (e) => { if (this.gamepadIndex === e.gamepad.index) this.gamepadIndex = null; });
  }

  pollGamepad() {
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null;
    if (this.gamepadIndex !== null && gps[this.gamepadIndex]) gp = gps[this.gamepadIndex];
    else {
      for (let i = 0; i < gps.length; i++) { if (gps[i]) { gp = gps[i]; this.gamepadIndex = i; break; } }
    }
    if (!gp) { this.gamepadButtons = {}; this.gamepadAxes = [0,0,0,0]; return; }
    // detect newly pressed buttons
    for (let i = 0; i < gp.buttons.length; i++) {
      const was = this.gamepadButtons[i];
      const now = gp.buttons[i].pressed || gp.buttons[i].value > 0.5;
      if (now && !was) this.gamepadPressed.add(i);
      this.gamepadButtons[i] = now;
    }
    this.gamepadAxes = gp.axes.slice(0, 4).map(v => (Math.abs(v) < this.deadzone ? 0 : v));
  }

  gpButton(i) { return !!this.gamepadButtons[i]; }
  gpPressed(i) { if (this.gamepadPressed.has(i)) { this.gamepadPressed.delete(i); return true; } return false; }
  gpAxis(i) { return this.gamepadAxes[i] || 0; }

  moveX() {
    let v = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA'] || this.touch.left) v -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD'] || this.touch.right) v += 1;
    v += this.gpAxis(0);
    if (v > 1) v = 1; if (v < -1) v = -1;
    return v;
  }

  left() { return this.keys['ArrowLeft'] || this.keys['KeyA'] || this.touch.left || this.gpButton(14) || this.gpAxis(0) < -0.5; }
  right() { return this.keys['ArrowRight'] || this.keys['KeyD'] || this.touch.right || this.gpButton(15) || this.gpAxis(0) > 0.5; }
  jump() { return this.keys['Space'] || this.keys['ArrowUp'] || this.keys['KeyW'] || this.touch.jump || this.gpButton(6) || this.gpButton(0) || this.gpButton(12); }
  down() { return this.keys['ArrowDown'] || this.keys['KeyS'] || this.gpButton(13) || this.gpAxis(1) > 0.5; }
  shoot() { return this.mouse.down || this.touch.shoot || this.gpButton(7) || this.gpButton(5); }
  consumeShot() { if (this.mouseClicked) { this.mouseClicked = false; return true; } if (this.gpPressed(7) || this.gpPressed(5) || this.gpPressed(0)) return true; return false; }

  consume(code) {
    if (this.pressed.has(code)) { this.pressed.delete(code); return true; }
    // gamepad menu navigation mapping
    if (code === 'ArrowUp' || code === 'KeyW') { if (this.gpPressed(12) || this.gpAxis(1) < -0.5) { this.gamepadPressed.delete(12); return true; } }
    if (code === 'ArrowDown' || code === 'KeyS') { if (this.gpPressed(13) || this.gpAxis(1) > 0.5) { this.gamepadPressed.delete(13); return true; } }
    if (code === 'ArrowLeft' || code === 'KeyA') { if (this.gpPressed(14) || this.gpAxis(0) < -0.5) { this.gamepadPressed.delete(14); return true; } }
    if (code === 'ArrowRight' || code === 'KeyD') { if (this.gpPressed(15) || this.gpAxis(0) > 0.5) { this.gamepadPressed.delete(15); return true; } }
    if (code === 'Enter' || code === 'Space') { if (this.gpPressed(0) || this.gpPressed(9)) return true; }
    if (code === 'Escape') { if (this.gpPressed(1) || this.gpPressed(8)) return true; }
    if (code === 'Digit1' || code === 'Numpad1') { if (this.gpPressed(4)) return true; }
    if (code === 'Digit2' || code === 'Numpad2') { if (this.gpPressed(5)) return true; }
    if (code === 'Digit3' || code === 'Numpad3') { if (this.gpPressed(6)) return true; }
    if (code === 'KeyP') { if (this.gpPressed(9)) return true; }
    if (code === 'KeyR') { if (this.gpPressed(3)) return true; }
    return false;
  }
}
