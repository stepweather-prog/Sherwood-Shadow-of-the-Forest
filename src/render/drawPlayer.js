const bboxCache = new Map();
function getAlphaBBox(img) {
  if (bboxCache.has(img)) return bboxCache.get(img);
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
  bboxCache.set(img, res);
  return res;
}

export function drawPlayer(ctx, player, heroImg, assetsMap) {
  const t = player.stateTime || 0;
  let scaleX = 1, scaleY = 1, rot = 0, alpha = 1;
  const state = player.state || 'idle';
  if (state === 'idle') { }
  else if (state === 'run') { }
  else if (state === 'jump') { scaleY = 1.05; scaleX = 0.95; }
  else if (state === 'fall') { scaleY = 0.95; scaleX = 1.05; }
  else if (state === 'attack') { scaleX = 1.05; scaleY = 0.95; }
  else if (state === 'crouch') { scaleY = 1; scaleX = 1; }
  else if (state === 'hurt') { alpha = 0.6; }
  else if (state === 'death') { rot = Math.PI / 2; alpha = 0.5; }
  if (player.invincible > 0 && state !== 'hurt') alpha = 0.7;

  // sprite from runref frames (real archer sprites), aspect preserved
  let stateImg = null;
  if (assetsMap) {
    if (state === 'run') {
      const idx = (Math.floor(t * 14) % 10) + 11;
      stateImg = assetsMap.get('decor/персонаж/бег/бег ' + idx + '.png');
    } else if (state === 'attack') {
      const progress = 1 - Math.max(0, player.attackTimer) / 0.2;
      if (!player.onGround) {
        const i = Math.min(21, Math.max(1, Math.floor(progress * 21) + 1));
        stateImg = assetsMap.get('decor/персонаж/стрельба в прыжке/стрельба в прыжке ' + i + '.png');
      } else if (Math.abs(player.vx) > 10) {
        const i = Math.min(15, Math.max(1, Math.floor(progress * 15) + 1));
        stateImg = assetsMap.get('decor/персонаж/стрельба стоя на ходу/стрельба на ходу ' + i + '.png');
      } else if (player.crouching) {
        const i = Math.min(18, Math.max(1, Math.floor(progress * 18) + 1));
        stateImg = assetsMap.get('decor/персонаж/стрельба и присед/стрельба присед ' + i + '.png');
      } else {
        const i = Math.min(15, Math.max(1, Math.floor(progress * 15) + 1));
        stateImg = assetsMap.get('decor/персонаж/стрельба стоя на ходу/стрельба на ходу ' + i + '.png');
      }
    } else if (state === 'crouch') {
      stateImg = assetsMap.get('decor/персонаж/стрельба и присед/исходник сидя с луком готовность стрелять.png');
    } else {
      let frameIdx = 0;
      if (state === 'jump') frameIdx = 4;
      else if (state === 'fall') frameIdx = 6;
      else if (state === 'hurt') frameIdx = 10;
      else if (state === 'death') frameIdx = 14;
      else if (state === 'idle') frameIdx = 0;
      const n = String(frameIdx).padStart(2, '0');
      stateImg = assetsMap.get('decor/персонаж/runref/f' + n + '.png');
    }
  }
  const img = stateImg || heroImg;
  const bb = img ? getAlphaBBox(img) : { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  const bbW = bb.maxX - bb.minX;
  const bbH = bb.maxY - bb.minY;
  const targetH = (state === 'crouch' || player.crouching) ? player.h * 0.7 : player.h * 1.3;
  const scale = targetH / (bbH || 1);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const bboxCx = ((bb.minX + bb.maxX) / 2) * scale;
  const bboxBottom = bb.maxY * scale;

  ctx.save();
  ctx.globalAlpha = alpha;
  const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
  ctx.translate(cx, cy);
  ctx.rotate(rot * (player.facing || 1));
  ctx.scale((player.facing < 0 ? -1 : 1) * scaleX, scaleY);
  if (img) {
    ctx.drawImage(img, -bboxCx, player.h / 2 - bboxBottom + 8, drawW, drawH);
  } else {
    ctx.fillStyle = '#1E6FBF';
    ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
  }
  ctx.restore();

  // shadow under feet
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(cx, player.y + player.h + 2, drawW * 0.4, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // hp bar
  ctx.fillStyle = '#FF0000';
  ctx.fillRect(player.x, player.y - 8, player.w, 4);
  ctx.fillStyle = '#00FF00';
  ctx.fillRect(player.x, player.y - 8, player.w * (player.hp / player.maxHp), 4);
}