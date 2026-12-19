export const GRAVITY = 1400;

export function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Platform types: 'solid' (default), 'oneway' (pass through from below), 'slopeUp', 'slopeDown'
export function resolvePlatform(entity, platforms, dt) {
  entity.vy += GRAVITY * dt;
  const prevY = entity.y;
  // horizontal
  const dx = entity.vx * dt;
  if (dx !== 0) {
    let newX = entity.x + dx;
    for (const p of platforms) {
      if (p.type === 'oneway') continue; // one-way doesn't block horizontal
      if (p.h <= 80) continue; // thin platforms are floors, not walls
      if (aabb({ x: newX, y: entity.y, w: entity.w, h: entity.h }, p)) {
        const centerX = entity.x + entity.w / 2;
        const pCenter = p.x + p.w / 2;
        if (centerX < pCenter) newX = p.x - entity.w;
        else newX = p.x + p.w;
        entity.vx = 0;
      }
    }
    entity.x = newX;
  }
  // vertical
  const dy = entity.vy * dt;
  if (dy !== 0) {
    let newY = entity.y + dy;
    entity.onGround = false;
    for (const p of platforms) {
      if (p.type === 'oneway') {
        // one-way: only block if falling down and was above
        if (dy > 0 && prevY + entity.h <= p.y + 4 && aabb({ x: entity.x, y: newY, w: entity.w, h: entity.h }, p)) {
          newY = p.y - entity.h;
          entity.vy = 0;
          entity.onGround = true;
        }
        continue;
      }
      if (p.type === 'slopeUp' || p.type === 'slopeDown') {
        // slope: y = p.y + (x - p.x) * slope for slopeUp, or p.y + (p.x + p.w - x) * slope for slopeDown
        const slope = (p.h / p.w);
        let slopeY;
        if (p.type === 'slopeUp') {
          slopeY = p.y + (entity.x + entity.w / 2 - p.x) * slope;
        } else {
          slopeY = p.y + (p.x + p.w - (entity.x + entity.w / 2)) * slope;
        }
        if (dy > 0 && entity.y + entity.h <= slopeY + 4 && entity.y + entity.h + dy >= slopeY) {
          newY = slopeY - entity.h;
          entity.vy = 0;
          entity.onGround = true;
        }
        continue;
      }
      if (aabb({ x: entity.x, y: newY, w: entity.w, h: entity.h }, p)) {
        if (dy > 0) { newY = p.y - entity.h; entity.onGround = true; }
        else if (dy < 0) { newY = p.y + p.h; }
        entity.vy = 0;
      }
    }
    entity.y = newY;
  }
}
