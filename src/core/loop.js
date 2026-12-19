export class Loop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.running = false;
    this.last = 0;
    this._frame = this._frame.bind(this);
  }
  start() { this.running = true; this.last = performance.now(); requestAnimationFrame(this._frame); }
  stop() { this.running = false; }
  _frame(t) {
    if (!this.running) return;
    const dt = Math.min((t - this.last) / 1000, 0.05);
    this.last = t;
    this.update(dt);
    this.render();
    requestAnimationFrame(this._frame);
  }
}
