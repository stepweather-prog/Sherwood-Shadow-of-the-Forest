import { GRAVITY, resolvePlatform } from '../core/physics.js';

let hitAudio = null;
function playHit() {
  try {
    if (!hitAudio) { hitAudio = new Audio('decor/assets/sound/hit.wav'); hitAudio.volume = 0.6; }
    const a = hitAudio.cloneNode();
    a.volume = hitAudio.volume;
    const pr = a.play();
    if (pr && pr.catch) pr.catch(() => {});
  } catch {}
}

export class Player {
  constructor(x, y) {
    this.x = x; this.y = y; this.w = 64; this.h = 96;
    this.vx = 0; this.vy = 0;
    this.speed = 320; this.jumpForce = 720;
    this.hp = 100; this.maxHp = 100;
    this.facing = 1; // 1 right, -1 left
    this.onGround = false;
    this.shootCd = 0; this.shootInterval = 0.35;
    this.invincible = 0;
    this.state = 'idle'; // idle | run | jump | fall | attack | hurt | death | crouch
    this.stateTime = 0;
    this.crouching = false;
    this.attackTimer = 0;
    this.pendingShot = false;
  }
  update(dt, input, platforms) {
    const left = input.left(), right = input.right();
    this.crouching = this.onGround && input.down();
    this.vx = 0;
    if (!this.crouching) {
      if (left) { this.vx = -this.speed; this.facing = -1; }
      if (right) { this.vx = this.speed; this.facing = 1; }
    }
    if (input.jump() && this.onGround) { this.vy = -this.jumpForce; this.onGround = false; }
    resolvePlatform(this, platforms, dt);
    this.shootCd = Math.max(0, this.shootCd - dt);
    this.invincible = Math.max(0, this.invincible - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    const prevState = this.state;
    // determine state
    if (this.hp <= 0) this.state = 'death';
    else if (this.invincible > 0 && this.state !== 'attack') this.state = 'hurt';
    else if (this.attackTimer > 0) this.state = 'attack';
    else if (!this.onGround) this.state = this.vy < 0 ? 'jump' : 'fall';
    else if (this.crouching) this.state = 'crouch';
    else if (Math.abs(this.vx) > 10) this.state = 'run';
    else this.state = 'idle';
    if (this.state !== prevState) this.stateTime = dt;
    else this.stateTime += dt;
  }
  canShoot() { return this.shootCd <= 0; }
  markShot() { this.shootCd = this.shootInterval; this.attackTimer = 0.35; this.pendingShot = true; }
  takeDamage(d) {
    if (this.invincible > 0) return;
    this.hp -= d; this.invincible = 0.6;
    playHit();
    if (this.hp < 0) this.hp = 0;
  }
}
