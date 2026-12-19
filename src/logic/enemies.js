import { resolvePlatform } from '../core/physics.js';
import { Arrow } from './projectiles.js';

export class Enemy {
  constructor(type, x, y) {
    this.type = type; this.x = x; this.y = y;
    this.w = type === 'boss' ? 192 : type === 'tank' ? 128 : 96;
    this.h = type === 'boss' ? 256 : type === 'tank' ? 160 : 128;
    this.vx = 0; this.vy = 0;
    this.hp = type === 'boss' ? 300 : type === 'tank' ? 80 : type === 'ranged' ? 30 : 40;
    this.maxHp = this.hp;
    this.speed = type === 'flyer' ? 165 : type === 'melee' ? 135 : type === 'tank' ? 90 : 60;
    this.facing = -1;
    this.shootCd = 1.5; this.attackCd = 0;
    this.alive = true;
    this.onGround = false;
    this.state = 'idle';
    this.stateTime = 0;
    this.attackEffect = null;
  }
  update(dt, player, platforms, arrows, dropImg) {
    if (!this.alive) { this.state = 'death'; return; }
    this.stateTime += dt;
    const dx = player.x - this.x;
    const dist = Math.abs(dx);
    this.state = dist < 400 ? 'chase' : 'idle';
    // hysteresis: don't flip facing on tiny changes
    if (Math.abs(dx) > 12) this.facing = dx > 0 ? 1 : -1;
    if (this.type === 'flyer') {
      // fly toward player horizontally, slight vertical
      this.vx = this.facing * this.speed;
      this.vy = (player.y - this.y) * 1.5;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    } else {
      // chase if close
      if (dist < 400 && dist > 40) this.vx = this.facing * this.speed;
      else this.vx = 0;
      // melee attack when close (no sprite effect)
      if (this.type === 'melee' && dist < 80 && this.attackCd <= 0) {
        this.attackCd = 0.5;
      }
      resolvePlatform(this, platforms, dt);
    }
    // ranged shooting
    if (this.type === 'ranged' || this.type === 'boss') {
      this.shootCd -= dt;
      if (this.shootCd <= 0 && dist < 500) {
        this.shootCd = this.type === 'boss' ? 0.75 : 1.3;
        const ax = this.x + this.w / 2, ay = this.y + this.h / 2;
        arrows.push(new Arrow(ax, ay, this.facing * (this.type === 'boss' ? 600 : 430), -40, 'enemy', dropImg));
      }
    }
    // melee damage on contact
    this.attackCd = Math.max(0, this.attackCd - dt);
    // attack effect timer
    if (this.attackEffect) {
      this.attackEffect.timer -= dt;
      if (this.attackEffect.timer <= 0) this.attackEffect = null;
    }
  }
  takeDamage(d) { this.hp -= d; if (this.hp <= 0) { this.hp = 0; this.alive = false; } }
}
export function makeEnemyArrow(x, y, facing, speed) { return new Arrow(x, y, facing * speed, -30, 'enemy'); }
