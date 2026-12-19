export class Arrow {
  constructor(x, y, vx, vy, owner, img) {
    this.x = x; this.y = y;     this.w = img ? (owner === 'player' ? 16 : 36) : 8; this.h = img ? (owner === 'player' ? 5 : 36) : 2;
    this.vx = vx; this.vy = vy; this.owner = owner; // 'player' | 'enemy'
    this.life = 2.5; this.damage = owner === 'player' ? 25 : 12;
    this.dead = false;
    this.img = img || null;
  }
  update(dt, platforms) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 200 * dt;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
    for (const p of platforms) {
      if (this.x < p.x + p.w && this.x + this.w > p.x && this.y < p.y + p.h && this.y + this.h > p.y) { this.dead = true; break; }
    }
  }
}
export function spawnArrow(arrows, x, y, facing, owner, img) {
  const speed = owner === 'player' ? 700 : 400;
  arrows.push(new Arrow(x, y, facing * speed, -50, owner, img));
}
