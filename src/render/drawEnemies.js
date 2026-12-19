const enemyBboxCache = new Map();
function getEnemyBBox(img) {
  if (enemyBboxCache.has(img)) return enemyBboxCache.get(img);
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const cx = c.getContext('2d');
  cx.drawImage(img, 0, 0);
  const data = cx.getImageData(0, 0, c.width, c.height).data;
  let minX = c.width, minY = c.height, maxX = 0, maxY = 0, any = false;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const a = data[(y * c.width + x) * 4 + 3];
      if (a > 10) { any = true; if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y; }
    }
  }
  const res = any ? { minX, minY, maxX: maxX + 1, maxY: maxY + 1 } : { minX: 0, minY: 0, maxX: c.width, maxY: c.height };
  enemyBboxCache.set(img, res);
  return res;
}

export function drawEnemies(ctx, enemies, enemyAssets, assetsMap) {
  const effectKeywords = { melee: 'Физические', ranged: 'Яд', flyer: 'Магия', tank: 'Плоть', boss: 'Разломы' };
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e.alive && e.state !== 'death') continue;
    const t = e.stateTime || 0;
    let scaleX = 1, scaleY = 1, rot = 0, alpha = e.alive ? 1 : 0.5;
    const state = e.state || 'idle';
    if (state === 'idle') { scaleY = 1 + Math.sin(t * 2) * 0.01; }
    else if (state === 'chase') { }

    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    ctx.translate(cx, cy);
    ctx.rotate(rot * (e.facing || -1));
    const flipX = e.flipX ? -1 : 1;
    const flipY = e.flipY ? -1 : 1;
    ctx.scale((e.facing < 0 ? -1 : 1) * scaleX * flipX, scaleY * flipY);
    const spritePaths = {
      melee: 'decor/новый бестиарий/вторая пятерка/Одержимый Следопыт  Павший из Ватаги Робина.png',
      ranged: 'decor/новый бестиарий/третья пятерка/Фантом-Клинок  Тень Убийцы Скрижали.png',
      flyer: 'decor/новый бестиарий/вторая пятерка/Рогатый Дух Миазмов  Блуждающий Огонёк Скверны.png',
      tank: 'decor/новый бестиарий/вторая пятерка/Хитиновый Жнец  Мутировавший Жук-Олень.png',
      boss: 'decor/новый бестиарий/первая пятерка/Король Гнили  Осквернённый Рыцарь.png',
    };
    const sp = spritePaths[e.type];
    const spr = sp && assetsMap ? assetsMap.get(sp) : null;
    if (spr) {
      const bb = getEnemyBBox(spr);
      const bbH = bb.maxY - bb.minY;
      const scale = e.h / (bbH || 1);
      const drawW = spr.width * scale;
      const drawH = spr.height * scale;
      const bboxBottom = bb.maxY * scale;
      ctx.drawImage(spr, -drawW / 2, e.h/2 - bboxBottom + 8, drawW, drawH);
    } else {
      drawMechanicalEnemy(ctx, e, t);
    }
    ctx.restore();
    // shadow under feet
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(e.x + e.w/2, e.y + e.h + 2, e.w * 0.4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (e.alive) {
      ctx.fillStyle = '#FF0000';
      ctx.fillRect(e.x, e.y - 6, e.w, 3);
      ctx.fillStyle = '#00FF00';
      ctx.fillRect(e.x, e.y - 6, e.w * (e.hp / e.maxHp), 3);
    }
  }
}

