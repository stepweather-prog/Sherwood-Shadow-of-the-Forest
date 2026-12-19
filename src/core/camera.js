export class Camera {
  constructor(viewW, viewH) {
    this.x = 0; this.y = 0; this.viewW = viewW; this.viewH = viewH;
    this.smooth = 0.12;
  }
  follow(target, worldW, worldH) {
    const tx = target.x - this.viewW / 2;
    const ty = target.y - this.viewH / 2;
    this.x += (tx - this.x) * this.smooth;
    this.y += (ty - this.y) * this.smooth;
    this.x = Math.max(0, Math.min(this.x, worldW - this.viewW));
    this.y = Math.max(0, Math.min(this.y, worldH - this.viewH));
  }
  apply(ctx) { ctx.translate(-Math.round(this.x), -Math.round(this.y)); }
}
