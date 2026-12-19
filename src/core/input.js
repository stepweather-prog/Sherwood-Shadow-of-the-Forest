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
  }
  left() { return this.keys['ArrowLeft'] || this.keys['KeyA'] || this.touch.left; }
  right() { return this.keys['ArrowRight'] || this.keys['KeyD'] || this.touch.right; }
  jump() { return this.keys['Space'] || this.keys['ArrowUp'] || this.keys['KeyW'] || this.touch.jump; }
  down() { return this.keys['ArrowDown'] || this.keys['KeyS']; }
  shoot() { return this.mouse.down || this.touch.shoot; }
  consumeShot() { if (this.mouseClicked) { this.mouseClicked = false; return true; } return false; }
  consume(code) { if (this.pressed.has(code)) { this.pressed.delete(code); return true; } return false; }
}