function drawMechanicalEnemy(ctx, e, t) {
  const w = e.w, h = e.h;
  const type = e.type;
  const bodyColors = { melee: '#4a4a4a', ranged: '#3a3a5a', flyer: '#2a4a5a', tank: '#2a2a2a', boss: '#1a1a1a' };
  const accentColors = { melee: '#00ff66', ranged: '#00ccff', flyer: '#66ffff', tank: '#ffaa00', boss: '#ff3366' };
  const body = bodyColors[type] || '#4a4a4a';
  const accent = accentColors[type] || '#00ff66';
  ctx.fillStyle = '#2a2a2a';
  const legW = w * 0.18;
  ctx.fillRect(-w*0.32, h*0.15, legW, h*0.35);
  ctx.fillRect(w*0.14, h*0.15, legW, h*0.35);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(-w*0.34, h*0.48, legW+4, h*0.06);
  ctx.fillRect(w*0.12, h*0.48, legW+4, h*0.06);
  const grad = ctx.createLinearGradient(-w/2, -h/2, w/2, h/2);
  grad.addColorStop(0, lighten(body, 0.15));
  grad.addColorStop(1, body);
  ctx.fillStyle = grad;
  ctx.fillRect(-w*0.4, -h*0.15, w*0.8, h*0.32);
  ctx.fillStyle = '#333';
  ctx.fillRect(-w*0.3, -h*0.1, w*0.6, h*0.22);
  ctx.fillStyle = accent;
  ctx.fillRect(-w*0.25, -h*0.02, w*0.5, 3);
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(-w*0.48, -h*0.2, w*0.16, h*0.18);
  ctx.fillRect(w*0.32, -h*0.2, w*0.16, h*0.18);
  ctx.fillStyle = body;
  if (type === 'ranged') {
    ctx.fillRect(w*0.32, -h*0.05, w*0.22, h*0.12);
    ctx.fillStyle = '#111';
    ctx.fillRect(w*0.48, -h*0.02, w*0.25, h*0.06);
  } else {
    ctx.fillRect(-w*0.48, -h*0.05, w*0.12, h*0.2);
    ctx.fillRect(w*0.36, -h*0.05, w*0.12, h*0.2);
  }
  ctx.fillStyle = '#222';
  ctx.fillRect(-w*0.22, -h*0.42, w*0.44, h*0.22);
  ctx.fillStyle = '#333';
  ctx.fillRect(-w*0.25, -h*0.46, w*0.5, h*0.08);
  ctx.fillStyle = accent;
  ctx.fillRect(-w*0.18, -h*0.36, w*0.36, h*0.08);
  ctx.fillStyle = accent + '66';
  ctx.fillRect(-w*0.18, -h*0.36, w*0.36, h*0.08);
  ctx.fillStyle = '#001100';
  ctx.fillRect(-w*0.12, -h*0.34, w*0.08, h*0.04);
  ctx.fillRect(w*0.04, -h*0.34, w*0.08, h*0.04);
  if (type === 'boss') {
    ctx.fillStyle = '#ff3366';
    ctx.fillRect(-w*0.45, -h*0.5, w*0.9, 4);
    ctx.fillStyle = '#222';
    ctx.fillRect(-w*0.3, h*0.05, w*0.6, h*0.12);
  }
  if (type === 'tank') {
    ctx.fillStyle = '#555';
    ctx.fillRect(-w*0.45, -h*0.25, w*0.08, h*0.5);
    ctx.fillRect(w*0.37, -h*0.25, w*0.08, h*0.5);
  }
  if (type === 'flyer') {
    ctx.fillStyle = 'rgba(100,180,200,0.5)';
    ctx.beginPath();
    ctx.moveTo(-w*0.4, -h*0.1);
    ctx.lineTo(-w*0.7, -h*0.35);
    ctx.lineTo(-w*0.7, h*0.15);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w*0.4, -h*0.1);
    ctx.lineTo(w*0.7, -h*0.35);
    ctx.lineTo(w*0.7, h*0.15);
    ctx.closePath();
    ctx.fill();
  }
}

function lighten(hex, amt) {
  const c = hex.replace('#','');
  const r = Math.min(255, parseInt(c.substr(0,2),16) + amt*255);
  const g = Math.min(255, parseInt(c.substr(2,2),16) + amt*255);
  const b = Math.min(255, parseInt(c.substr(4,2),16) + amt*255);
  return `rgb(${r|0},${g|0},${b|0})`;
}

export function drawArrows(ctx, arrows) {
  for (const a of arrows) {
    const img = a.img;
    if (img) {
      const scale = a.h / img.height;
      const w = img.width * scale;
      ctx.save();
      // glow
      ctx.shadowColor = a.owner === 'player' ? '#FFD700' : '#FF4444';
      ctx.shadowBlur = 8;
      if (a.vx < 0) {
        ctx.translate(a.x + w, a.y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, w, a.h);
      } else {
        ctx.drawImage(img, a.x, a.y, w, a.h);
      }
      ctx.restore();
    } else {
      const color = a.owner === 'player' ? '#FFD700' : '#FF4444';
      ctx.fillStyle = color;
      ctx.fillRect(a.x, a.y, a.w, a.h);
    }
  }
}