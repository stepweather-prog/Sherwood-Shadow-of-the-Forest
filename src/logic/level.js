import { Player } from './player.js';
import { Enemy } from './enemies.js?v=2';
import { Arrow } from './projectiles.js';
import { getLevelOverride } from '../data/levelStore.js?v=3';
import { assignEnemySprites } from '../data/bestiary.js?v=2';

export function autoScatterDecor(config, assetsMap) {
  const out = [];
  if (!assetsMap || !config.id) return out;
  const actNum = config.id.charAt(0);
  const prefix = 'assets/acts/act' + actNum + '/';
  const decorPaths = Array.from(assetsMap.keys()).filter(k => k.startsWith(prefix));
  const avail = decorPaths.map(p => ({ path: p, img: assetsMap.get(p) })).filter(d => d.img);
  const count = Math.max(16, Math.floor(config.width / 180));
  let cursor = 120;
  for (let i = 0; i < count; i++) {
    const d = avail[i % avail.length];
    if (!d) continue;
    const scale = 120 / d.img.height;
    const w = d.img.width * scale;
    out.push({ path: d.path, img: d.img, x: cursor, y: config.height - 120, w, h: 120 });
    cursor += w + 40 + (i % 4) * 20;
    if (cursor > config.width - 200) break;
  }
  return out;
}

let bowAudio = null;
function playBow() {
  try {
    if (!bowAudio) { bowAudio = new Audio('assets/sound/bow.wav'); bowAudio.volume = 0.5; }
    const a = bowAudio.cloneNode();
    a.volume = bowAudio.volume;
    const pr = a.play();
    if (pr && pr.catch) pr.catch(() => {});
  } catch {}
}

export class Level {
  constructor(config, assetsMap, dmgMul = 1) {
    this.config = config;
    this.dmgMul = dmgMul;
    this.arrowImg = assetsMap ? assetsMap.get('assets/arrow_h.png') : null;
    this.dropImg = assetsMap ? assetsMap.get('assets/effects/poison_03.png') : null;
    const ov = getLevelOverride(config.id);
    const src = ov ? { ...config, ...ov } : config;
    this.width = src.width; this.height = src.height;
    this.platforms = src.platforms.map(p => ({ ...p }));
    const sprites = assignEnemySprites(config.id, src.enemies);
    this.enemies = src.enemies.map((e, i) => {
      const en = new Enemy(e.type, e.x, e.y);
      en.flipX = !!e.flipX;
      en.flipY = !!e.flipY;
      en.sprite = e.sprite || sprites[i];
      return en;
    });
    this.arrows = [];
    const spawn = { ...src.playerSpawn };
    for (const p of this.platforms) {
      if (p.type === 'oneway') continue;
      if (spawn.x + 64 > p.x && spawn.x < p.x + p.w && spawn.y + 96 > p.y && spawn.y < p.y + p.h) {
        spawn.y = p.y - 96;
        break;
      }
    }
    this.spawn = spawn;
    this.player = new Player(spawn.x, spawn.y);
    this.exit = src.exit;
    this.completed = false;
    this.failed = false;
    this.decor = [];
    if (assetsMap && this.config.id) {
      if (ov && Array.isArray(ov.decor)) {
        for (const d of ov.decor) {
          const img = assetsMap.get(d.path);
          if (img) this.decor.push({ img, x: d.x, y: d.y, w: d.w, h: d.h, flipX: !!d.flipX, flipY: !!d.flipY, front: !!d.front });
        }
      } else {
        this.decor = autoScatterDecor(src, assetsMap);
      }
    }
    let w = src.width || 4200;
    for (const p of this.platforms) w = Math.max(w, p.x + p.w);
    for (const d of this.decor) w = Math.max(w, d.x + d.w);
    for (const e of this.enemies) w = Math.max(w, e.x + e.w);
    if (this.exit) w = Math.max(w, this.exit.x + this.exit.w);
    this.width = w;
  }
  update(dt, input) {
    this.player.update(dt, input, this.platforms);
    if (this.player.y > this.height + 200) {
      this.player.x = this.spawn.x; this.player.y = this.spawn.y;
      this.player.vx = 0; this.player.vy = 0;
    }
    for (const e of this.enemies) {
      e.update(dt, this.player, this.platforms, this.arrows, this.dropImg);
      if (e.y > this.height + 300) e.alive = false;
    }
    for (const a of this.arrows) a.update(dt, this.platforms);
    this.arrows = this.arrows.filter(a => !a.dead);
    this.enemies = this.enemies.filter(e => e.alive);
    // collisions arrows
    for (const a of this.arrows) {
      if (a.owner === 'player') {
        for (const e of this.enemies) {
          if (e.alive && a.x < e.x + e.w && a.x + a.w > e.x && a.y < e.y + e.h && a.y + a.h > e.y) {
            e.takeDamage(a.damage); a.dead = true;
          }
        }
      } else {
        if (a.x < this.player.x + this.player.w && a.x + a.w > this.player.x && a.y < this.player.y + this.player.h && a.y + a.h > this.player.y) {
          this.player.takeDamage(a.damage * this.dmgMul); a.dead = true;
        }
      }
    }
    // enemy melee contact damage
    for (const e of this.enemies) {
      if (e.alive && e.x < this.player.x + this.player.w && e.x + e.w > this.player.x && e.y < this.player.y + this.player.h && e.y + e.h > this.player.y) {
        this.player.takeDamage(8 * this.dmgMul);
      }
    }
    // shooting: charge first, spawn arrow at end of charge
    if ((input.shoot() || input.consumeShot()) && this.player.canShoot()) {
      this.player.markShot();
    }
    if (this.player.pendingShot && this.player.attackTimer <= 0.05) {
      this.player.pendingShot = false;
      const px = this.player.x + (this.player.facing > 0 ? this.player.w : 0);
      const py = this.player.y + this.player.h / 2;
      this.arrows.push(new Arrow(px, py, this.player.facing * 700, -40, 'player', this.arrowImg));
      playBow();
    }
    // exit
    const ex = this.exit;
    if (this.player.x + this.player.w > ex.x && this.player.x < ex.x + ex.w && this.player.y + this.player.h > ex.y && this.player.y < ex.y + ex.h) {
      this.completed = true;
    }
    if (this.player.hp <= 0) this.failed = true;
  }
}
